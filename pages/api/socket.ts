import {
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
			path: '/api/socket',
			addTrailingSlash: false
		});

		res.socket.server.io = io;

		io.on('connection', (socket) => {
			console.log('New client connected', socket.id);
			socket.emit('roomUpdated', sessions);

			socket.on(
				'createRoom',
				function (data: { roomId: string; roomName: string; username: string }) {
					socket.join(data.roomId);
					sessions.push({
						roomId: data.roomId,
						hostId: socket.id,
						roomName: data.roomName,
						players: [{ id: socket.id, name: data.username, cards: [], points: 0 }],
						deck: [],
						playedCards: []
					});
					io.emit('roomUpdated', sessions);
				}
			);

			// Rejoindre une session
			socket.on('joinRoom', (roomId: string, playerName?: string) => {
				const session = getSession(roomId);
				if (!session) throw new Error("La session n'existe pas");

				if (playerName) {
					session.players.push({ id: socket.id, name: playerName, cards: [], points: 0 });
					console.log(`${playerName} joined session: ${roomId}`);
				}
				socket.join(roomId);
				io.to(roomId).emit('roomUpdated', sessions);
			});

			socket.on('startGame', (room: Room) => {
				const session = getSession(room.roomId);
				if (!session) throw new Error("La session n'existe pas");

				startGame(session);
				io.to(room.roomId).emit('roomUpdated', sessions);
			});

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
						lastCardAction: data.card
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

				io.to(data.roomId).emit('cardWithoutAttackHasBeenPlayed', {
					player,
					playedCards: session.playedCards,
					lastCardAction: data.card,
					deck: session.deck
				});
			});

			socket.on('replay', (data: { roomId: string; players: Player[] }) => {
				const session = getSession(data.roomId);
				if (!session) throw new Error("La session n'existe pas");

				replay(session, data.players);
				io.to(data.roomId).emit('roomUpdated', sessions);
			});

			socket.on('disconnect', () => {
				console.log('Client disconnected', socket.id, socket.rooms);

				// Planifier une suppression du joueur après un délai
				// setTimeout(() => {
				// 	console.log(`Joueur déconnecté définitivement : ${socket.id}`);
				// 	// Ici, on pourrait retirer le joueur du salon
				// }, 5000); // Attendre 5 secondes pour voir s'il revient

				// players.set(socket.id, timeout);

				// Supprimer la session si l'hôte quitte

				// sessions = sessions.filter((s) => s.hostId !== socket.id);
				// Mettre à jour la liste des sessions pour tous les clients
				// io.emit('sessionsUpdated', sessions);
				//TODO:
				//mettre a jour les joueurs de la room si un joueur quitte
				// players = players.filter(player => player.id !== socket.id);
				// io.emit("playersUpdated", players);
			});
		});
	}

	res.end();
}
