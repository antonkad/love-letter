'use client';

import { cn } from '@/lib/utils';
import React from 'react';
type Props = React.ComponentPropsWithoutRef<'div'>;

const CardComponent = React.forwardRef<HTMLDivElement, React.HTMLProps<HTMLDivElement>>(
	({ className, children, onClick, ...props }: Props, ref) => {
		return (
			<div
				className={cn(
					'h-20 w-16 rounded-md bg-primary p-1 text-center text-xs font-medium text-white shadow-lg',
					className
				)}
				style={props.style}
				onClick={onClick}
				ref={ref}
				{...props}
			>
				{children}
			</div>
		);
	}
);
export default CardComponent;
