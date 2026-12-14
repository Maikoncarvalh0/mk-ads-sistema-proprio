import React from 'react';

/**
 * PageHeader — padrão premium para todas as páginas
 * Rolling text title + progressive blur + diagonal lines texture
 */
export const PageHeader = ({ title, subtitle, icon: Icon, actions, badge }) => (
  <div
    style={{
      position: 'relative',
      background: 'rgba(22,24,29,0.72)',
      backdropFilter: 'blur(22px) saturate(180%)',
      WebkitBackdropFilter: 'blur(22px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.09)',
      borderRadius: 18,
      padding: '1.75rem 2rem',
      marginBottom: 20,
      overflow: 'hidden',
    }}
  >
    {/* Diagonal lines texture */}
    <div style={{
      position: 'absolute', inset: 0,
      backgroundImage: 'repeating-linear-gradient(135deg, transparent 0px, transparent 10px, rgba(255,255,255,0.012) 10px, rgba(255,255,255,0.012) 11px)',
      pointerEvents: 'none',
    }} />

    {/* Top highlight */}
    <div style={{
      position: 'absolute', top: 0, left: '10%', right: '10%',
      height: 1,
      background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.14), transparent)',
      pointerEvents: 'none',
    }} />

    {/* Progressive blur — bottom edge */}
    <div style={{
      position: 'absolute', bottom: 0, left: 0, right: 0, height: 40,
      background: 'linear-gradient(to bottom, transparent, rgba(17,18,22,0.25))',
      backdropFilter: 'blur(0px)',
      pointerEvents: 'none',
    }} />

    <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        {Icon && (
          <div style={{
            width: 42, height: 42, borderRadius: 12,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: 'rgba(255,255,255,0.06)',
            border: '1px solid rgba(255,255,255,0.10)',
            color: 'rgba(255,255,255,0.65)',
            flexShrink: 0,
          }}>
            <Icon size={18} />
          </div>
        )}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: badge || subtitle ? 3 : 0 }}>
            <h1
              className="rolling-title"
              style={{
                fontFamily: 'Montserrat, system-ui, sans-serif',
                fontSize: 'clamp(1.375rem, 2.8vw, 1.875rem)',
                fontWeight: 800,
                letterSpacing: '-0.042em',
                color: 'rgba(255,255,255,0.97)',
                lineHeight: 1.05,
                margin: 0,
                animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both',
              }}
            >
              {title}
            </h1>
            {badge && (
              <span style={{
                fontSize: 10, padding: '3px 9px', borderRadius: 99, fontWeight: 700,
                background: 'rgba(255,255,255,0.07)',
                border: '1px solid rgba(255,255,255,0.10)',
                color: 'rgba(255,255,255,0.45)',
                letterSpacing: '0.04em', textTransform: 'uppercase',
                animation: 'blurReveal 0.55s 0.1s cubic-bezier(0.22,1,0.36,1) both',
              }}>
                {badge}
              </span>
            )}
          </div>
          {subtitle && (
            <p
              style={{
                fontSize: '0.8125rem', color: 'rgba(255,255,255,0.32)',
                margin: 0, letterSpacing: '-0.01em',
                animation: 'blurReveal 0.55s 0.08s cubic-bezier(0.22,1,0.36,1) both',
              }}
            >
              {subtitle}
            </p>
          )}
        </div>
      </div>

      {actions && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, animation: 'blurReveal 0.55s 0.12s both' }}>
          {actions}
        </div>
      )}
    </div>
  </div>
);

export default PageHeader;
