'use client';
import { Button } from '@/components/ui/button';
import { CardContent, CardHeader, CardTitle, Card as CardUi } from '@/components/ui/card';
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
import { useEffect, useRef, useState } from 'react';

const Game = ({ params }: { params: { roomId: string } }) => {
	const [room, setRoom] = useState<Room>();
	const [playedCards, setPlayedCards] = useState<Card[]>([]);
	const [players, setPlayers] = useState<Player[]>([]);
	const [playerTurnId, setPlayerTurnId] = useState<string>();
	const [actionPlay, setActionPlay] = useState<{
		card: Card;
		targetPlayer: boolean;
		targetedPlayer?: Player;
		guardGuess?: CardLabel;
	}>();
	const [winners, setWinners] = useState<string>();
	const [displayRoleByPresteAction, setDisplayRoleByPresteAction] = useState<{
		targetedPlayer: string;
		value: string;
	}>();
	const [activities, setActivities] = useState<string[]>([]);
	const activitiesRef = useRef(activities);

	const [deck, setDeck] = useState<Card[]>([]);
	const deckRef = useRef(deck);

	const [error, setError] = useState<string | undefined>();

	const socket = getSocket();

	useEffect(() => {
		// Rejoindre la session
		socket.emit('joinRoom', params.roomId);

		// initialisation de la partie
		socket.on('roomUpdated', (rooms: Room[]) => {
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
			deckRef.current = data.shuffledDeck;
		});

		socket.on(
			'cardWithoutAttackHasBeenPlayed',
			(data: { player: Player; playedCards: Card[]; lastCardAction: Card }) => {
				updateActivities(data);

				setPlayedCards(data.playedCards);
				setPlayers((players) => {
					const res = players
						.map((p) => (p.id === data.player.id ? data.player : p))
						.filter((p) => !p.isDead);
					passTurnToNextUser(res, data.player.id);

					return res;
				});
			}
		);

		socket.on(
			'cardWithAttackHasBeenPlayed',
			(data: {
				player: Player;
				targetedPlayer?: Player;
				playedCards: Card[];
				lastCardAction: Card;
				guardAttack?: CardLabel;
			}) => {
				updateActivities(data);

				setPlayedCards(data.playedCards);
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

					// Le cas du prete, on affiche un retour utilsateur
					if (data.lastCardAction.label === CardLabel.PRETRE && data.targetedPlayer) {
						setDisplayRoleByPresteAction({
							targetedPlayer: data.targetedPlayer?.name as string,
							value: data.targetedPlayer?.cards[0].label as string
						});
						// Réinitialise la valeur après 5 secondes
						setTimeout(() => {
							setDisplayRoleByPresteAction(undefined);
							passTurnToNextUser(res, data.player.id);
						}, 5000);
					} else {
						passTurnToNextUser(res, data.player.id);
					}

					return res;
				});
			}
		);

		return () => {
			socket.off('cardhasBeenPickFromDeck');
			socket.off('cardWithoutAttackHasBeenPlayed');
			socket.off('cardWithAttackHasBeenPlayed');
		};
	}, []);

	const updateActivities = (data: {
		player: Player;
		targetedPlayer?: Player;
		playedCards: Card[];
		lastCardAction: Card;
		guardAttack?: CardLabel;
	}) => {
		const lastCardPlayed = data.lastCardAction;
		const act = activitiesRef.current;

		let deadPlayer = '';
		if (data.player.isDead) {
			deadPlayer = `${data.player.name} est mort`;
		} else if (data.targetedPlayer?.isDead) {
			deadPlayer = `${data.targetedPlayer.name} est mort`;
		}

		if (lastCardPlayed.label === CardLabel.GARDE) {
			act.push(
				`${data.player.name} a joué ${lastCardPlayed.label} sur ${data.targetedPlayer?.name ?? 'personne'}${data.targetedPlayer ? ` : ${data.guardAttack}` : ''}. ${deadPlayer}`
			);
		} else if (
			lastCardPlayed.label === CardLabel.ESPIONNE ||
			lastCardPlayed.label === CardLabel.SERVANTE ||
			lastCardPlayed.label === CardLabel.CHANCELIER ||
			lastCardPlayed.label === CardLabel.COMTESSE ||
			lastCardPlayed.label === CardLabel.PRINCESSE
		) {
			act.push(`${data.player.name} a joué ${lastCardPlayed.label}. ${deadPlayer}`);
		} else {
			act.push(
				`${data.player.name} a joué ${lastCardPlayed.label} contre ${data.targetedPlayer?.name ?? 'personne'}. ${deadPlayer}`
			);
		}

		setActivities(act);
		activitiesRef.current = act;
	};
	const passTurnToNextUser = (players: Player[], playerTurnId: string) => {
		setActionPlay(undefined);
		if (isGameFinished(players)) return;
		const index = players.findIndex((p) => p.id === playerTurnId);
		const nextPlayer = players[(index + 1) % players.length];

		setPlayerTurnId(nextPlayer.id);
	};

	const isGameFinished = (players: Player[]) => {
		if (players.length === 1) {
			let points = 1;
			if (players[0].hasSpy) {
				points = 2;
			}
			setWinners(
				`Le gagnant est ${players[0].name} avec ${points} point${points > 1 ? 's' : ''} (${players[0].cards[0].label})`
			);
			return true;
		} else if (deckRef.current.length === 0) {
			const playerWithHighestCard = players.reduce((acc, p) =>
				acc.cards[0].value > p.cards[0].value ? acc : p
			);
			// Vérifier si un autre joueur a la même carte
			const playersWithSameCard = players.filter(
				(p) => p.cards[0].value === playerWithHighestCard.cards[0].value
			);
			if (playersWithSameCard.length > 1) {
				// Il y a égalité
				const spy = playersWithSameCard.filter((p) => p.hasSpy);
				let winnerBySpy = '';

				if (spy.length === 1) {
					winnerBySpy = `${spy[0].name} gagne 1 point en plus avec l'espionne. `;
				}
				setWinners(
					`Il y a égalité entre ${playersWithSameCard.map((p) => p.name).join(' et ')} avec 1 point chacun. ${winnerBySpy}`
				);
			} else {
				let points = 1;
				let winnerBySpy = '';
				const playersWithSpy = players.filter((p) => p.hasSpy);

				// Si le joueur avec la carte la plus haute est le seul avec une espionne, il a 2 points
				if (playerWithHighestCard.hasSpy && playersWithSpy.length === 1) {
					points = 2;
				}

				// Si il reste un seul joueur avec une espionne, il gagne
				else if (playersWithSpy.length === 1) {
					winnerBySpy = `${playersWithSpy[0].name} gagne 1 point avec l'espionne.`;
				}
				setWinners(
					`Le gagnant est ${playerWithHighestCard.name} avec ${points} point${points > 1 ? 's' : ''} (${playerWithHighestCard.cards[0].label}). ${winnerBySpy}`
				);
			}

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
			guardAttack: actionPlay?.guardGuess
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
		// Si la carte à jouer n'est pas le Prince, on peut cibler tous les joueurs sauf soi même
		if (actionPlay?.card.label !== CardLabel.PRINCE) {
			return players.filter((p) => p.id !== socket.id);
		}

		// Supprimer la protection de la servante du joueur actuel, le tour de protection etant fini
		const res = [...players];
		const currentPlayer = getPlayer(playerTurnId as string);
		if (!currentPlayer) return [];
		if (currentPlayer?.isProtected) {
			currentPlayer.isProtected = false;
			setPlayers((players) => players.map((p) => (p.id === playerTurnId ? currentPlayer : p)));
		}
		return res.map((p) => (p.id === playerTurnId ? currentPlayer : p));
	};

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
	};

	// Le cas de la comtesse: si le joueur a un roi ou un prince, il doit jouer la comtesse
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
				<div className="flex flex-col gap-8">
					<div>
						{players.map((player) => (
							<div key={player.id} className="flex justify-center gap-2">
								<p className={`${player.id === playerTurnId && 'font-bold'}`}>{player.name}: </p>
								Main: {player.cards.map((c) => c.label).join(', ')}
							</div>
						))}
						{playerTurnId && !winners && (
							<p className="mx-auto w-fit rounded-md border border-slate-400 p-2">
								C'est au tour de {getPlayer(playerTurnId)?.name}
							</p>
						)}
					</div>

					<div className="flex w-full justify-evenly">
						<div>
							<p>Deck : {deck.length} cartes </p>
							<p>Carte jouées :</p>
							{playedCards.map((card, i) => (
								<div key={`${card.value}-${i}`}>{card.label}</div>
							))}
							{/* Current user's turn */}
							{socket.id === playerTurnId && (
								<>
									{displayRoleByPresteAction ? (
										<p>
											Le rôle de {displayRoleByPresteAction.targetedPlayer} est:{' '}
											{displayRoleByPresteAction.value}
										</p>
									) : getPlayer(playerTurnId as string)?.cards.length === 1 ? (
										<>{!winners && <Button onClick={() => pickCard()}>Piocher</Button>}</>
									) : (
										<>
											{actionPlay ? (
												<div className="flex gap-2">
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
												</div>
											) : (
												<div className="flex gap-2">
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
												</div>
											)}
										</>
									)}
								</>
							)}
						</div>
						<CardUi className={'w-[380px]'}>
							<CardHeader>
								<CardTitle>Activité</CardTitle>
							</CardHeader>
							<CardContent className="h-[200px] overflow-y-auto">
								<div className="flex flex-col gap-2">
									{activities.map((act) => (
										<div key={act}>
											<p className="typing-text">{act}</p>
										</div>
									))}
								</div>
							</CardContent>
						</CardUi>
					</div>

					{winners && <p className="text-3xl font-bold">{winners}</p>}
				</div>
			)}
		</div>
	);
};

export default Game;
