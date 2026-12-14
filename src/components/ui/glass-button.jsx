import React from 'react';
import { cn } from '@/lib/utils';

export const GlassButton = ({ 
  children, 
  className, 
  isActive = false, 
  disabled = false, 
  onClick,
  ...props 
}) => {
  return (
    <button
      className={cn(
        // Base styles - similar ao Framer component
        "relative flex items-center justify-start gap-3 rounded-lg transition-all duration-200",
        "px-3 py-2.5 text-sm font-medium cursor-pointer overflow-hidden",
        
        // Glass effect background - gradiente similar ao Framer
        !disabled && !isActive && [
          "bg-gradient-to-b from-white/10 via-white/5 to-white/2",
          "backdrop-blur-sm border border-white/10",
          "shadow-[0_1px_0_0_rgba(255,255,255,0.1),inset_0_1px_0_0_rgba(255,255,255,0.1)]",
          "hover:bg-gradient-to-b hover:from-white/15 hover:via-white/8 hover:to-white/3",
          "hover:shadow-[0_2px_4px_0_rgba(0,0,0,0.1),0_1px_0_0_rgba(255,255,255,0.2),inset_0_1px_0_0_rgba(255,255,255,0.2)]",
          "active:shadow-[inset_0_2px_4px_0_rgba(0,0,0,0.2),inset_0_1px_0_0_rgba(0,0,0,0.1)]",
          "active:bg-gradient-to-b active:from-white/5 active:via-white/3 active:to-white/1"
        ],
        
        // Active state - com borda animada
        isActive && [
          "bg-gradient-to-b from-white/20 via-white/15 to-white/10",
          "backdrop-blur-sm",
          "shadow-[0_0_20px_rgba(0,229,255,0.3),0_4px_8px_rgba(0,0,0,0.2),inset_0_1px_0_0_rgba(255,255,255,0.3)]",
          "before:absolute before:inset-[-1px] before:rounded-lg before:p-[1px] before:bg-gradient-conic before:from-cyan-400/50 before:via-transparent before:to-cyan-400/50",
          "before:animate-spin before:[animation-duration:3s]",
        ],
        
        // Disabled state
        disabled && [
          "bg-gradient-to-b from-gray-600/50 to-gray-700/50",
          "cursor-not-allowed opacity-50",
          "shadow-[inset_0_2px_4px_rgba(0,0,0,0.3)]"
        ],
        
        // Text colors
        !disabled && "text-slate-300 hover:text-white",
        isActive && "text-white font-semibold",
        disabled && "text-slate-500",
        
        className
      )}
      onClick={!disabled ? onClick : undefined}
      disabled={disabled}
      {...props}
    >
      {/* Inner content container */}
      <div className={cn(
        "relative z-10 flex items-center gap-3 w-full",
        isActive && "drop-shadow-sm"
      )}>
        {children}
      </div>
      
      {/* Active state background effect */}
      {isActive && (
        <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 via-transparent to-purple-500/10 rounded-lg" />
      )}
    </button>
  );
};