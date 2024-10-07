import { Card, CardLabel } from './Card';
import { Player } from './Player';

export interface ActionPlay {
	card: Card;
	targetPlayer: boolean;
	targetedPlayer?: Player;
	guardGuess?: CardLabel;
}
