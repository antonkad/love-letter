import { Card, CardLabel } from '@/models/Card';
import { Player } from '@/models/Player';
import { Room, RoundWinner } from '@/models/Room';

export const deck: Card[] = [
	...Array(2).fill({
		value: 0,
		label: CardLabel.ESPIONNE,
		description:
			'Gagnez un point si vous êtes le seul à avoir défaussé une Espionne en fin de manche.'
	}),
	...Array(6).fill({
		value: 1,
		label: CardLabel.GARDE,
		description: "Devinez la carte d'un autre joueur (sauf Garde)."
	}),
	...Array(2).fill({
		value: 2,
		label: CardLabel.PRETRE,
		description: "Regardez la carte d'un joueur."
	}),
	...Array(2).fill({
		value: 3,
		label: CardLabel.BARON,
		description: "Comparez votre carte avec celle d'un autre joueur, le plus faible est éliminé."
	}),
	...Array(2).fill({
		value: 4,
		label: CardLabel.SERVANTE,
		description: "Immunité contre les effets des autres cartes jusqu'à votre prochain tour."
	}),
	...Array(2).fill({
		value: 5,
		label: CardLabel.PRINCE,
		description: "Faites défausser la carte d'un joueur (y compris vous)."
	}),
	...Array(2).fill({
		value: 6,
		label: CardLabel.CHANCELIER,
		description: 'Piochez deux cartes, gardez-en une et replacez les autres sous la pioche.'
	}),
	{
		value: 7,
		label: CardLabel.ROI,
		description: "Échangez votre carte avec celle d'un autre joueur."
	},
	{
		value: 8,
		label: CardLabel.COMTESSE,
		description: 'Défausse obligatoire si vous avez avec un Prince ou un Roi.'
	},
	{
		value: 9,
		label: CardLabel.PRINCESSE,
		description: 'Perdez si vous la défaussez'
	}
];

export const guardGuessList: Pick<Card, 'label' | 'value'>[] = [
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
	// Retirer la protection du tour d'avant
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

	session.roundWinners = getWinners(session);
	session.lastActionPlay = { playedBy: player, card };

	return session;
};

