import { Card } from './Card';
import { Player } from './Player';

export interface Room {
	roomId: string;
	roomName: string;
	hostId?: string;
	players: Player[];
	gameStarted?: boolean;
	deck: Card[];
	mysteryCard?: Card;
	playedCards: Card[];
}
