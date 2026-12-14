import { useEffect, useState, useRef } from 'react';

/**
 * Counter — smooth count-up animation from 0 to `value`
 * Uses easing so it feels premium (fast start, slow finish)
 */
export const Counter = ({ value, prefix = '', suffix = '', duration = 1600 }) => {
  const [display, setDisplay] = useState(0);
  const frameRef = useRef(null);

  useEffect(() => {
    const end = typeof value === 'number' ? value : parseFloat(value) || 0;
    if (end === 0) { setDisplay(0); return; }

    let startTime = null;

    const easeOutExpo = (t) => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const step = (timestamp) => {
      if (!startTime) startTime = timestamp;
      const elapsed = timestamp - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = easeOutExpo(progress);
      setDisplay(Math.round(eased * end));
      if (progress < 1) frameRef.current = requestAnimationFrame(step);
    };

    frameRef.current = requestAnimationFrame(step);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [value, duration]);

  return <span>{prefix}{display.toLocaleString('pt-BR')}{suffix}</span>;
};

export default Counter;
