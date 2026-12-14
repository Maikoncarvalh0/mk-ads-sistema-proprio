import { useEffect, useRef } from 'react';

/**
 * ParticleField — canvas-based bokeh particles like plat-form.framer.ai
 * Lightweight: 60 particles, RAF-based, auto-resizes
 */
export const ParticleField = ({
  count = 65,
  speed = 0.28,
  minRadius = 0.5,
  maxRadius = 2.2,
  minOpacity = 0.04,
  maxOpacity = 0.22,
  style = {},
  className = '',
}) => {
  const canvasRef = useRef(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    const particles = [];
    let animId;

    const resize = () => {
      canvas.width  = canvas.offsetWidth;
      canvas.height = canvas.offsetHeight;
    };

    const spawn = () => {
      particles.length = 0;
      for (let i = 0; i < count; i++) {
        const r = minRadius + Math.random() * (maxRadius - minRadius);
        const glow = r > 1.4; // larger particles get a soft glow blur
        particles.push({
          x:       Math.random() * canvas.width,
          y:       Math.random() * canvas.height,
          vx:      (Math.random() - 0.5) * speed,
          vy:      (Math.random() - 0.5) * speed * 0.8,
          radius:  r,
          opacity: minOpacity + Math.random() * (maxOpacity - minOpacity),
          glow,
          // subtle opacity pulse
          pulseSpeed:  0.003 + Math.random() * 0.006,
          pulseOffset: Math.random() * Math.PI * 2,
        });
      }
    };

    resize();
    spawn();

    let t = 0;
    const animate = () => {
      t += 0.016;
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;

        // Wrap around edges
        if (p.x < -4) p.x = canvas.width + 4;
        if (p.x > canvas.width + 4) p.x = -4;
        if (p.y < -4) p.y = canvas.height + 4;
        if (p.y > canvas.height + 4) p.y = -4;

        // Pulsing opacity
        const pulsed = p.opacity * (0.75 + 0.25 * Math.sin(t * p.pulseSpeed * 60 + p.pulseOffset));

        ctx.save();
        if (p.glow) {
          ctx.shadowBlur   = p.radius * 6;
          ctx.shadowColor  = `rgba(255,255,255,${pulsed * 0.6})`;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255,255,255,${pulsed})`;
        ctx.fill();
        ctx.restore();
      }

      animId = requestAnimationFrame(animate);
    };

    animate();

    const ro = new ResizeObserver(() => { resize(); spawn(); });
    ro.observe(canvas);

    return () => {
      cancelAnimationFrame(animId);
      ro.disconnect();
    };
  }, [count, speed, minRadius, maxRadius, minOpacity, maxOpacity]);

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        position: 'absolute', inset: 0,
        width: '100%', height: '100%',
        pointerEvents: 'none',
        ...style,
      }}
    />
  );
};

export default ParticleField;
