import React from 'react';

/**
 * GlassButton — estilo Glassy Button + Luma Button do Framer marketplace
 * variant: 'primary' | 'ghost' | 'glass' | 'danger'
 */
export const GlassButton = ({
  children,
  onClick,
  variant = 'glass',
  size = 'md',
  icon: Icon,
  iconRight,
  disabled = false,
  style = {},
  type = 'button',
}) => {
  const sizes = {
    sm: { padding: '6px 14px', fontSize: '0.75rem', gap: 6, iconSize: 13 },
    md: { padding: '8px 18px', fontSize: '0.8125rem', gap: 7, iconSize: 14 },
    lg: { padding: '10px 22px', fontSize: '0.9rem', gap: 8, iconSize: 16 },
  };
  const s = sizes[size];

  const variants = {
    primary: {
      background: 'rgba(255,255,255,0.92)',
      color: '#0B0B0D',
      border: '1px solid rgba(255,255,255,0.20)',
      boxShadow: '0 1px 3px rgba(0,0,0,0.40), inset 0 1px 0 rgba(255,255,255,0.30)',
    },
    ghost: {
      background: 'transparent',
      color: 'rgba(255,255,255,0.65)',
      border: '1px solid rgba(255,255,255,0.09)',
    },
    glass: {
      background: 'rgba(255,255,255,0.07)',
      color: 'rgba(255,255,255,0.80)',
      border: '1px solid rgba(255,255,255,0.10)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.10)',
    },
    danger: {
      background: 'rgba(252,165,165,0.09)',
      color: 'rgba(252,165,165,0.90)',
      border: '1px solid rgba(252,165,165,0.18)',
    },
  };

  const v = variants[variant];

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: s.gap,
        padding: s.padding,
        fontSize: s.fontSize,
        fontWeight: 600,
        letterSpacing: '-0.01em',
        borderRadius: 10,
        cursor: disabled ? 'not-allowed' : 'pointer',
        opacity: disabled ? 0.45 : 1,
        transition: 'all 0.18s cubic-bezier(0.22,1,0.36,1)',
        fontFamily: 'inherit',
        outline: 'none',
        userSelect: 'none',
        whiteSpace: 'nowrap',
        ...v,
        ...style,
      }}
      onMouseEnter={e => {
        if (disabled) return;
        const el = e.currentTarget;
        if (variant === 'primary') {
          el.style.background = '#fff';
          el.style.boxShadow = '0 4px 16px rgba(255,255,255,0.18), inset 0 1px 0 rgba(255,255,255,0.30)';
          el.style.transform = 'translateY(-1px)';
        } else if (variant === 'glass') {
          el.style.background = 'rgba(255,255,255,0.11)';
          el.style.borderColor = 'rgba(255,255,255,0.16)';
          el.style.transform = 'translateY(-1px)';
        } else if (variant === 'ghost') {
          el.style.background = 'rgba(255,255,255,0.05)';
          el.style.color = 'rgba(255,255,255,0.90)';
          el.style.borderColor = 'rgba(255,255,255,0.14)';
        } else if (variant === 'danger') {
          el.style.background = 'rgba(252,165,165,0.14)';
        }
      }}
      onMouseLeave={e => {
        if (disabled) return;
        const el = e.currentTarget;
        Object.assign(el.style, v);
        el.style.transform = '';
      }}
    >
      {Icon && <Icon size={s.iconSize} />}
      {children}
      {iconRight && <iconRight.type size={s.iconSize} {...iconRight.props} style={{ opacity: 0.6 }} />}
    </button>
  );
};

export default GlassButton;
