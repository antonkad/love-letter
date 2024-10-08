'use client';

import { Card as CardUi } from '@/components/ui/card';
import { Card } from '@/models/Card';
import { Player } from '@/models/Player';

interface Props {
	deck: Card[];
	playedCards: Card[];
	currentPlayer: Player | undefined;
	winners: string | undefined;
	socketId: string;
	onDrawCard: () => void;
}

const Table = ({ deck, playedCards, currentPlayer, winners, socketId, onDrawCard }: Props) => {
	const isDeckEnabled = () => {
		const isCurrentPlayer = currentPlayer?.id === socketId;
		const currentPlayerHasOneCard = currentPlayer?.cards.length === 1;
		const winnersExist = winners !== undefined;

		return !winnersExist && isCurrentPlayer && currentPlayerHasOneCard;
	};

	const getPlayedCardPosition = (i: number) => {
		// On affiche 7 cartes par colonne
		const nbCardsPerColumn = 7;
		let res = { top: 12, left: 32 };

		// Calculer la position `top`
		if (i % nbCardsPerColumn === 0) {
			res.top = 12;
		} else {
			res.top += (i % nbCardsPerColumn) * 25;
		}

		// Calculer la position `left`
		const columnIndex = Math.floor(i / nbCardsPerColumn);
		res.left += columnIndex * 100;

		return { top: `${res.top}px`, left: `${res.left}px` };
	};

	return (
		<CardUi className="relative flex min-h-64 w-5/6 flex-row items-center justify-between px-8 py-3 md:w-2/3 lg:w-2/5">
			<div>
				{playedCards.map((card, i) => (
					<div
						key={`${card.label}-${i}`}
						className={`absolute h-20 w-20 rounded-md border border-white bg-primary p-1 text-center text-xs font-medium text-white shadow-lg`}
						style={getPlayedCardPosition(i)}
					>
						{card.label}
					</div>
				))}
			</div>

			{/* Deck  */}
			<div className="flex flex-col items-center">
				<div
					className={`h-20 w-12 rounded-md bg-primary ${!isDeckEnabled() ? 'cursor-not-allowed opacity-50' : 'animate-pulse cursor-pointer'}`}
					onClick={() => {
						if (!isDeckEnabled()) return;
						onDrawCard();
					}}
				></div>
				<p className="text-sm">
					{deck.length} carte{deck.length > 1 && 's'}
				</p>
			</div>
		</CardUi>
	);
};
export default Table;