export const playCardWithAttack = (
	session: Room,
	player: Player,
	card: Card,
	targetedPlayer: Player,
	guardAttack?: CardLabel
): {
	player: Player;
	targetedPlayer: Player | undefined;
	playedCards: Card[];
	lastCardAction: Card;
	guardAttack?: CardLabel;
	winners?: RoundWinner;
} => {
	removeCardFromHandAndAddToPlayedCards(session, player, card);

	switch (card.label) {
		case CardLabel.GARDE:
			if (targetedPlayer.cards[0].label === guardAttack) {
				targetedPlayer.isDead = true;
				session.playedCards.push(player.cards[0]);
			}
			break;

		case CardLabel.BARON:
			if (targetedPlayer.cards[0].value > player.cards[0].value) {
				player.isDead = true;
				session.playedCards.push(player.cards[0]);
			} else if (targetedPlayer.cards[0].value < player.cards[0].value) {
				targetedPlayer.isDead = true;
				session.playedCards.push(targetedPlayer.cards[0]);
			}
			break;
		case CardLabel.PRINCE:
			if (targetedPlayer.id === player.id) {
				// Je me défausse moi même
				session.playedCards.push(player.cards[0]);
				if (player.cards[0].label === CardLabel.PRINCESSE) {
					player.isDead = true;
				} else {
					player.cards =
						session.deck.length > 0
							? [session.deck.shift() as Card]
							: [session.mysteryCard as Card];
				}
			} else if (targetedPlayer.cards[0].label === CardLabel.PRINCESSE) {
				// Je fais défausser un joueur qui a la princesse
				targetedPlayer.isDead = true;
				session.playedCards.push(targetedPlayer.cards[0]);
			} else {
				// Je fais défausser un joueur
				session.playedCards.push(targetedPlayer.cards[0]);
				targetedPlayer.cards =
					session.deck.length > 0 ? [session.deck.shift() as Card] : [session.mysteryCard as Card];
			}
			break;
		case CardLabel.ROI:
			const temp = [...player.cards];
			player.cards = [...targetedPlayer.cards];
			targetedPlayer.cards = temp;
			break;
		default:
			break;
	}
	session.roundWinners = getWinners(session);
	session.lastActionPlay = { playedBy: player, card };

	return {
		player,
		targetedPlayer,
		playedCards: session.playedCards,
		lastCardAction: card,
		guardAttack: guardAttack,
		winners: session.roundWinners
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

export const replay = (session: Room): Room => {
	// Mélanger le jeu de cartes et retirer une carte mystère
	const shuffledDeck = shuffleDeck([...deck]);
	const mysteryCard = shuffledDeck.pop() as Card;

	// Distribuer les cartes aux joueurs et reset certain attributs
	session.players.forEach((player) => {
		player.cards = [shuffledDeck.shift() as Card];
		player.isDead = false;
		player.hasSpy = false;
		player.isProtected = false;
	});
	session.deck = shuffledDeck;
	session.mysteryCard = mysteryCard;
	session.playedCards = [];
	session.activities = [];
	if (session.roundWinners) {
		session.playerTurn = session.roundWinners.players[0];
	}
	session.roundWinners = undefined;

	return session;
};
export const getWinners = (session: Room): RoundWinner | undefined => {
	const alivePlayers = session.players.filter((p) => !p.isDead);
	if (alivePlayers.length === 1) {
		return handleSinglePlayerWin(alivePlayers[0]);
	} else if (session.deck.length === 0 && alivePlayers.every((p) => p.cards.length === 1)) {
		const playerWithHighestCard = alivePlayers.reduce((acc, p) =>
			acc.cards[0].value > p.cards[0].value ? acc : p
		);

		const playersWithSameCard = alivePlayers.filter(
			(p) => p.cards[0].value === playerWithHighestCard.cards[0].value
		);

		if (playersWithSameCard.length > 1) {
			return handleEqualPlayers(playersWithSameCard);
		} else {
			return handleHighestCardWin(playerWithHighestCard, session.players);
		}
	}
	return undefined;
};

const handleSinglePlayerWin = (winner: Player): RoundWinner => {
	const points = winner.hasSpy ? 2 : 1;
	winner.points += points;

	const res = `Le gagnant est ${winner.name} avec ${points} point${points > 1 ? 's' : ''} (${winner.cards[0].label})`;

	return { players: [winner], label: res };
};

const handleHighestCardWin = (playerWithHighestCard: Player, players: Player[]): RoundWinner => {
	let points = 1;

	const playersWithSpy = players.filter((p) => p.hasSpy);
	let winnerBySpy = '';

	const winners = [playerWithHighestCard];

	if (playerWithHighestCard.hasSpy && playersWithSpy.length === 1) {
		winnerBySpy = `${playerWithHighestCard.name} gagne 2 points avec l'espionne.`;
		points += 1;
	} else if (playersWithSpy.length === 1) {
		winnerBySpy = `${playersWithSpy[0].name} gagne 1 point avec l'espionne.`;
		playersWithSpy[0].points += 1;
		winners.push(playersWithSpy[0]);
	}
	playerWithHighestCard.points += points;

	const res = `Le gagnant est ${playerWithHighestCard.name} avec ${points} point${points > 1 ? 's' : ''} (${playerWithHighestCard.cards[0].label}). ${winnerBySpy}`;

	return { players: winners, label: res };
};

const handleEqualPlayers = (playersWithSameCard: Player[]): RoundWinner => {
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
	});

	const res = `Il y a égalité entre ${playersWithSameCard.map((p) => p.name).join(' et ')} avec 1 point chacun. ${winnerBySpy}`;

	return { players: playersWithSameCard, label: res };
};
