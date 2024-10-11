'use client';

import { cn } from '@/lib/utils';
import React from 'react';
type Props = React.ComponentPropsWithoutRef<'div'> & {
	disabled?: boolean;
};
const CardComponent = React.forwardRef<HTMLDivElement, React.HTMLProps<HTMLDivElement>>(
	({ className, children, onClick, disabled, ...props }: Props, ref) => {
		return (
			<div
				className={cn(
					'h-20 w-16 rounded-md bg-primary p-1 text-center text-xs font-medium text-white shadow-lg',
					className,
					disabled ? 'cursor-not-allowed opacity-50' : ''
				)}
				style={props.style}
				onClick={!disabled ? onClick : undefined}
				ref={ref}
				{...props}
			>
				{children}
			</div>
		);
	}
);
export default CardComponent;
CardComponent.displayName = 'CardComponent';
