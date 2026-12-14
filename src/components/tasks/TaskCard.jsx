
import React from "react";
import { Badge } from "@/components/ui/badge";
import { Clock, Edit, Trash2 } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const priorityColors = {
  low:    { dot: "#60a5fa", dot2: "#93c5fd", dot3: "#bfdbfe", badge: "rgba(96,165,250,0.15)",  text: "rgba(147,197,253,0.90)", label: "Baixa",   glow: "rgba(96,165,250,0.18)"  },
  medium: { dot: "#ffbd44", dot2: "#fcd34d", dot3: "#fde68a", badge: "rgba(251,191,36,0.15)",  text: "rgba(253,224,71,0.90)",  label: "Média",   glow: "rgba(251,191,36,0.18)"  },
  high:   { dot: "#fb923c", dot2: "#fdba74", dot3: "#fed7aa", badge: "rgba(251,146,60,0.15)",  text: "rgba(253,186,116,0.90)", label: "Alta",    glow: "rgba(251,146,60,0.18)"  },
  urgent: { dot: "#ff605c", dot2: "#f87171", dot3: "#fca5a5", badge: "rgba(248,113,113,0.15)", text: "rgba(252,165,165,0.90)", label: "Urgente", glow: "rgba(248,113,113,0.18)" },
};

const categoryLabels = {
  social_media:     "Mídias Sociais",
  advertising:      "Tráfego Pago",
  design:           "Design",
  customer_service: "Atendimento",
  prospecting:      "Prospecção",
  video_editing:    "Edição de Vídeo",
  other:            "Outro",
};

// Evita problema de fuso: "2024-03-20" interpretado como UTC vira dia anterior no Brasil
const parseLocalDate = (dateStr) => {
  if (!dateStr) return null;
  if (dateStr instanceof Date) return dateStr;
  const parts = String(dateStr).split('T')[0].split('-');
  if (parts.length !== 3) return new Date(dateStr);
  return new Date(parseInt(parts[0]), parseInt(parts[1]) - 1, parseInt(parts[2]));
};

export default function TaskCard({ task, onEdit, onDelete }) {
  const p = priorityColors[task.priority] || priorityColors.medium;

  return (
    <div
      className="group"
      style={{
        background: 'rgba(18,18,22,0.72)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        borderRadius: 10,
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.07)',
        transition: 'border-color 0.2s, box-shadow 0.2s',
        boxShadow: `0 2px 14px rgba(0,0,0,0.45), 0 0 0 0 ${p.glow}`,
      }}
      onMouseEnter={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.13)';
        e.currentTarget.style.boxShadow = `0 4px 22px rgba(0,0,0,0.55), 0 0 18px ${p.glow}`;
      }}
      onMouseLeave={e => {
        e.currentTarget.style.borderColor = 'rgba(255,255,255,0.07)';
        e.currentTarget.style.boxShadow = `0 2px 14px rgba(0,0,0,0.45), 0 0 0 0 ${p.glow}`;
      }}
    >
      {/* ── macOS traffic-light bar ── */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '9px 12px 7px',
        borderBottom: '1px solid rgba(255,255,255,0.05)',
        background: 'rgba(255,255,255,0.025)',
      }}>
        {/* dots — cor da prioridade */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.dot,  display: 'inline-block', boxShadow: `0 0 6px ${p.dot}99`  }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.dot2, display: 'inline-block', boxShadow: `0 0 4px ${p.dot2}66` }} />
          <span style={{ width: 10, height: 10, borderRadius: '50%', background: p.dot3, display: 'inline-block', boxShadow: `0 0 3px ${p.dot3}44` }} />
        </div>

        {/* action icons — aparecem no hover */}
        <div style={{ display: 'flex', gap: 8, opacity: 0, transition: 'opacity 0.15s' }}
          className="group-hover:!opacity-100"
        >
          <button
            onClick={onEdit}
            style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: 'rgba(255,255,255,0.35)', display: 'flex' }}
            onMouseEnter={e => e.currentTarget.style.color = 'rgba(255,255,255,0.85)'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.35)'}
          >
            <Edit size={13} />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            style={{ background: 'none', border: 'none', padding: 2, cursor: 'pointer', color: 'rgba(255,255,255,0.35)', display: 'flex' }}
            onMouseEnter={e => e.currentTarget.style.color = '#ff605c'}
            onMouseLeave={e => e.currentTarget.style.color = 'rgba(255,255,255,0.35)'}
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* ── Card body ── */}
      <div style={{ padding: '12px 14px 14px' }}>
        {/* Title */}
        <h3 style={{
          fontFamily: 'Montserrat, system-ui, sans-serif',
          fontWeight: 700,
          fontSize: 13.5,
          color: 'rgba(255,255,255,0.92)',
          letterSpacing: '-0.015em',
          lineHeight: 1.35,
          marginBottom: 5,
        }}>
          {task.title}
        </h3>

        {/* Description */}
        <p style={{
          fontSize: 12,
          color: 'rgba(255,255,255,0.35)',
          lineHeight: 1.5,
          marginBottom: 12,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}>
          {task.description || "Sem descrição."}
        </p>

        {/* Badges */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginBottom: 12 }}>
          {/* Priority badge */}
          <span style={{
            fontSize: 10.5,
            fontWeight: 600,
            padding: '2px 8px',
            borderRadius: 20,
            background: p.badge,
            color: p.text,
            border: `1px solid ${p.dot}30`,
            letterSpacing: '0.01em',
          }}>
            {p.label}
          </span>

          {/* Category badge */}
          {task.category && categoryLabels[task.category] && (
            <span style={{
              fontSize: 10.5,
              fontWeight: 500,
              padding: '2px 8px',
              borderRadius: 20,
              background: 'rgba(255,255,255,0.06)',
              color: 'rgba(255,255,255,0.45)',
              border: '1px solid rgba(255,255,255,0.10)',
            }}>
              {categoryLabels[task.category]}
            </span>
          )}

          {/* Tags */}
          {task.tags && task.tags.map((tag, i) => (
            <span key={i} style={{
              fontSize: 10.5,
              fontWeight: 500,
              padding: '2px 8px',
              borderRadius: 20,
              background: 'rgba(255,255,255,0.04)',
              color: 'rgba(255,255,255,0.35)',
              border: '1px solid rgba(255,255,255,0.08)',
            }}>
              {tag}
            </span>
          ))}
        </div>

        {/* Divider */}
        <div style={{ height: 1, background: 'rgba(255,255,255,0.05)', marginBottom: 10 }} />

        {/* Footer — data + avatar */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, color: 'rgba(255,255,255,0.30)', fontSize: 11 }}>
            <Clock size={12} />
            <span>{task.due_date ? format(parseLocalDate(task.due_date), "dd MMM", { locale: ptBR }) : 'Sem prazo'}</span>
          </div>

          {task.assigned_to && (
            <div style={{
              width: 24, height: 24, borderRadius: '50%',
              background: 'rgba(255,255,255,0.10)',
              border: '1px solid rgba(255,255,255,0.16)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 10, fontWeight: 700, color: 'rgba(255,255,255,0.75)',
            }}>
              {task.assigned_to.charAt(0).toUpperCase()}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
