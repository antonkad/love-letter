import { Card } from './Card';
import { Player } from './Player';

export interface Room {
	roomId: string;
	roomName: string;
	players: Player[];
	gameStarted?: boolean;
	deck: Card[];
	mysteryCard?: Card;
	playedCards: Card[];
	playerTurn: Player;
	activities: string[];
	roundWinners?: { players: Player[]; label: string };
}

export interface RoundWinner {
	players: Player[];
	label: string;
}
