
import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
}

export const Card: React.FC<CardProps> = ({ children, className }) => {
  return (
    <div
      className={`bg-primary-purple/10 border border-primary-purple/30 rounded-lg p-6 hover:border-primary-cyan transition-colors duration-300 ${className}`}
    >
      {children}
    </div>
  );
};
