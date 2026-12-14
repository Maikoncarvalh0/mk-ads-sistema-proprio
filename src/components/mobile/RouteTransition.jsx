import React, { useRef, useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function RouteTransition({ children }) {
  const location = useLocation();
  const ref = useRef(null);
  const prevPath = useRef(location.pathname);

  useEffect(() => {
    if (prevPath.current !== location.pathname) {
      const el = ref.current;
      if (el) {
        // Use CSS transform for GPU-accelerated native-feel slide
        el.style.transition = 'none';
        el.style.transform = 'translateX(24px)';
        el.style.opacity = '0';

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            el.style.transition = 'transform 0.25s cubic-bezier(0.25, 0.46, 0.45, 0.94), opacity 0.2s ease-out';
            el.style.transform = 'translateX(0)';
            el.style.opacity = '1';
          });
        });
      }
      prevPath.current = location.pathname;
    }
  }, [location.pathname]);

  return (
    <div
      ref={ref}
      style={{
        willChange: 'transform, opacity',
        height: '100%',
        WebkitBackfaceVisibility: 'hidden',
        backfaceVisibility: 'hidden',
      }}
    >
      {children}
    </div>
  );
}