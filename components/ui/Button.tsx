
import React from 'react';
import { Icons } from '../icons';

// Fix: Added 'size' to ButtonProps to support different button dimensions.
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: 'sm' | 'md' | 'lg' | 'icon';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  className,
  variant = 'primary',
  // Fix: Added size prop with a default.
  size = 'md',
  isLoading = false,
  ...props
}) => {
  // Fix: Removed hardcoded padding from baseClasses to allow for dynamic sizing.
  const baseClasses = 'rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed';

  const variantClasses = {
    primary: 'bg-primary-purple hover:bg-primary-purple/80 text-white',
    secondary: 'bg-transparent border border-primary-purple text-primary-purple hover:bg-primary-purple hover:text-white',
    ghost: 'bg-transparent text-gray-300 hover:bg-white/10 hover:text-white',
  };

  // Fix: Defined a map of classes for each button size.
  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2',
    lg: 'px-6 py-3 text-lg',
    icon: 'h-9 w-9',
  };

  return (
    <button
      // Fix: Applied the dynamic size class.
      className={`${baseClasses} ${sizeClasses[size]} ${variantClasses[variant]} ${className}`}
      disabled={isLoading || props.disabled}
      {...props}
    >
      {isLoading && <Icons.Spinner className="h-5 w-5 animate-spin" />}
      {children}
    </button>
  );
};
