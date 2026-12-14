import React from 'react';

/**
 * GlassCard — glass morphism card usado em todo o sistema
 * Inspirado no Glassy Button do Framer marketplace
 */
export const GlassCard = ({
  children,
  onClick,
  style = {},
  delay = 0,
  padding = '1.5rem',
  hover = true,
  className = '',
}) => {
  const handleEnter = e => {
    if (!hover) return;
    const el = e.currentTarget;
    el.style.transform = 'translateY(-2px) scale(1.004)';
    el.style.boxShadow = '0 0 0 1px rgba(255,255,255,0.12), 0 20px 56px rgba(0,0,0,0.55)';
    el.style.borderColor = 'rgba(255,255,255,0.13)';
  };
  const handleLeave = e => {
    if (!hover) return;
    const el = e.currentTarget;
    el.style.transform = '';
    el.style.boxShadow = '';
    el.style.borderColor = 'rgba(255,255,255,0.09)';
  };

  return (
    <div
      className={className}
      onClick={onClick}
      onMouseEnter={handleEnter}
      onMouseLeave={handleLeave}
      style={{
        background: 'rgba(22,24,29,0.72)',
        backdropFilter: 'blur(22px) saturate(180%)',
        WebkitBackdropFilter: 'blur(22px) saturate(180%)',
        border: '1px solid rgba(255,255,255,0.09)',
        borderRadius: 18,
        padding,
        position: 'relative',
        overflow: 'hidden',
        transition: 'transform 0.25s cubic-bezier(0.22,1,0.36,1), box-shadow 0.25s ease, border-color 0.25s ease',
        cursor: onClick ? 'pointer' : 'default',
        animation: delay ? `blurReveal 0.6s cubic-bezier(0.22,1,0.36,1) ${delay}ms both` : undefined,
        ...style,
      }}
    >
      {/* Inner top highlight */}
      <div style={{
        position: 'absolute', top: 0, left: '8%', right: '8%', height: 1,
        background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.11), transparent)',
        pointerEvents: 'none',
      }} />
      {/* Diagonal texture */}
      <div style={{
        position: 'absolute', inset: 0,
        backgroundImage: 'repeating-linear-gradient(135deg, transparent 0, transparent 12px, rgba(255,255,255,0.010) 12px, rgba(255,255,255,0.010) 13px)',
        pointerEvents: 'none',
        zIndex: 0,
      }} />
      <div style={{ position: 'relative', zIndex: 1 }}>
        {children}
      </div>
    </div>
  );
};

export default GlassCard;
