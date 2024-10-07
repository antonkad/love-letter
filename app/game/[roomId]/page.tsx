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
import { guardGuessList, reorder } from '@/lib/utils';
import { ActionPlay } from '@/models/ActionPlay';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room } from '@/models/Room';
import { useEffect, useRef, useState } from 'react';
import { DragDropContext, Draggable, Droppable, DropResult } from 'react-beautiful-dnd';

const Game = ({ params }: { params: { roomId: string } }) => {
	const [room, setRoom] = useState<Room>();
	const [playedCards, setPlayedCards] = useState<Card[]>([]);
	const [players, setPlayers] = useState<Player[]>([]);
	const [currentPlayerId, setCurrentPlayerId] = useState<string>();
	const [actionPlay, setActionPlay] = useState<ActionPlay | undefined>();
	const [winners, setWinners] = useState<string>();
	const [displayRoleByPresteAction, setDisplayRoleByPresteAction] = useState<{
		targetedPlayer: string;
		value: string;
	}>();
	const [activities, setActivities] = useState<string[]>([]);
	const activitiesRef = useRef(activities);
	const activitiesContentRef = useRef(null);

	const [deck, setDeck] = useState<Card[]>([]);
	const deckRef = useRef(deck);

	const [error, setError] = useState<string | undefined>();

	const socket = getSocket();

	const chancelierTitlesForDragAndDrop = [
		'Garder en main',
		'Avant dernière carte',
		'Dernière carte'
	];

	useEffect(() => {
		if (activitiesContentRef.current) {
			const el = activitiesContentRef.current as HTMLDivElement;
			el.scrollTop = el.scrollHeight;
		}
	}, [activities]);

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
				setCurrentPlayerId(room.players[0].id);
				setDeck(room.deck);
			}
		});

		socket.on('cardhasBeenPickFromDeck', (data: { player: Player; shuffledDeck: Card[] }) => {
			setPlayers((players) => {
				const updatedPlayers = updatePlayers(players, data.player);
				const res = updatedPlayers.filter(filterAlivePlayers);
				return res;
			});
			setDeck(data.shuffledDeck);
			deckRef.current = data.shuffledDeck;
		});

		socket.on(
			'cardWithoutAttackHasBeenPlayed',
			(data: { player: Player; playedCards: Card[]; lastCardAction: Card; deck?: Card[] }) => {
				if (!data.deck) {
					// Mettre à jour les activités sauf lorque que l'on replace les cartes au dessous du deck
					updateActivities(data);
				}

				setPlayedCards(data.playedCards);
				setPlayers((players) => {
					const updatedPlayers = updatePlayers(players, data.player);
					const res = updatedPlayers.filter(filterAlivePlayers);

					if (data.lastCardAction.label === CardLabel.CHANCELIER && data.deck) {
						// Mettre à jour le deck suite aux deux cartes remises au dessous grâce au chancelier
						setDeck(data.deck);
						deckRef.current = data.deck;
					}

					// Passe au tour suivant sauf si le joueur à 3 cartes === il est en train de jouer le chancelier
					if (data.player.cards.length !== 3) {
						passTurnToNextUser(res, data.player.id);
					}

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
					let updatedPlayers = updatePlayers(players, data.player);
					if (data.targetedPlayer) {
						updatedPlayers = updatePlayers(updatedPlayers, data.targetedPlayer);
					}
					const res = updatedPlayers.filter(filterAlivePlayers);

					// Le cas du prete, on affiche un retour utilsateur
					if (data.lastCardAction.label === CardLabel.PRETRE && data.targetedPlayer) {
						setDisplayRoleByPresteAction({
							targetedPlayer: data.targetedPlayer?.name,
							value: data.targetedPlayer?.cards[0].label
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

	const filterAlivePlayers = (player: Player) => {
		return !player.isDead;
	};

	const updatePlayers = (players: Player[], updatedPlayer: Player) => {
		return players.map((p) => updatePlayer(p, updatedPlayer));
	};

	const updatePlayer = (player: Player, updatedPlayer: Player) => {
		return player.id === updatedPlayer.id ? updatedPlayer : player;
	};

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

		setActivities([...act]);
		activitiesRef.current = act;
	};

	const passTurnToNextUser = (players: Player[], playerTurnId: string) => {
		setActionPlay(undefined);
		if (isGameFinished(players)) return;
		const index = players.findIndex((p) => p.id === playerTurnId);
		const nextPlayer = players[(index + 1) % players.length];

		setCurrentPlayerId(nextPlayer.id);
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
		socket.emit('pickCardFromDeck', (room as Room).roomId, currentPlayerId);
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
				playerId: currentPlayerId,
				roomId: (room as Room).roomId
			});
		} else {
			setActionPlay({ card, targetPlayer: true });
		}
	};

	/**
	 * Remettre les deux cartes choisies au dessous du deck (chancelier action)
	 */
	const replaceCardsBottomDeck = () => {
		const player = getPlayer(currentPlayerId as string);
		socket.emit('playChancellorAction', {
			card: actionPlay?.card,
			player: player,
			roomId: (room as Room).roomId
		});
	};

	const changeTargetPlayerValue = (targetPlayerId: string) => {
		const action = { ...actionPlay };
		action.targetedPlayer = getPlayer(targetPlayerId);
		setActionPlay(action as ActionPlay);
	};

	const changeGuessGuardValue = (value: CardLabel) => {
		const action = { ...actionPlay };
		action.guardGuess = value;
		setActionPlay(action as ActionPlay);
	};
	const playCard = () => {
		socket.emit('playCardWithAttack', {
			card: actionPlay?.card,
			targetedPlayer: actionPlay?.targetedPlayer,
			playerId: currentPlayerId,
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
		return players;
	};

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
	};

	// Le cas de la comtesse: si le joueur a un roi ou un prince, il doit jouer la comtesse
	const isCardNotPlayable = (card: Card) => {
		if (card.label === CardLabel.PRINCE || card.label === CardLabel.ROI) {
			const player = getPlayer(currentPlayerId as string);
			if (player) {
				return player.cards.some((c) => c.label === CardLabel.COMTESSE);
			}
		}
		return false;
	};

	const onDragEnd = (result: DropResult) => {
		// dropped outside the list
		if (!result.destination) {
			return;
		}

		const player = getPlayer(currentPlayerId as string);
		if (!player) return;
		const items = reorder(player.cards, result.source.index, result.destination.index);
		player.cards = items;

		setPlayers((players) => updatePlayers(players, player));
	};

	const renderAction = () => {
		if (displayRoleByPresteAction) {
			// Affichage du rôle de la cible du prêtre
			return (
				<p>
					Le rôle de {displayRoleByPresteAction.targetedPlayer} est:{' '}
					{displayRoleByPresteAction.value}
				</p>
			);
		} else if (getPlayer(currentPlayerId as string)?.cards.length === 1) {
			// Si à son tour, le joueur a une seule carte en main et que le jeu n'est pas fini, il doit piocher
			return <>{!winners && <Button onClick={() => pickCard()}>Piocher</Button>}</>;
		} else if (getPlayer(currentPlayerId as string)?.cards.length === 3) {
			// Choix entre les trois cartes à l'action du chancelier
			return (
				<DragDropContext onDragEnd={onDragEnd}>
					<Droppable droppableId="droppable" direction="horizontal">
						{(provided) => (
							<div
								className="grid w-fit grid-cols-3 gap-x-4 gap-y-2 rounded-md bg-stone-300 p-4"
								ref={provided.innerRef}
								{...provided.droppableProps}
							>
								{chancelierTitlesForDragAndDrop.map((title) => (
									<p key={title} className="text-center text-sm">
										{title}
									</p>
								))}
								{getPlayer(currentPlayerId as string)?.cards.map((card, i) => (
									<Draggable
										key={`${card.value}-${i}`}
										draggableId={`${card.value}-${i}`}
										index={i}
									>
										{(provided, snapshot) => (
											<div
												ref={provided.innerRef}
												{...provided.draggableProps}
												{...provided.dragHandleProps}
												// style={getItemStyle(snapshot.isDragging, provided.draggableProps.style)}
												className={`bg-white p-4 ${snapshot.isDragging ? 'border border-stone-500' : 'border-none'}`}
											>
												{card.label}
											</div>
										)}
									</Draggable>
								))}
								{provided.placeholder}
								<div className="col-span-3 flex justify-center">
									<Button onClick={() => replaceCardsBottomDeck()}>Valider</Button>
								</div>
							</div>
						)}
					</Droppable>
				</DragDropContext>
			);
		} else if (actionPlay) {
			// Affichage des select pour selectionné action sur un joueur ou un rôle
			return (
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
										<SelectItem key={player.id} value={player.id} disabled={player.isProtected}>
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
			);
		} else {
			return (
				// Affichage des cartes du joueur pour qu'il puisse choisir laquelle jouer
				<div className="flex gap-2">
					{getPlayer(currentPlayerId as string)?.cards.map((card, i) => (
						<div key={`${card.value}-${i}`}>
							<Button disabled={isCardNotPlayable(card)} onClick={() => chooseCardToPlay(card)}>
								{card.label}
							</Button>
						</div>
					))}
				</div>
			);
		}
	};

	return (
		<div>
			{error && <p> {error} </p>}
			{!error && (
				<div className="flex flex-col gap-8">
					<div>
						{players.map((player) => (
							<div key={player.id} className="flex justify-center gap-2">
								<p className={`${player.id === currentPlayerId && 'font-bold'}`}>{player.name}: </p>
								Main: {player.cards.map((c) => c.label).join(', ')}
							</div>
						))}
						{currentPlayerId && !winners && (
							<p className="mx-auto w-fit rounded-md border border-slate-400 p-2">
								C&apos;est au tour de {getPlayer(currentPlayerId)?.name}
							</p>
						)}
					</div>

					<div className="flex w-full flex-col gap-8">
						<div>
							<p>Deck : {deck.length} cartes </p>
							<p>Carte jouées :</p>
							{playedCards.map((card, i) => (
								<div key={`${card.value}-${i}`}>{card.label}</div>
							))}
							{/* Current user's turn */}
							{socket.id === currentPlayerId && <>{renderAction()}</>}
						</div>
						<CardUi className={'w-[380px] rounded-sm'}>
							<CardHeader>
								<CardTitle>Activité</CardTitle>
							</CardHeader>
							<CardContent
								ref={activitiesContentRef}
								className="h-[200px] overflow-auto scroll-smooth pb-0"
							>
								<div className="flex flex-col gap-2">
									{activities.map((act) => (
										<p key={act} className="typing-text">
											{act}
										</p>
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
