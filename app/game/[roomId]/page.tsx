'use client';
import { Button } from '@/components/ui/button';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';

import { getSocket } from '@/lib/socket';
import { Card, CardLabel, guardGuessList } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room } from '@/models/Room';
import { useEffect, useState } from 'react';

const Game = ({ params }: { params: { roomId: string } }) => {
	const [room, setRoom] = useState<Room>();

	const [deck, setDeck] = useState<Card[]>([]);
	const [playedCard, setPlayedCard] = useState<Card[]>([]);

	const [players, setPlayers] = useState<Player[]>([]);
	const [playerTurnId, setPlayerTurnId] = useState<string>();
	const [actionPlay, setActionPlay] = useState<{
		card: Card;
		targetPlayer: boolean;
		targetedPlayer?: Player;
		guardGuess?: CardLabel;
	}>();
	const [error, setError] = useState<string | undefined>();

	const socket = getSocket();

	useEffect(() => {
		// Rejoindre la session
		socket.emit('joinRoom', params.roomId);

		socket.on('roomUpdated', (rooms: Room[]) => {
			console.log('roomUpdated');
			const room = rooms.find((room) => room.roomId === params.roomId);
			if (!room) {
				setError("La session n'existe pas");
			} else if (!room.gameStarted) {
				setError("La session n'est pas encore commencée");
			} else {
				setRoom(room);
				setPlayers(room.players);
				setPlayerTurnId(room.players[0].id);
				setDeck(room.deck as Card[]);
			}
		});

		socket.on('cardhasBeenPickFromDeck', (data: { player: Player; shuffledDeck: Card[] }) => {
			setPlayers((players) =>
				players.map((p) => (p.id === data.player.id ? data.player : p)).filter((p) => !p.isDead)
			);
			setDeck(data.shuffledDeck);
		});

		socket.on('cardWithoutAttackHasBeenPlayed', (data: { player: Player; playedCards: Card[] }) => {
			setPlayedCard(data.playedCards);
			setPlayers((players) => {
				const res = players
					.map((p) => (p.id === data.player.id ? data.player : p))
					.filter((p) => !p.isDead);
				passTurnToNextUser(res, data.player.id);

				return res;
			});
		});

		socket.on(
			'cardWithAttackHasBeenPlayed',
			(data: { player: Player; targetedPlayer?: Player; playedCards: Card[] }) => {
				setPlayedCard(data.playedCards);
				setPlayers((players) => {
					const res = players
						.map((p) =>
							p.id === data.player.id
								? data.player
								: p.id === data.targetedPlayer?.id
									? data.targetedPlayer
									: p
						)
						.filter((p) => !p.isDead);
					passTurnToNextUser(res, data.player.id);

					return res;
				});
			}
		);
	}, []);

	const passTurnToNextUser = (players: Player[], playerTurnId: string) => {
		const index = players.findIndex((p) => p.id === playerTurnId);
		const nextPlayer = players[(index + 1) % players.length];
		setPlayerTurnId(nextPlayer.id);
		setActionPlay(undefined);
	};

	const isGameFinished = () => {
		if (players.length === 1) {
			console.log(`Le gagnant est ${players[0].name}`);
			return true;
		}
		if (deck.length === 0) {
			//TODO: gérer le cas où il reste plusieurs joueurs, trouver le gagnant + espionne
			return true;
		}
		return false;
	};

	const pickCard = () => {
		socket.emit('pickCardFromDeck', (room as Room).roomId, playerTurnId);
	};

	const chooseCardToPlay = (card: Card) => {
		if (
			card.label === CardLabel.ESPIONNE ||
			card.label === CardLabel.SERVANTE ||
			card.label === CardLabel.CHANCELIER ||
			card.label === CardLabel.COMTESSE ||
			card.label === CardLabel.PRINCESSE
		) {
			setActionPlay({ card, targetPlayer: false });
			socket.emit('playCardWithoutAttack', {
				card,
				playerId: playerTurnId,
				roomId: (room as Room).roomId
			});
		} else {
			setActionPlay({ card, targetPlayer: true });
		}
	};

	const changeTargetPlayerValue = (targetPlayerId: string) => {
		const action = { ...actionPlay };
		action.targetedPlayer = getPlayer(targetPlayerId);
		setActionPlay(action as any);
	};

	const changeGuessGuardValue = (value: CardLabel) => {
		const action = { ...actionPlay };
		action.guardGuess = value;
		setActionPlay(action as any);
	};
	const playCard = () => {
		socket.emit('playCardWithAttack', {
			card: actionPlay?.card,
			targetedPlayer: actionPlay?.targetedPlayer,
			playerId: playerTurnId,
			roomId: (room as Room).roomId,
			guardGuess: actionPlay?.guardGuess
		});
	};

	const cantValidateAction = () => {
		if (getPlayersWhoCanBeTargeted().every((p) => p.isProtected)) {
			return false;
		} else if (
			(actionPlay?.card.label === CardLabel.GARDE && !actionPlay.guardGuess) ||
			(actionPlay?.targetPlayer && !actionPlay.targetedPlayer)
		) {
			return true;
		}
		return false;
	};
	const getPlayersWhoCanBeTargeted = () => {
		//If the card to play is not prince, we can target all players except the current player
		if (actionPlay?.card.label !== CardLabel.PRINCE) {
			return players.filter((p) => p.id !== socket.id);
		}
		return players;
	};

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
	};

	//Le cas de la comtesse: si le joueur a un roi ou un prince, il doit jouer la comtesse
	const isCardNotPlayable = (card: Card) => {
		if (card.label === CardLabel.PRINCE || card.label === CardLabel.ROI) {
			const player = getPlayer(playerTurnId as string);
			if (player) {
				return player.cards.some((c) => c.label === CardLabel.COMTESSE);
			}
		}
		return false;
	};

	return (
		<div>
			{error && <p> {error} </p>}
			{!error && (
				<div>
					{players.map((player) => (
						<div key={player.id} className="flex justify-center gap-2">
							<p className={`${player.id === playerTurnId && 'font-bold'}`}>{player.name}: </p>
							Main: {player.cards.map((c) => c.label).join(', ')}
						</div>
					))}
					{playerTurnId && <p>C'est au tour de {getPlayer(playerTurnId)?.name}</p>}
					<p>Deck :</p> {deck.length} cartes
					<p>Carte jouées :</p>
					{playedCard.map((card, i) => (
						<div key={`${card.value}-${i}`}>{card.label}</div>
					))}
					{/* Current user's turn */}
					{socket.id === playerTurnId && (
						<>
							{getPlayer(playerTurnId as string)?.cards.length === 1 ? (
								<Button onClick={() => pickCard()}>Piocher</Button>
							) : (
								<>
									{actionPlay ? (
										<>
											{actionPlay.targetPlayer && (
												<>
													<p>Jouer {actionPlay?.card.label} sur : </p>
													<Select onValueChange={changeTargetPlayerValue}>
														<SelectTrigger className="w-[180px]">
															<SelectValue placeholder="Choisir un joueur" />
														</SelectTrigger>
														<SelectContent>
															{getPlayersWhoCanBeTargeted().map((player) => (
																<SelectItem
																	key={player.id}
																	value={player.id}
																	disabled={player.isProtected}
																>
																	{player.name}
																</SelectItem>
															))}
														</SelectContent>
													</Select>
												</>
											)}

											{actionPlay.card.label === CardLabel.GARDE && (
												<Select onValueChange={changeGuessGuardValue}>
													<SelectTrigger className="w-[180px]">
														<SelectValue placeholder="Choisir un rôle" />
													</SelectTrigger>
													<SelectContent>
														{guardGuessList.map((card) => (
															<SelectItem key={card.value} value={card.label}>
																{card.label}
															</SelectItem>
														))}
													</SelectContent>
												</Select>
											)}
											<Button disabled={cantValidateAction()} onClick={() => playCard()}>
												Valider
											</Button>
										</>
									) : (
										<>
											{getPlayer(playerTurnId as string)?.cards.map((card, i) => (
												<div key={`${card.value}-${i}`}>
													<Button
														disabled={isCardNotPlayable(card)}
														onClick={() => chooseCardToPlay(card)}
													>
														{card.label}
													</Button>
												</div>
											))}
										</>
									)}
								</>
							)}
						</>
					)}
				</div>
			)}
		</div>
	);
};

export default Game;
