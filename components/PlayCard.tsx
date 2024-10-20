'use client';

import CardComponent from '@/components/CardComponent';
import {
	AlertDialog,
	AlertDialogContent,
	AlertDialogDescription,
	AlertDialogHeader,
	AlertDialogTitle
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Card as CardUi } from '@/components/ui/card';
import {
	Dialog,
	DialogContent,
	DialogFooter,
	DialogHeader,
	DialogTitle
} from '@/components/ui/dialog';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';
import { guardGuessList } from '@/lib/game';
import { reorder } from '@/lib/utils';
import { ActionPlay } from '@/models/ActionPlay';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { useEffect, useState } from 'react';
import { DragDropContext, Draggable, Droppable, DropResult } from 'react-beautiful-dnd';
import PlayerNameAndPoint from './PlayerNameAndPoint';
import { Progress } from './ui/progress';

interface Props {
	displayRoleByPresteAction:
		| {
				targetedPlayer: string;
				value: string;
		  }
		| undefined;
	currentPlayerId: string;
	players: Player[];
	socketId: string;
	actionPlay: ActionPlay | undefined;
	setActionPlay: (action: ActionPlay | undefined) => void;
	onReplaceCardsBottomDeck: () => void;
	onPlayCard: () => void;
	onChooseCardToPlay: (card: Card) => void;
	onUpdatePlayer: (player: Player) => void;
}

const PlayCard = ({
	displayRoleByPresteAction,
	currentPlayerId,
	players,
	socketId,
	actionPlay,
	setActionPlay,
	onReplaceCardsBottomDeck,
	onPlayCard,
	onChooseCardToPlay,
	onUpdatePlayer
}: Props) => {
	const [progress, setProgress] = useState(0);

	const getTitleForChancellor = () => {
		const baseTitles = ['Garder en main', 'Dernière carte'];
		return getPlayer(currentPlayerId)?.cards.length === 2
			? baseTitles
			: [...baseTitles.slice(0, 1), 'Avant dernière carte', baseTitles[1]];
	};

	useEffect(() => {
		if (displayRoleByPresteAction) {
			const interval = setInterval(() => {
				setProgress((prev) => {
					if (prev < 100) {
						return prev + 1;
					} else {
						clearInterval(interval);
						return 100;
					}
				});
			}, 40);

			return () => clearInterval(interval);
		}
	}, [displayRoleByPresteAction]);

	const getPlayer = (id: string) => {
		return players.find((p) => p.id === id);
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

	const getPlayersWhoCanBeTargeted = () => {
		// Si la carte à jouer n'est pas le Prince, on peut cibler tous les joueurs sauf soi même
		if (actionPlay?.card.label !== CardLabel.PRINCE) {
			return players.filter((p) => p.socketId !== socketId);
		}
		return players;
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

	// Le cas de la comtesse: si le joueur a un roi ou un prince, il doit jouer la comtesse
	const isCardNotPlayable = (card: Card) => {
		if (card.label === CardLabel.PRINCE || card.label === CardLabel.ROI) {
			const player = getPlayer(currentPlayerId);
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

		const player = getPlayer(currentPlayerId);
		if (!player) return;
		const items = reorder(player.cards, result.source.index, result.destination.index);
		player.cards = items;

		onUpdatePlayer(player);
	};

	const handleOpenDialogChange = (open: boolean) => {
		// Gérer la fermeture du dialogue ici
		if (!open) {
			setActionPlay(undefined);
		}
	};

	const renderAction = () => {
		if (displayRoleByPresteAction) {
			// Affichage du rôle de la cible du prêtre
			return (
				<AlertDialog open={!!displayRoleByPresteAction.value}>
					<AlertDialogContent>
						<AlertDialogHeader>
							<AlertDialogTitle>Action du prêtre</AlertDialogTitle>
							<AlertDialogDescription asChild>
								<div className="flex flex-col gap-6">
									<p>
										Le rôle de {displayRoleByPresteAction.targetedPlayer} est{' '}
										<span className="font-bold">{displayRoleByPresteAction.value}</span>
									</p>
									<Progress value={progress}></Progress>
								</div>
							</AlertDialogDescription>
						</AlertDialogHeader>
					</AlertDialogContent>
				</AlertDialog>
			);
		} else if (actionPlay) {
			return (
				<>
					{actionPlay.card.label === CardLabel.CHANCELIER ? (
						<DragDropContext onDragEnd={onDragEnd}>
							<Droppable droppableId="droppable" direction="horizontal">
								{(provided) => (
									<CardUi
										className="grid w-fit place-items-center gap-x-4 gap-y-2 p-4"
										style={{
											gridTemplateColumns: `repeat(${getPlayer(currentPlayerId)?.cards.length}, minmax(0, 1fr))`
										}}
										ref={provided.innerRef}
										{...provided.droppableProps}
									>
										{getTitleForChancellor().map((title) => (
											<p key={title} className="text-sm">
												{title}
											</p>
										))}

										{getPlayer(currentPlayerId)?.cards.map((card, i) => (
											<Draggable
												key={`${card.value}-${i}`}
												draggableId={`${card.value}-${i}`}
												index={i}
											>
												{(provided, snapshot) => (
													<CardComponent
														ref={provided.innerRef}
														{...provided.draggableProps}
														{...provided.dragHandleProps}
														className={`${snapshot.isDragging ? 'border border-primary' : 'border-none duration-300 hover:scale-110'}`}
														card={card}
													></CardComponent>
												)}
											</Draggable>
										))}
										{provided.placeholder}
										<Button
											style={{
												gridColumn: `span ${getPlayer(currentPlayerId)?.cards.length} / span ${getPlayer(currentPlayerId)?.cards.length}`
											}}
											onClick={() => onReplaceCardsBottomDeck()}
										>
											Valider
										</Button>
									</CardUi>
								)}
							</Droppable>
						</DragDropContext>
					) : (
						<Dialog open={true} onOpenChange={handleOpenDialogChange}>
							<DialogContent aria-describedby="action-dialog">
								<DialogHeader>
									<DialogTitle>Action {actionPlay.card.label}</DialogTitle>
								</DialogHeader>
								<div id="action-dialog" className="flex flex-col items-center gap-2">
									{actionPlay.targetPlayer && (
										<div className="flex items-center gap-2">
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
										</div>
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
								</div>
								<DialogFooter>
									<Button disabled={cantValidateAction()} onClick={() => onPlayCard()}>
										Valider
									</Button>
								</DialogFooter>
							</DialogContent>
						</Dialog>
					)}
				</>
			);
		} else {
			return (
				// Affichage des cartes du joueur pour qu'il puisse choisir laquelle jouer
				<div className="flex flex-col gap-1 text-center">
					<PlayerNameAndPoint player={getPlayer(currentPlayerId)} currentPlayerId={socketId} />
					<div className="flex gap-2">
						{getPlayer(currentPlayerId)?.cards.map((card, i) => (
							<div key={`${card.value}-${i}`}>
								<CardComponent
									className="cursor-pointer duration-300 hover:scale-110"
									disabled={isCardNotPlayable(card)}
									onClick={() => onChooseCardToPlay(card)}
									card={card}
								></CardComponent>
							</div>
						))}
					</div>
				</div>
			);
		}
	};

	return <>{renderAction()}</>;
};
export default PlayCard;
