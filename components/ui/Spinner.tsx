
import React from 'react';
import { Icons } from '../icons';

interface SpinnerProps {
    size?: 'sm' | 'md' | 'lg';
    text?: string;
}

export const Spinner: React.FC<SpinnerProps> = ({ size = 'md', text }) => {
    const sizeClasses = {
        sm: 'h-6 w-6',
        md: 'h-10 w-10',
        lg: 'h-16 w-16',
    };

    return (
        <div className="flex flex-col items-center justify-center gap-4 text-primary-cyan">
            <Icons.Spinner className={`${sizeClasses[size]} animate-spin`} />
            {text && <p className="text-lg">{text}</p>}
        </div>
    );
};
