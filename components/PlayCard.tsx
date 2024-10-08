'use client';

import { Button } from '@/components/ui/button';
import {
	Select,
	SelectContent,
	SelectItem,
	SelectTrigger,
	SelectValue
} from '@/components/ui/select';

import { guardGuessList, reorder } from '@/lib/utils';
import { ActionPlay } from '@/models/ActionPlay';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { DragDropContext, Draggable, Droppable, DropResult } from 'react-beautiful-dnd';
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
	setActionPlay: (action: ActionPlay) => void;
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
	const chancelierTitlesForDragAndDrop = [
		'Garder en main',
		'Avant dernière carte',
		'Dernière carte'
	];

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
			return players.filter((p) => p.id !== socketId);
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

	const renderAction = () => {
		if (displayRoleByPresteAction) {
			// Affichage du rôle de la cible du prêtre
			return (
				<p>
					Le rôle de {displayRoleByPresteAction.targetedPlayer} est:{' '}
					{displayRoleByPresteAction.value}
				</p>
			);
		} else if (getPlayer(currentPlayerId)?.cards.length === 3) {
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
								{getPlayer(currentPlayerId)?.cards.map((card, i) => (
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
												className={`bg-white p-4 ${snapshot.isDragging ? 'border border-stone-500' : 'border-none'}`}
											>
												{card.label}
											</div>
										)}
									</Draggable>
								))}
								{provided.placeholder}
								<div className="col-span-3 flex justify-center">
									<Button onClick={() => onReplaceCardsBottomDeck()}>Valider</Button>
								</div>
							</div>
						)}
					</Droppable>
				</DragDropContext>
			);
		} else if (actionPlay) {
			// Affichage des select pour selectionné action sur un joueur ou un rôle
			return (
				<div className="flex items-center gap-2">
					{actionPlay.targetPlayer && (
						<div className="flex items-center gap-2">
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
					<Button disabled={cantValidateAction()} onClick={() => onPlayCard()}>
						Valider
					</Button>
				</div>
			);
		} else {
			return (
				// Affichage des cartes du joueur pour qu'il puisse choisir laquelle jouer
				<div className="flex gap-2">
					{getPlayer(currentPlayerId)?.cards.map((card, i) => (
						<div key={`${card.value}-${i}`}>
							<Button
								className="h-20 w-fit p-2"
								disabled={isCardNotPlayable(card)}
								onClick={() => onChooseCardToPlay(card)}
							>
								{card.label}
							</Button>
						</div>
					))}
				</div>
			);
		}
	};

	return <> {renderAction()}</>;
};
export default PlayCard;
