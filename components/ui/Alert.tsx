
import React from 'react';
import { Icons } from '../icons';

interface AlertProps {
  message: string;
  variant: 'success' | 'warning' | 'error';
  onClose?: () => void;
}

export const Alert: React.FC<AlertProps> = ({ message, variant, onClose }) => {
  const baseClasses = 'p-4 rounded-lg flex items-center gap-3 text-white';
  const variantClasses = {
    success: 'bg-green-500/20 border border-green-500 text-green-300',
    warning: 'bg-yellow-500/20 border border-yellow-500 text-yellow-300',
    error: 'bg-red-500/20 border border-red-500 text-red-300',
  };

  const Icon = {
    success: Icons.Success,
    warning: Icons.Warning,
    error: Icons.Warning,
  }[variant];

  return (
    <div className={`${baseClasses} ${variantClasses[variant]}`}>
      <Icon className="h-5 w-5" />
      <span className="flex-grow">{message}</span>
      {onClose && (
        <button onClick={onClose} className="text-white/70 hover:text-white">
          <Icons.Close className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
