'use client';

import { cn } from '@/lib/utils';

interface NeonTitleProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function NeonTitle({ className, size = 'lg' }: NeonTitleProps) {
  const sizeClasses = {
    sm: 'text-4xl md:text-5xl',
    md: 'text-5xl md:text-6xl',
    lg: 'text-6xl md:text-7xl',
    xl: 'text-7xl md:text-8xl'
  };

  return (
    <div className={cn('flex justify-center items-center py-8', className)}>
      <h1
        className={cn(
          'font-black tracking-wider select-none relative',
          sizeClasses[size]
        )}
        style={{
          textShadow: 'none',
          fontFamily: '"SF Pro Display", "Helvetica Neue", system-ui, sans-serif',
        }}
      >
        {/* AI - Electric blue with clean neon outline */}
        <span
          className="inline-block relative"
          style={{
            color: 'transparent',
            WebkitTextStroke: '2px #00d4ff',
            filter: `
              drop-shadow(0 0 3px #00d4ff)
              drop-shadow(0 0 6px #00d4ff)
              drop-shadow(0 0 9px #00d4ff)
            `,
          }}
        >
          AI
        </span>

        {/* Dash - Clean white outline */}
        <span
          className="inline-block mx-2 relative"
          style={{
            color: 'transparent',
            WebkitTextStroke: '2px #ffffff',
            filter: `
              drop-shadow(0 0 3px #ffffff)
              drop-shadow(0 0 6px #ffffff)
            `,
          }}
        >
          -
        </span>

        {/* CHAT - Electric magenta with clean neon outline */}
        <span
          className="inline-block relative"
          style={{
            color: 'transparent',
            WebkitTextStroke: '2px #ff0080',
            filter: `
              drop-shadow(0 0 3px #ff0080)
              drop-shadow(0 0 6px #ff0080)
              drop-shadow(0 0 9px #ff0080)
            `,
          }}
        >
          CHAT
        </span>
      </h1>
    </div>
  );
}
