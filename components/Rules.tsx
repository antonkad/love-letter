'use client';

import { CardLabel } from '@/models/Card';

const Rules = () => {
	const cards = [
		{
			value: 0,
			number: 2,
			label: CardLabel.ESPIONNE,
			description:
				'Rien ne se passe. Par contre, si vous êtes en vie à la fin de la manche et que vous êtes le seul à avoir défaussé cette carte, vous marquerez un point.'
		},
		{
			value: 1,
			number: 6,
			label: CardLabel.GARDE,
			description:
				'Choisissez un joueur et essayez de deviner la carte qu’il a en main (excepté le Garde), si vous tombez juste, le joueur est éliminé de la manche.'
		},
		{
			value: 2,
			number: 2,
			label: CardLabel.PRETRE,
			description: 'Regardez la main d’un autre joueur.'
		},
		{
			value: 3,
			number: 2,
			label: CardLabel.BARON,
			description:
				'Vous et un autre joueur comparez secrètement vos mains. Le joueur qui a la carte avec la plus faible valeur est éliminé de la manche.'
		},
		{
			value: 4,
			number: 2,
			label: CardLabel.SERVANTE,
			description:
				'Jusqu’au prochain tour, vous êtes protégé des effets des cartes des autres joueurs.'
		},
		{
			value: 5,
			number: 2,
			label: CardLabel.PRINCE,
			description:
				'Choisissez un joueur (vous compris). Il doit défausser sa carte et en piocher une nouvelle. Attention ici, la carte qui doit être jetée du fait du Prince sera révélée à tout le monde, mais son effet ne s’appliquera pas. Notons aussi que si vous jouez le Prince sur le dernier tour, il n’y a plus de cartes à prendre dans la pioche, vous prendrez alors la carte qui a été mise de côté au départ.'
		},
		{
			value: 6,
			number: 2,
			label: CardLabel.CHANCELIER,
			description:
				'Vous piochez deux cartes (vous en avez alors 3 en main) puis vous en gardez une, et vous mettez les deux autres à la fin de la pioche dans l’ordre de votre choix. S’il n’y a qu’une seule carte dans la pioche quand vous jouez le chancelier, alors vous pouvez faire la manipulation, mais en prenant une seule carte et en remettant celle que vous voulez parmi les deux que vous avez dans la pioche.'
		},
		{
			value: 7,
			number: 1,
			label: CardLabel.ROI,
			description: 'Vous devez échanger votre carte avec la carte d’un autre joueur.'
		},
		{
			value: 8,
			number: 1,
			label: CardLabel.COMTESSE,
			description:
				'Si vous avez le Prince ou le Roi avec la Comtesse, vous êtes obligé(e) de jouer la Comtesse. Notez cependant que rien ne vous empêche de jouer votre Comtesse si vous avez une autre carte. C’est un des bluffs possibles, les autres joueurs ne savent pas si vous la jouez par choix ou par obligation.'
		},
		{
			value: 9,
			number: 1,
			label: CardLabel.PRINCESSE,
			description:
				'Si vous jouez ou défaussez la princesse, vous êtes éliminé(e). Notons que si vous devez jeter la princesse parce que quelqu’un joue le Prince contre vous, alors vous êtes éliminé(e).'
		}
	];
	return (
		<div className="flex flex-col gap-4 text-black">
			<h3 className="text-xl font-bold">Objectif du jeu</h3>
			<p>
				Le but du jeu est de terminer la manche en ayant en main la carte avec le rang le plus
				élevé. Le joueur gagne alors un point.
			</p>

			<h3 className="text-xl font-bold">Mise en place</h3>
			<p>
				Les cartes sont mélangées et une carte est distribuée à chaque joueur. Une carte est mise de
				côté face cachée également. Les cartes restantes sont mises en pile sur la table, toujours
				face cachée pour constituer la pioche.
			</p>

			<h3 className="text-xl font-bold">Déroulement d&apos;une manche</h3>
			<ol className="list-decimal pl-5">
				<li>
					<span className="font-bold">Piocher 1 carte :</span> Le premier joueur pioche une carte et
					l&apos;ajoute à sa main.
				</li>

				<li>
					<span className="font-bold">Défausser une carte :</span> Il choisit une de ses cartes, la
					défausse en la posant devant lui, face visible et en applique les effets (voir la liste
					des cartes).
				</li>
				<ul className="list-disc pl-5">
					<li>
						Les cartes jouées restent devant chacun des joueurs dans l&apos;ordre où elles ont été
						jouées.
					</li>
					<li>
						Une fois les effets de la cartes appliqués, c&apos;est au joueur suivant de jouer.
					</li>
					<li>
						Si un joueur est éliminé de la manche, il défausse sa main face visible, mais ne pioche
						pas de nouvelle carte.
					</li>
				</ul>
			</ol>

			<h3 className="text-xl font-bold">Fin de manche et fin de jeu</h3>
			<ul className="list-disc pl-5">
				<li>
					Soit tout le monde est mort sauf vous. Dans ce cas-là, vous marquez un point ou deux si
					vous avez posé une espionne.
				</li>
				<li>
					Soit il n&apos;y a plus de cartes dans la pioche. Dans ce cas-là, les joueurs en vie
					montrent leur carte et celui qui a la plus élevée gagne un point. En cas d&apos;égalité,
					les deux joueurs marquent un point. Si une seule espionne a été posée, et que le joueur
					l&apos;ayant joué est en vie, il gagne un point.
				</li>
			</ul>

			<h3 className="text-xl font-bold">Les cartes et leurs effets</h3>

			{cards.map((card) => (
				<div key={card.value} className="flex flex-col gap-2">
					<p className="font-bold">
						{card.value}. {card.label} (x{card.number}) :
					</p>
					<p>{card.description}</p>
				</div>
			))}
		</div>
	);
};
export default Rules;
