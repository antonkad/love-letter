import { deck, shuffleDeck } from '@/lib/utils';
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
				if (session) {
					if (playerName) {
						session.players.push({ id: socket.id, name: playerName, cards: [], points: 0 });
						console.log(`${playerName} joined session: ${roomId}`);
					}
					socket.join(roomId);
					io.to(roomId).emit('roomUpdated', sessions);
				}
			});

			socket.on('startGame', (room: Room) => {
				const session = getSession(room.roomId);
				if (session) {
					session.gameStarted = true;

					// Mélanger le jeu de cartes et retirer une carte mystère
					const shuffledDeck = shuffleDeck([...deck]);
					const mysteryCard = shuffledDeck.pop() as Card;
					console.log('mystery card', mysteryCard);

					// Distribuer les cartes aux joueurs
					session.players.forEach((player) => {
						player.cards = [shuffledDeck.shift() as Card];
					});
					session.deck = shuffledDeck;
					session.mysteryCard = mysteryCard;

					io.to(room.roomId).emit('roomUpdated', sessions);
				}
			});

			socket.on('pickCardFromDeck', (roomId: string, playerId: string) => {
				const session = getSession(roomId);
				if (session) {
					const player = getPlayer(session, playerId);
					if (!player) return;

					//Retirer la protection du tour d'avant
					if (player.isProtected) {
						player.isProtected = false;
					}

					// Assigner la nouvelle carte au joueur
					const newCard = session.deck.shift() as Card;
					player.cards = [...player.cards, newCard];
					io.to(roomId).emit('cardhasBeenPickFromDeck', { player, shuffledDeck: session.deck });
				}
			});

			socket.on(
				'playCardWithoutAttack',
				(data: { card: Card; playerId: string; roomId: string }) => {
					const session = getSession(data.roomId);
					if (session) {
						const player = getPlayer(session, data.playerId);
						if (!player) return;

						// Retirer la carte jouée de la main du joueur
						if (player.cards[0].value === player.cards[1].value) {
							// if same card, remove one
							player.cards = [player.cards[0]];
						} else {
							// remove the card played
							player.cards = player.cards.filter((c) => c.value !== data.card.value);
						}

						//Ajouter la carte jouée à la liste des cartes jouées
						session.playedCards.push(data.card);

						switch (data.card.label) {
							case CardLabel.ESPIONNE:
								player.hasSpy = true;
								break;
							case CardLabel.SERVANTE:
								player.isProtected = true;
								break;
							case CardLabel.CHANCELIER:
								const cardsToDraw = session.deck.splice(0, 2);
								player.cards = [...player.cards, ...cardsToDraw];
								break;
							case CardLabel.PRINCESSE:
								player.isDead = true;
								break;
							default:
								break;
						}

						io.to(data.roomId).emit('cardWithoutAttackHasBeenPlayed', {
							player,
							playedCards: session.playedCards,
							lastCardAction: data.card
						});
					}
				}
			);

			socket.on(
				'playCardWithAttack',
				(data: {
					card: Card;
					targetedPlayer?: Player;
					playerId: string;
					roomId: string;
					guardAttack?: CardLabel;
				}) => {
					const session = getSession(data.roomId);
					if (session) {
						const player = getPlayer(session, data.playerId);
						if (!player) return;

						// Retirer la carte jouée de la main du joueur
						if (player.cards[0].value === player.cards[1].value) {
							// if same card, remove one
							player.cards = [player.cards[0]];
						} else {
							// remove the card played
							player.cards = player.cards.filter((c) => c.value !== data.card.value);
						}

						//Ajouter la carte jouée à la liste des cartes jouées
						session.playedCards.push(data.card);

						// Cas spécial où tous les autres joueurs sont protégés par la servante, personne ne peut être ciblé
						if (!data.targetedPlayer) {
							io.to(data.roomId).emit('cardWithAttackHasBeenPlayed', {
								player,
								targetedPlayer: undefined,
								playedCards: session.playedCards,
								lastCardAction: data.card,
								guardAttack: data.guardAttack
							});
							return;
						}

						const targetedPlayer = getPlayer(session, data.targetedPlayer.id);
						if (!targetedPlayer) return;

						switch (data.card.label) {
							case CardLabel.GARDE:
								if (targetedPlayer.cards[0].label === data.guardAttack) {
									targetedPlayer.isDead = true;
									session.playedCards.push(player.cards[0]);
								}
								break;

							case CardLabel.BARON:
								if (targetedPlayer.cards[0].value > player.cards[0].value) {
									player.isDead = true;
									session.playedCards.push(player.cards[0]);
								} else if (targetedPlayer.cards[0].value < player.cards[0].value) {
									targetedPlayer.isDead = true;
									session.playedCards.push(targetedPlayer.cards[0]);
								}
								break;
							case CardLabel.PRINCE:
								if (targetedPlayer.id === data.playerId) {
									// Je me défausse moi même
									session.playedCards.push(player.cards[0]);
									if (player.cards[0].label === CardLabel.PRINCESSE) {
										player.isDead = true;
									} else {
										player.cards =
											session.deck.length > 0
												? [session.deck.shift() as Card]
												: [session.mysteryCard as Card];
									}
								} else if (targetedPlayer.cards[0].label === CardLabel.PRINCESSE) {
									// Je fais défausser un joueur qui a la princesse
									targetedPlayer.isDead = true;
									session.playedCards.push(targetedPlayer.cards[0]);
								} else {
									// Je fais défausser un joueur
									session.playedCards.push(targetedPlayer.cards[0]);
									targetedPlayer.cards =
										session.deck.length > 0
											? [session.deck.shift() as Card]
											: [session.mysteryCard as Card];
								}
								break;
							case CardLabel.ROI:
								const temp = [...player.cards];
								player.cards = [...targetedPlayer.cards];
								targetedPlayer.cards = temp;
								break;
							default:
								break;
						}
						io.to(data.roomId).emit('cardWithAttackHasBeenPlayed', {
							player,
							targetedPlayer,
							playedCards: session.playedCards,
							lastCardAction: data.card,
							guardAttack: data.guardAttack
						});
					}
				}
			);

			socket.on('playChancellorAction', (data: { card: Card; player: Player; roomId: string }) => {
				const session = getSession(data.roomId);
				if (session) {
					const player = getPlayer(session, data.player.id);
					if (!player) return;

					const cardsToReturn = data.player.cards.splice(data.player.cards.length === 3 ? -2 : -1);
					player.cards = data.player.cards;
					session.deck.push(...cardsToReturn);

					io.to(data.roomId).emit('cardWithoutAttackHasBeenPlayed', {
						player,
						playedCards: session.playedCards,
						lastCardAction: data.card,
						deck: session.deck
					});
				}
			});

			socket.on('replay', (data: { roomId: string; players: Player[] }) => {
				const session = getSession(data.roomId);
				if (session) {
					// Mélanger le jeu de cartes et retirer une carte mystère
					const shuffledDeck = shuffleDeck([...deck]);
					const mysteryCard = shuffledDeck.pop() as Card;
					console.log('mystery card', mysteryCard);

					// Distribuer les cartes aux joueurs et reset certain attributs et mettre à jour les points
					session.players.forEach((player) => {
						player.cards = [shuffledDeck.shift() as Card];
						player.isDead = false;
						player.hasSpy = false;
						player.isProtected = false;
						player.points += data.players.find((p) => p.id === player.id)?.points || 0;
					});
					session.deck = shuffledDeck;
					session.mysteryCard = mysteryCard;
					session.playedCards = [];

					io.to(data.roomId).emit('roomUpdated', sessions);
				}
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
