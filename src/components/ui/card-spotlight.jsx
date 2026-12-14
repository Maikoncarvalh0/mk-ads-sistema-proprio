import React, { useRef } from 'react';

export const CardSpotlight = ({ children, className }) => {
  const divRef = useRef(null);

  const onMouseMove = (e) => {
    if (!divRef.current) return;
    const { left, top } = divRef.current.getBoundingClientRect();
    divRef.current.style.setProperty("--mouse-x", `${e.clientX - left}px`);
    divRef.current.style.setProperty("--mouse-y", `${e.clientY - top}px`);
  };

  return (
    <div
      ref={divRef}
      onMouseMove={onMouseMove}
      className={`group relative p-5 rounded-2xl bg-black/90 border border-white/10 shadow-2xl shadow-black/50 overflow-hidden 
        before:absolute before:inset-0 before:pointer-events-none before:rounded-2xl before:bg-[radial-gradient(450px_circle_at_var(--mouse-x)_var(--mouse-y),_rgba(0,229,255,0.15),_transparent_80%)] before:opacity-0 before:transition-opacity before:duration-300 group-hover:before:opacity-100
        ${className || ''}`}
    >
      {children}
    </div>
  );
};