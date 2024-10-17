import {
	getWinners,
	pickCard,
	playCardWithAttack,
	playCardWithoutAttack,
	removeCardFromHandAndAddToPlayedCards,
	replay,
	startGame
} from '@/lib/game';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room } from '@/models/Room';
import { Server as HttpServer } from 'http';
import { Server as NetServer } from 'net';
import { NextApiRequest, NextApiResponse } from 'next';
import { Server as IOServer } from 'socket.io';

type NextApiResponseWithSocket = NextApiResponse & {
	socket: NetServer & {
		server: HttpServer & {
			io?: IOServer;
		};
	};
};
const sessions: Room[] = []; // Sessions stockées en mémoire

const getSession = (roomId: string) => {
	return sessions.find((s) => s.roomId === roomId);
};

const getPlayer = (session: Room, playerId: string) => {
	return session.players.find((p) => p.id === playerId);
};

export default function handler(req: NextApiRequest, res: NextApiResponseWithSocket) {
	if (!res.socket.server.io) {
		console.log('Starting Socket.IO server...');

		const httpServer = res.socket.server as HttpServer;
		const io = new IOServer(httpServer, {
			path: '/api/socket'
		});

		res.socket.server.io = io;

		io.on('connection', (socket) => {
			console.log('New client connected', socket.id);
			socket.emit('roomUpdated', sessions);

			socket.on(
				'createRoom',
				function (data: { roomId: string; roomName: string; username: string }) {
					socket.join(data.roomId);
					const playerId = Math.random().toString(36).substring(2, 13);

					const player = {
						socketId: socket.id,
						id: playerId,
						name: data.username,
						cards: [],
						points: 0,
						connected: true
					};
					sessions.push({
						roomId: data.roomId,
						roomName: data.roomName,
						players: [player],
						deck: [],
						playedCards: [],
						playerTurn: player,
						activities: []
					});
					socket.data.roomId = data.roomId;
					io.emit('roomUpdated', sessions);
				}
			);

			// Rejoindre une session
			socket.on('joinRoom', (roomId: string, playerName?: string) => {
				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");

				if (playerName) {
					const playerId = Math.random().toString(36).substring(2, 13);

					session.players.push({
						socketId: socket.id,
						id: playerId,
						name: playerName,
						cards: [],
						points: 0,
						connected: true
					});
					console.log(`${playerName} joined session: ${roomId}`);
				}
				socket.join(roomId);
				socket.data.roomId = roomId;
				io.to(roomId).emit('roomUpdated', sessions);
			});

			socket.on(
				'reconnectPlayer',
				({ roomId, playerId }: { roomId: string; playerId?: string }) => {
					const session = getSession(roomId);
					if (!session) throw new Error("La session n'existe pas");
					const player = session.players.find((p) => p.id === playerId);

					if (playerId && player) {
						player.socketId = socket.id; // Mise à jour du socketId
						player.connected = true;
					}
					socket.join(roomId);
					io.to(roomId).emit('roomUpdated', sessions);
				}
			);

			socket.on('startGame', (room: Room) => {
				const session = getSession(room.roomId);
				if (!session) throw new Error("La session n'existe pas");

				if (!session.gameStarted) {
					startGame(session);
				}
				io.to(room.roomId).emit('roomUpdated', sessions);
			});

			socket.on('changePlayerTurn', ({ roomId, player }: { roomId: string; player: Player }) => {
				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");
				session.playerTurn = player;
			});

			socket.on(
				'updateActivities',
				({ roomId, activities }: { roomId: string; activities: string[] }) => {
					const session = getSession(roomId);
					if (!session) throw new Error("La session n'existe pas");
					session.activities = activities;
				}
			);

			socket.on('pickCardFromDeck', (roomId: string, playerId: string) => {
				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");
				const player = getPlayer(session, playerId);
				if (!player) throw new Error("Le joueur n'exsite pas");
				if (player.isDead) throw new Error('Le joueur est déjà éliminé');
				if (player.cards.length > 1) throw new Error('Le joueur a déjà pioché');

				const updatedSession = pickCard(session, player);

				io.to(roomId).emit('cardhasBeenPickFromDeck', {
					player,
					shuffledDeck: updatedSession.deck
				});
			});

			socket.on(
				'playCardWithoutAttack',
				(data: { card: Card; playerId: string; roomId: string }) => {
					const session = getSession(data.roomId);
					if (!session) throw new Error("La session n'existe pas");

					const player = getPlayer(session, data.playerId);
					if (!player) throw new Error("Le joueur n'exsite pas");
					if (player.isDead) throw new Error('Le joueur est déjà éliminé');

					const updatedSession = playCardWithoutAttack(session, player, data.card);

					io.to(data.roomId).emit('cardWithoutAttackHasBeenPlayed', {
						player,
						playedCards: updatedSession.playedCards,
						lastCardAction: data.card,
						deck: updatedSession.deck,
						winners: updatedSession.roundWinners,
						canPassNextTurn: updatedSession.players
							.filter((p) => !p.isDead)
							.every((p) => p.cards.length === 1)
					});
				}
			);

			socket.on(
				'playCardWithAttack',
				(data: {
					card: Card;
					targetedPlayerId?: string;
					playerId: string;
					roomId: string;
					guardAttack?: CardLabel;
				}) => {
					const session = getSession(data.roomId);
					if (!session) throw new Error("La session n'existe pas");

					const player = getPlayer(session, data.playerId);
					if (!player) throw new Error("Le joueur n'exsite pas");

					const alivePlayers =
						data.card.label === CardLabel.PRINCE
							? session.players.filter((p) => !p.isDead)
							: session.players.filter((p) => !p.isDead && p.id !== player.id);

					// Si tous les joueurs sont protégés par la servante, on ne peut pas attaquer, il n'y a pas de targetedPlayer
					if (alivePlayers.every((p) => p.isProtected)) {
						removeCardFromHandAndAddToPlayedCards(session, player, data.card);

						return io.to(data.roomId).emit('cardWithAttackHasBeenPlayed', {
							player: player,
							targetedPlayer: undefined,
							playedCards: session.playedCards,
							lastCardAction: data.card,
							guardAttack: data.guardAttack
						});
					} else {
						if (!data.targetedPlayerId) throw new Error('Il faut choisir un joueur à attaquer');
					}
					const targetedPlayer = getPlayer(session, data.targetedPlayerId);
					if (!targetedPlayer) throw new Error("Le joueur ciblé n'existe pas");
					if (player.isDead || targetedPlayer.isDead)
						throw new Error('Un des joueurs est déjà éliminé');
					if (targetedPlayer.isProtected)
						throw new Error('Le joueur ciblé est protégé par la Servante');
					if (data.card.label === CardLabel.GARDE && !data.guardAttack)
						throw new Error('Il faut choisir un rôle à attaquer');

					const res = playCardWithAttack(
						session,
						player,
						data.card,
						targetedPlayer,
						data.guardAttack
					);

					io.to(data.roomId).emit('cardWithAttackHasBeenPlayed', res);
				}
			);

			socket.on('playChancellorAction', (data: { card: Card; player: Player; roomId: string }) => {
				const session = getSession(data.roomId);
				if (!session) throw new Error("La session n'existe pas");

				const player = getPlayer(session, data.player.id);
				if (!player) throw new Error("Le joueur n'exsite pas");

				const cardsToReturn = data.player.cards.splice(player.cards.length === 3 ? -2 : -1);
				player.cards = data.player.cards;
				session.deck.push(...cardsToReturn);

				session.roundWinners = getWinners(session);

				io.to(data.roomId).emit('cardWithoutAttackHasBeenPlayed', {
					player,
					playedCards: session.playedCards,
					lastCardAction: data.card,
					deck: session.deck,
					winners: session.roundWinners,
					canPassNextTurn: true
				});
			});

			socket.on('replay', (roomId: string) => {
				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");

				if (session.roundWinners) {
					replay(session);
					io.to(roomId).emit('roomUpdated', sessions);
				}
			});

			socket.on('disconnect', () => {
				console.log('Client disconnected', socket.id);
				const roomId = socket.data.roomId;

				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");

				// Marquer le joueur comme déconnecté au lieu de le retirer immédiatement
				const player = session.players.find((p) => p.socketId === socket.id);
				if (player) {
					player.connected = false;
					// Attendre 30 secondes avant de retirer le joueur définitivement
					setTimeout(() => {
						if (!player.connected) {
							// Si le joueur n'est toujours pas reconnecté après 30 secondes, le retirer
							console.log('delete definitely');
							session.players = session.players.filter((p) => p.id !== player.id);

							// Si la session est vide, la supprimer
							if (session.players.length === 0) {
								const index = sessions.findIndex((s) => s.roomId === roomId);
								if (index !== -1) sessions.splice(index, 1);
							}

							io.to(roomId).emit('roomUpdated', sessions);
						}
					}, 10000); // 10 secondes pour permettre au joueur de se reconnecter
				}
			});
		});
	}

	res.end();
}
