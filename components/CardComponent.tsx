/* eslint-disable @next/next/no-img-element */
'use client';

import { cn } from '@/lib/utils';
import { CardLabel } from '@/models/Card';
import React from 'react';
type Props = React.ComponentPropsWithoutRef<'div'> & {
	card?: CardLabel;
	disabled?: boolean;
};

const CardComponent = React.forwardRef<HTMLDivElement, Props>(
	({ card, className, onClick, disabled, ...props }: Props, ref) => {
		const getIconCard = (card: CardLabel) => {
			switch (card) {
				case CardLabel.ESPIONNE:
					return '/images/ShyGuyIcon.webp';
				case CardLabel.GARDE:
					return '/images/HammerBroIcon.webp';
				case CardLabel.PRETRE:
					return '/images/BooIcon.webp';
				case CardLabel.BARON:
					return '/images/DKIcon.webp';
				case CardLabel.SERVANTE:
					return '/images/KoopaTroopaIcon.webp';
				case CardLabel.PRINCE:
					return '/images/MarioIcon.webp';
				case CardLabel.CHANCELIER:
					return '/images/ToadIcon.webp';
				case CardLabel.ROI:
					return '/images/BowserIcon.webp';
				case CardLabel.COMTESSE:
					return '/images/DaisyIcon.webp';
				case CardLabel.PRINCESSE:
					return '/images/PeachIcon.webp';

				default:
					return '';
			}
		};
		return (
			<div
				className={cn(
					'bg-cardLetter h-20 w-16 rounded-md bg-cover bg-no-repeat p-1 text-center text-xs font-medium text-white shadow-lg',
					className,
					disabled ? 'cursor-not-allowed opacity-50' : ''
				)}
				style={props.style}
				onClick={!disabled ? onClick : undefined}
				ref={ref}
				{...props}
			>
				{card && (
					<div className="flex flex-col items-center gap-1">
						{card}
						<img src={getIconCard(card)} alt={card} width="50" height="50" />;
					</div>
				)}
			</div>
		);
	}
);
export default CardComponent;
CardComponent.displayName = 'CardComponent';
