/* eslint-disable @next/next/no-img-element */
'use client';

import { cn } from '@/lib/utils';
import { Card, CardLabel } from '@/models/Card';
import React from 'react';
import { Tooltip } from 'react-tooltip';
type Props = React.ComponentPropsWithoutRef<'div'> & {
	card?: Card;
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
			<>
				<div
					className={cn(
						'h-20 w-16 rounded-md bg-cardLetter bg-cover bg-no-repeat p-1 text-center text-xs font-medium text-white shadow-lg',
						className,
						disabled ? 'cursor-not-allowed opacity-50' : ''
					)}
					style={props.style}
					onClick={!disabled ? onClick : undefined}
					ref={ref}
					data-tooltip-id="card-description-tooltip"
					data-tooltip-content={card?.description}
					data-tooltip-hidden={!card}
					{...props}
				>
					{card && (
						<div className="flex flex-col items-center gap-1">
							{card.label}
							<img
								src={getIconCard(card.label as CardLabel)}
								alt={card.label}
								width="50"
								height="50"
							/>
						</div>
					)}
				</div>
				<Tooltip id="card-description-tooltip" />
			</>
		);
	}
);
export default CardComponent;
CardComponent.displayName = 'CardComponent';
