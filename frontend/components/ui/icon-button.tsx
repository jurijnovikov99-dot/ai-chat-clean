'use client';

import React from 'react';
import { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface IconButtonProps {
  icon: LucideIcon;
  onClick?: () => void;
  className?: string;
  disabled?: boolean;
  title?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const IconButton = ({ 
  icon: Icon, 
  onClick, 
  className,
  disabled = false,
  title,
  size = 'md'
}: IconButtonProps) => {
  const sizeClasses = {
    sm: 'h-8 w-8',
    md: 'h-9 w-9', 
    lg: 'h-10 w-10'
  };

  const iconSizes = {
    sm: 'h-4 w-4',
    md: 'h-5 w-5',
    lg: 'h-6 w-6'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={cn(
        'inline-flex items-center justify-center rounded-full',
        'text-sub hover:text-text hover:bg-brand/10',
        'transition-all duration-200 hover:-translate-y-0.5',
        'disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:translate-y-0',
        sizeClasses[size],
        className
      )}
    >
      <Icon className={iconSizes[size]} strokeWidth={1.5} />
    </button>
  );
};

export default IconButton;
