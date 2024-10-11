/* eslint-disable react-hooks/exhaustive-deps */
'use client';
import Players from '@/components/Players';
import React, { useEffect, useRef, useState } from 'react';

import Activities from '@/components/Activities';
import Badge from '@/components/Badge';
import CardComponent from '@/components/CardComponent';
import PlayCard from '@/components/PlayCard';
import PlayerNameAndPoint from '@/components/PlayerNameAndPoint';
import Rules from '@/components/Rules';
import Table from '@/components/Table';
import { Button } from '@/components/ui/button';
import {
	Dialog,
	DialogContent,
	DialogDescription,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import { getSocket } from '@/lib/socket';
import { ActionPlay } from '@/models/ActionPlay';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room } from '@/models/Room';
import { Scale } from 'lucide-react';
import { Tooltip } from 'react-tooltip';

const Game = ({ params }: { params: { roomId: string } }) => {
	const [openRules, setOpenRules] = useState<boolean>(false);

	const [room, setRoom] = useState<Room>();
	const [playedCards, setPlayedCards] = useState<Card[]>([]);
	const [players, setPlayers] = useState<Player[]>([]);
	const [currentPlayerId, setCurrentPlayerId] = useState<string>();
	const [actionPlay, setActionPlay] = useState<ActionPlay | undefined>();
	const [winners, setWinners] = useState<string>();
	const lastWinnerRef = useRef<Player>();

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
			const r = rooms.find((room) => room.roomId === params.roomId);

			if (!r) {
				setError("La session n'existe pas");
			} else if (!r.gameStarted) {
				setError("La session n'est pas encore commencée");
			} else {
				if (!room) {
					setRoom(r);
				}
				setPlayers(r.players);
				setCurrentPlayerId(lastWinnerRef?.current ? lastWinnerRef.current.id : r.players[0].id);
				setDeck(r.deck);
				deckRef.current = r.deck;
				setActivities([]);
				setWinners(undefined);
				setPlayedCards([]);
				activitiesRef.current = [];
				lastWinnerRef.current = undefined;
			}
		});

		socket.on('cardhasBeenPickFromDeck', (data: { player: Player; shuffledDeck: Card[] }) => {
			setPlayers((players) => {
				return updatePlayers(players, data.player);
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

				setPlayedCards([...data.playedCards]);
				setPlayers((players) => {
					const updatedPlayers = updatePlayers(players, data.player);
					const alivePlayers = updatedPlayers.filter(filterAlivePlayers);

					if (data.lastCardAction.label === CardLabel.CHANCELIER) {
						if (data.deck) {
							// Mettre à jour le deck suite aux deux cartes remises au dessous grâce au chancelier
							setDeck(data.deck);
							deckRef.current = data.deck;
						} else if (deckRef.current.length > 0) {
							// Le chancelier doit choisir ses cartes
							return [...alivePlayers];
						}
					}
					passTurnToNextUser(alivePlayers, data.player.id);
					return [...alivePlayers];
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

				setPlayedCards([...data.playedCards]);
				setPlayers((players) => {
					let updatedPlayers = updatePlayers(players, data.player);
					if (data.targetedPlayer) {
						updatedPlayers = updatePlayers(updatedPlayers, data.targetedPlayer);
					}
					const alivePlayers = updatedPlayers.filter(filterAlivePlayers);

					// Le cas du prete, on affiche un retour utilsateur
					if (data.lastCardAction.label === CardLabel.PRETRE && data.targetedPlayer) {
						setDisplayRoleByPresteAction({
							targetedPlayer: data.targetedPlayer?.name,
							value: data.targetedPlayer?.cards[0].label
						});
						// Réinitialise la valeur après 5 secondes
						setTimeout(() => {
							setDisplayRoleByPresteAction(undefined);
							passTurnToNextUser(alivePlayers, data.player.id);
						}, 5000);
					} else {
						passTurnToNextUser(alivePlayers, data.player.id);
					}

					return [...alivePlayers];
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
			handleSinglePlayerWin(players[0]);
			return true;
		} else if (deckRef.current.length === 0) {
			const playerWithHighestCard = players.reduce((acc, p) =>
				acc.cards[0].value > p.cards[0].value ? acc : p
			);

			const playersWithSameCard = players.filter(
				(p) => p.cards[0].value === playerWithHighestCard.cards[0].value
			);

			if (playersWithSameCard.length > 1) {
				handleEqualPlayers(playersWithSameCard);
			} else {
				handleHighestCardWin(playerWithHighestCard, players);
			}
			return true;
		}
		return false;
	};

	const handleSinglePlayerWin = (winner: Player) => {
		const points = winner.hasSpy ? 2 : 1;
		winner.points += points;
		lastWinnerRef.current = winner;
		setPlayers((players) => updatePlayers(players, winner));
		setWinners(
			`Le gagnant est ${winner.name} avec ${points} point${points > 1 ? 's' : ''} (${winner.cards[0].label})`
		);
	};

	const handleHighestCardWin = (playerWithHighestCard: Player, players: Player[]) => {
		playerWithHighestCard.points += 1;

		const playersWithSpy = players.filter((p) => p.hasSpy);
		let winnerBySpy = '';

		if (playerWithHighestCard.hasSpy && playersWithSpy.length === 1) {
			winnerBySpy = `${playerWithHighestCard.name} gagne 2 points avec l'espionne.`;
			playerWithHighestCard.points += 1;
		} else if (playersWithSpy.length === 1) {
			winnerBySpy = `${playersWithSpy[0].name} gagne 1 point avec l'espionne.`;
			playersWithSpy[0].points += 1;
			setPlayers((players) => updatePlayers(players, playersWithSpy[0]));
		}

		setPlayers((players) => updatePlayers(players, playerWithHighestCard));

		lastWinnerRef.current = playerWithHighestCard;

		setWinners(
			`Le gagnant est ${playerWithHighestCard.name} avec ${playerWithHighestCard.points} point${playerWithHighestCard.points > 1 ? 's' : ''} (${playerWithHighestCard.cards[0].label}). ${winnerBySpy}`
		);
	};

	const handleEqualPlayers = (playersWithSameCard: Player[]) => {
		const spyPlayers = playersWithSameCard.filter((p) => p.hasSpy);
		let winnerBySpy = '';
		let spyPlayer: Player | undefined;

		if (spyPlayers.length === 1) {
			winnerBySpy = `${spyPlayers[0].name} gagne 1 point en plus avec l'espionne.`;
			spyPlayer = spyPlayers[0];
		}

		playersWithSameCard.forEach((player) => {
			const points = player.id === spyPlayer?.id ? 2 : 1;
			player.points += points;
			setPlayers((players) => updatePlayers(players, player));
		});

		lastWinnerRef.current = spyPlayer || playersWithSameCard[0];

		setWinners(
			`Il y a égalité entre ${playersWithSameCard.map((p) => p.name).join(' et ')} avec 1 point chacun. ${winnerBySpy}`
		);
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

	const playCard = () => {
		socket.emit('playCardWithAttack', {
			card: actionPlay?.card,
			targetedPlayerId: actionPlay?.targetedPlayer?.id,
			playerId: currentPlayerId,
			roomId: (room as Room).roomId,
			guardAttack: actionPlay?.guardGuess
		});
	};

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
	};

	const replay = () => {
		if (winners) {
			socket.emit('replay', {
				roomId: (room as Room).roomId,
				players
			});
		}
	};

	return (
		<>
			{error && <p> {error} </p>}
			{!error && (
				<>
					<div className="flex justify-between">
						<Button
							variant="default"
							className="rounded-full"
							onClick={() => setOpenRules(!openRules)}
							data-tooltip-id="rules-tooltip"
							data-tooltip-content={'Règles du jeu'}
						>
							<Scale size={20} />
						</Button>
						{currentPlayerId && !winners && (
							<h3 className="text-xl font-bold">
								C&apos;est au tour de {getPlayer(currentPlayerId)?.name}{' '}
							</h3>
						)}

						<Button
							variant="default"
							className="rounded-full"
							disabled={!winners}
							onClick={() => replay()}
						>
							Rejouer
						</Button>
					</div>

					{socket?.id && (
						<div className="flex flex-col items-center justify-center gap-4">
							<Players
								players={players.filter((p) => p.id !== socket.id)}
								currentPlayerId={currentPlayerId}
							/>

							<Table
								deck={deck}
								playedCards={playedCards}
								currentPlayer={getPlayer(currentPlayerId as string)}
								winners={winners}
								socketId={socket.id}
								onDrawCard={pickCard}
							></Table>

							{/* Current user's turn */}
							{socket.id === currentPlayerId &&
							(getPlayer(currentPlayerId)?.cards.length === 2 ||
								getPlayer(currentPlayerId)?.cards.length === 3 ||
								displayRoleByPresteAction) ? (
								<PlayCard
									displayRoleByPresteAction={displayRoleByPresteAction}
									currentPlayerId={currentPlayerId}
									players={players}
									socketId={socket.id}
									actionPlay={actionPlay}
									setActionPlay={setActionPlay}
									onReplaceCardsBottomDeck={replaceCardsBottomDeck}
									onPlayCard={playCard}
									onChooseCardToPlay={chooseCardToPlay}
									onUpdatePlayer={(player) =>
										setPlayers((players) => updatePlayers(players, player))
									}
								></PlayCard>
							) : (
								<>
									{/* Each player sees his card */}
									{players.map((player) => (
										<React.Fragment key={player.id}>
											{socket.id === player.id && (
												<div className="flex items-end gap-2">
													<div className="flex flex-col gap-2">
														{player.hasSpy && <Badge type={CardLabel.ESPIONNE} />}
														{player.isProtected && <Badge type={CardLabel.SERVANTE} />}
													</div>
													<div className="flex flex-col gap-1 text-center">
														<PlayerNameAndPoint
															player={getPlayer(player.id)}
															currentPlayerId={currentPlayerId}
														/>
														<CardComponent
															card={player.cards[0].label as CardLabel}
														></CardComponent>
													</div>
												</div>
											)}
										</React.Fragment>
									))}
								</>
							)}
							{winners && <p className="text-3xl font-bold">{winners}</p>}

							<Activities activities={activities} />
						</div>
					)}
				</>
			)}
			<Dialog open={openRules} onOpenChange={(open) => setOpenRules(open)}>
				<DialogContent
					onOpenAutoFocus={(e) => e.preventDefault()}
					className="max-h-[80vh] overflow-y-auto bg-parchment bg-cover bg-no-repeat"
				>
					<DialogHeader>
						<DialogTitle>Règles du jeu</DialogTitle>
					</DialogHeader>
					<DialogDescription>
						<Rules />
					</DialogDescription>
				</DialogContent>
			</Dialog>
			<Tooltip id="rules-tooltip" />
		</>
	);
};

export default Game;
