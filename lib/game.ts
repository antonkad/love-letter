import { getPlayer } from '@/lib/utils';
import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room } from '@/models/Room';

export const deck: Card[] = [
	...Array(2).fill({ value: 0, label: CardLabel.ESPIONNE }),
	...Array(6).fill({ value: 1, label: CardLabel.GARDE }),
	...Array(2).fill({ value: 2, label: CardLabel.PRETRE }),
	...Array(2).fill({ value: 3, label: CardLabel.BARON }),
	...Array(2).fill({ value: 4, label: CardLabel.SERVANTE }),
	...Array(2).fill({ value: 5, label: CardLabel.PRINCE }),
	...Array(2).fill({ value: 6, label: CardLabel.CHANCELIER }),
	{ value: 7, label: CardLabel.ROI },
	{ value: 8, label: CardLabel.COMTESSE },
	{ value: 9, label: CardLabel.PRINCESSE }
];

export const guardGuessList: Card[] = [
	{ value: 0, label: CardLabel.ESPIONNE },
	{ value: 2, label: CardLabel.PRETRE },
	{ value: 3, label: CardLabel.BARON },
	{ value: 4, label: CardLabel.SERVANTE },
	{ value: 5, label: CardLabel.PRINCE },
	{ value: 6, label: CardLabel.CHANCELIER },
	{ value: 7, label: CardLabel.ROI },
	{ value: 8, label: CardLabel.COMTESSE },
	{ value: 9, label: CardLabel.PRINCESSE }
];

export const shuffleDeck = (array: Card[]): Card[] => {
	let currentIndex = array.length,
		randomIndex;

	// Tant qu'il reste des éléments à mélanger
	while (currentIndex !== 0) {
		// Choisir un élément restant au hasard
		randomIndex = Math.floor(Math.random() * currentIndex);
		currentIndex--;

		// Et échanger cet élément avec l'élément actuel
		[array[currentIndex], array[randomIndex]] = [array[randomIndex], array[currentIndex]];
	}

	return array;
};

export const startGame = (session: Room): Room => {
	session.gameStarted = true;

	// Mélanger le jeu de cartes et retirer une carte mystère
	const shuffledDeck = shuffleDeck([...deck]);
	const mysteryCard = shuffledDeck.pop() as Card;
	console.log('mystery card', mysteryCard);

	// Distribuer les cartes aux joueurs
	session.players.forEach((player) => {
		player.cards = [shuffledDeck.shift() as Card];
	});
	session.deck = shuffledDeck;
	session.mysteryCard = mysteryCard;
	return session;
};

export const pickCard = (session: Room, player: Player): Room => {
	//Retirer la protection du tour d'avant
	if (player.isProtected) {
		player.isProtected = false;
	}

	// Assigner la nouvelle carte au joueur
	const newCard = session.deck.shift() as Card;
	player.cards = [...player.cards, newCard];

	return session;
};

export const playCardWithoutAttack = (session: Room, player: Player, card: Card): Room => {
	removeCardFromHandAndAddToPlayedCards(session, player, card);

	switch (card.label) {
		case CardLabel.ESPIONNE:
			player.hasSpy = true;
			break;
		case CardLabel.SERVANTE:
			player.isProtected = true;
			break;
		case CardLabel.CHANCELIER:
			const cardsToDraw = session.deck.splice(0, 2);
			player.cards = [...player.cards, ...cardsToDraw];
			break;
		case CardLabel.PRINCESSE:
			player.isDead = true;
			break;
		default:
			break;
	}
	return session;
};

export const playCardWithAttack = (data: {
	session: Room;
	player: Player;
	card: Card;
	targetedPlayer?: Player;
	guardAttack?: CardLabel;
}): {
	player: Player;
	targetedPlayer: Player | undefined;
	playedCards: Card[];
	lastCardAction: Card;
	guardAttack?: CardLabel;
} => {
	removeCardFromHandAndAddToPlayedCards(data.session, data.player, data.card);

	// Cas spécial où tous les autres joueurs sont protégés par la servante, personne ne peut être ciblé
	if (!data.targetedPlayer) {
		return {
			player: data.player,
			targetedPlayer: undefined,
			playedCards: data.session.playedCards,
			lastCardAction: data.card,
			guardAttack: data.guardAttack
		};
	}

	const targetedPlayer = getPlayer(data.session, data.targetedPlayer.id);
	if (!targetedPlayer) throw new Error('Targeted player not found');

	switch (data.card.label) {
		case CardLabel.GARDE:
			if (targetedPlayer.cards[0].label === data.guardAttack) {
				targetedPlayer.isDead = true;
				data.session.playedCards.push(data.player.cards[0]);
			}
			break;

		case CardLabel.BARON:
			if (targetedPlayer.cards[0].value > data.player.cards[0].value) {
				data.player.isDead = true;
				data.session.playedCards.push(data.player.cards[0]);
			} else if (targetedPlayer.cards[0].value < data.player.cards[0].value) {
				targetedPlayer.isDead = true;
				data.session.playedCards.push(targetedPlayer.cards[0]);
			}
			break;
		case CardLabel.PRINCE:
			if (targetedPlayer.id === data.player.id) {
				// Je me défausse moi même
				data.session.playedCards.push(data.player.cards[0]);
				if (data.player.cards[0].label === CardLabel.PRINCESSE) {
					data.player.isDead = true;
				} else {
					data.player.cards =
						data.session.deck.length > 0
							? [data.session.deck.shift() as Card]
							: [data.session.mysteryCard as Card];
				}
			} else if (targetedPlayer.cards[0].label === CardLabel.PRINCESSE) {
				// Je fais défausser un joueur qui a la princesse
				targetedPlayer.isDead = true;
				data.session.playedCards.push(targetedPlayer.cards[0]);
			} else {
				// Je fais défausser un joueur
				data.session.playedCards.push(targetedPlayer.cards[0]);
				targetedPlayer.cards =
					data.session.deck.length > 0
						? [data.session.deck.shift() as Card]
						: [data.session.mysteryCard as Card];
			}
			break;
		case CardLabel.ROI:
			const temp = [...data.player.cards];
			data.player.cards = [...targetedPlayer.cards];
			targetedPlayer.cards = temp;
			break;
		default:
			break;
	}
	return {
		player: data.player,
		targetedPlayer,
		playedCards: data.session.playedCards,
		lastCardAction: data.card,
		guardAttack: data.guardAttack
	};
};

export const removeCardFromHandAndAddToPlayedCards = (
	session: Room,
	player: Player,
	card: Card
) => {
	// Retirer la carte jouée de la main du joueur
	if (player.cards[0].value === player.cards[1].value) {
		// if same card, remove one
		player.cards = [player.cards[0]];
	} else {
		// remove the card played
		player.cards = player.cards.filter((c) => c.value !== card.value);
	}

	//Ajouter la carte jouée à la liste des cartes jouées
	session.playedCards.push(card);
};

export const replay = (session: Room, updatedPlayers: Player[]): Room => {
	// Mélanger le jeu de cartes et retirer une carte mystère
	const shuffledDeck = shuffleDeck([...deck]);
	const mysteryCard = shuffledDeck.pop() as Card;

	// Distribuer les cartes aux joueurs et reset certain attributs et mettre à jour les points
	session.players.forEach((player) => {
		player.cards = [shuffledDeck.shift() as Card];
		player.isDead = false;
		player.hasSpy = false;
		player.isProtected = false;
		player.points += updatedPlayers.find((p) => p.id === player.id)?.points || 0;
	});
	session.deck = shuffledDeck;
	session.mysteryCard = mysteryCard;
	session.playedCards = [];

	return session;
};
