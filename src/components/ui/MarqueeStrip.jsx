import React from 'react';

/**
 * MarqueeStrip — horizontal infinite scroll strip like Framer marketplace
 * Pass `items` array of { label, value } objects
 */
export const MarqueeStrip = ({ items = [], speed = 35 }) => {
  // Duplicate for seamless loop
  const doubled = [...items, ...items, ...items];
  const duration = `${speed}s`;

  return (
    <div
      style={{
        overflow: 'hidden',
        position: 'relative',
        padding: '10px 0',
        borderTop: '1px solid rgba(255,255,255,0.05)',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(255,255,255,0.02)',
        // fade edges
        WebkitMaskImage: 'linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)',
        maskImage: 'linear-gradient(90deg, transparent 0%, black 8%, black 92%, transparent 100%)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          width: 'max-content',
          animation: `marqueeScroll ${duration} linear infinite`,
          gap: 0,
        }}
      >
        {doubled.map((item, i) => (
          <React.Fragment key={i}>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '0 28px',
                flexShrink: 0,
              }}
            >
              <span
                style={{
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  color: 'rgba(255,255,255,0.85)',
                  letterSpacing: '-0.01em',
                  fontVariantNumeric: 'tabular-nums',
                }}
              >
                {item.value}
              </span>
              <span
                style={{
                  fontSize: '0.6875rem',
                  color: 'rgba(255,255,255,0.28)',
                  letterSpacing: '0.02em',
                  fontWeight: 500,
                }}
              >
                {item.label}
              </span>
            </div>
            {/* dot divider */}
            <div
              style={{
                width: 3,
                height: 3,
                borderRadius: '50%',
                background: 'rgba(255,255,255,0.12)',
                flexShrink: 0,
              }}
            />
          </React.Fragment>
        ))}
      </div>
    </div>
  );
};

export default MarqueeStrip;
