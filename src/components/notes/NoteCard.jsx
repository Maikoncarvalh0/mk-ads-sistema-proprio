import React from 'react';
import { Edit, Trash2, FileText } from 'lucide-react';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

const NOTE_COLORS = {
  default: { border: 'rgba(255,255,255,0.30)', glow: 'rgba(255,255,255,0.06)', dot: '#ffffff' },
  blue:    { border: '#60a5fa',               glow: 'rgba(96,165,250,0.12)',  dot: '#60a5fa' },
  green:   { border: '#34d399',               glow: 'rgba(52,211,153,0.12)',  dot: '#34d399' },
  yellow:  { border: '#fbbf24',               glow: 'rgba(251,191,36,0.12)',  dot: '#fbbf24' },
  purple:  { border: '#a78bfa',               glow: 'rgba(167,139,250,0.12)', dot: '#a78bfa' },
  red:     { border: '#f87171',               glow: 'rgba(248,113,113,0.12)', dot: '#f87171' },
};

function stripHtml(html, len = 120) {
  if (!html) return '';
  const text = html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  return text.length > len ? text.slice(0, len) + '…' : text;
}

export default function NoteCard({ note, onEdit, onDelete, isActive }) {
  const color = NOTE_COLORS[note.color] || NOTE_COLORS.default;
  const snippet = stripHtml(note.content);

  return (
    <div
      className="group"
      onClick={onEdit}
      style={{
        background: isActive ? 'rgba(255,255,255,0.06)' : 'rgba(18,18,22,0.70)',
        backdropFilter: 'blur(16px)',
        WebkitBackdropFilter: 'blur(16px)',
        borderRadius: 12,
        border: `1px solid ${isActive ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.07)'}`,
        borderLeft: `3px solid ${color.border}`,
        padding: '14px 14px 12px',
        cursor: 'pointer',
        transition: 'all 0.18s ease',
        boxShadow: isActive ? `0 0 0 1px rgba(255,255,255,0.08), 0 4px 20px rgba(0,0,0,0.40)` : '0 2px 10px rgba(0,0,0,0.30)',
        position: 'relative',
      }}
      onMouseEnter={e => {
        if (!isActive) {
          e.currentTarget.style.background = 'rgba(255,255,255,0.04)';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.13)';
          e.currentTarget.style.borderLeftColor = color.border;
        }
      }}
      onMouseLeave={e => {
        if (!isActive) {
          e.currentTarget.style.background = 'rgba(18,18,22,0.70)';
          e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
          e.currentTarget.style.borderLeftColor = color.border;
        }
      }}
    >
      {/* Title */}
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 8, marginBottom: 5 }}>
        <h3 style={{
          fontFamily: 'Montserrat, system-ui, sans-serif',
          fontWeight: 700,
          fontSize: 13.5,
          color: 'rgba(255,255,255,0.92)',
          letterSpacing: '-0.015em',
          lineHeight: 1.3,
          flex: 1,
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}>
          {note.title || 'Sem título'}
        </h3>

        {/* Delete button - hover only */}
        <button
          onClick={e => { e.stopPropagation(); onDelete(); }}
          className="opacity-0 group-hover:opacity-100"
          style={{
            background: 'none', border: 'none', padding: 3, cursor: 'pointer',
            color: 'rgba(255,255,255,0.30)', display: 'flex', flexShrink: 0,
            transition: 'color 0.15s',
          }}
          onMouseEnter={e => e.currentTarget.style.color = '#f87171'}
          onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.30)'}
        >
          <Trash2 size={13} />
        </button>
      </div>

      {/* Snippet */}
      {snippet && (
        <p style={{
          fontSize: 12,
          color: 'rgba(255,255,255,0.35)',
          lineHeight: 1.5,
          marginBottom: 10,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {snippet}
        </p>
      )}

      {/* Footer */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <FileText size={10} style={{ color: 'rgba(255,255,255,0.20)' }} />
        <span style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.25)' }}>
          {note.updated_date
            ? format(new Date(note.updated_date), "dd MMM 'às' HH:mm", { locale: ptBR })
            : '—'}
        </span>
      </div>
    </div>
  );
}
