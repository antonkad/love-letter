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
import { deck as initialDeck } from '@/lib/game';
import { getSocket } from '@/lib/socket';
import { ActionPlay } from '@/models/ActionPlay';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room, RoundWinner } from '@/models/Room';
import { Scale } from 'lucide-react';
import { Tooltip } from 'react-tooltip';

const Game = ({ params }: { params: { roomId: string } }) => {
	const [openRules, setOpenRules] = useState<boolean>(false);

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

	const [deck, setDeck] = useState<Card[]>([]);

	const [error, setError] = useState<string | undefined>();

	const socket = getSocket();

	useEffect(() => {
		// Rejoindre la session
		const playerId = sessionStorage.getItem('playerId');
		socket.emit('reconnectPlayer', { roomId: params.roomId, playerId });

		// initialisation de la partie
		socket.on('roomUpdated', (rooms: Room[]) => {
			console.log('roomUpdated', rooms);
			const r = rooms.find((room) => room.roomId === params.roomId);

			if (!r) {
				setError("La session n'existe pas");
			} else if (!r.gameStarted) {
				setError("La session n'est pas encore commencée");
			} else {
				const pId = r.players.find((p) => p.socketId === socket.id)?.id;
				if (pId) {
					sessionStorage.setItem('playerId', pId);
				}
				setPlayers(r.players);
				setCurrentPlayerId(r.playerTurn.id);
				setDeck(r.deck);
				setPlayedCards(r.playedCards);
				setActivities(r.activities);
				activitiesRef.current = r.activities;
				setWinners(r.roundWinners?.label);

				if (
					r.lastActionPlay?.card.label === CardLabel.CHANCELIER &&
					r.lastActionPlay?.playedBy.id === r.playerTurn.id
				) {
					const chancellorCard = initialDeck.find((c) => c.label === CardLabel.CHANCELIER) as Card;
					setActionPlay({ card: chancellorCard, targetPlayer: false });
				}
			}
		});

		socket.on('cardhasBeenPickFromDeck', (data: { player: Player; shuffledDeck: Card[] }) => {
			setPlayers((players) => {
				return updatePlayers(players, data.player);
			});
			setDeck(data.shuffledDeck);
		});

		socket.on(
			'cardWithoutAttackHasBeenPlayed',
			(data: {
				player: Player;
				playedCards: Card[];
				lastCardAction: Card;
				deck?: Card[];
				winners?: RoundWinner;
				canPassNextTurn: boolean;
			}) => {
				if (
					(data.lastCardAction.label === CardLabel.CHANCELIER && !data.canPassNextTurn) ||
					(data.lastCardAction.label !== CardLabel.CHANCELIER && data.canPassNextTurn)
				) {
					// Mettre à jour les activités sauf lorque que l'on replace les cartes au dessous du deck
					updateActivities(data);
				}
				if (data.deck) {
					setDeck(data.deck);
				}

				setPlayedCards([...data.playedCards]);
				setPlayers((players) => {
					const updatedPlayers = updatePlayers(players, data.player);
					const alivePlayers = updatedPlayers.filter(filterAlivePlayers);

					if (data.lastCardAction.label === CardLabel.CHANCELIER && !data.canPassNextTurn) {
						// Le joueur doit choisir ses cartes pour le chancelier
						return [...alivePlayers];
					}
					passTurnToNextUser(alivePlayers, data.player.id, data.winners);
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
				winners?: RoundWinner;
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
							passTurnToNextUser(alivePlayers, data.player.id, data.winners);
						}, 5000);
					} else {
						passTurnToNextUser(alivePlayers, data.player.id, data.winners);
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

		socket.emit('updateActivities', { roomId: params.roomId, activities: [...act] });
		setActivities([...act]);
		activitiesRef.current = act;
	};

	const passTurnToNextUser = (players: Player[], playerTurnId: string, winners?: RoundWinner) => {
		setActionPlay(undefined);
		if (isGameFinished(winners)) return;
		const index = players.findIndex((p) => p.id === playerTurnId);
		const nextPlayer = players[(index + 1) % players.length];
		socket.emit('changePlayerTurn', { roomId: params.roomId, player: nextPlayer });
		setCurrentPlayerId(nextPlayer.id);
	};

	const isGameFinished = (winners?: RoundWinner) => {
		if (winners) {
			setWinners(winners.label);
			return true;
		}
		return false;
	};

	const pickCard = () => {
		socket.emit('pickCardFromDeck', params.roomId, currentPlayerId);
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
				roomId: params.roomId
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
			roomId: params.roomId
		});
	};

	const playCard = () => {
		socket.emit('playCardWithAttack', {
			card: actionPlay?.card,
			targetedPlayerId: actionPlay?.targetedPlayer?.id,
			playerId: currentPlayerId,
			roomId: params.roomId,
			guardAttack: actionPlay?.guardGuess
		});
	};

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
	};

	const replay = () => {
		if (winners) {
			socket.emit('replay', params.roomId);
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
								players={players.filter((p) => p.socketId !== socket.id)}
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
							{socket.id === getPlayer(currentPlayerId as string)?.socketId &&
							(getPlayer(currentPlayerId as string)?.cards.length === 2 ||
								getPlayer(currentPlayerId as string)?.cards.length === 3 ||
								displayRoleByPresteAction) ? (
								<PlayCard
									displayRoleByPresteAction={displayRoleByPresteAction}
									currentPlayerId={currentPlayerId as string}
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
											{socket.id === player.socketId && (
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
