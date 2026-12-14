import React from 'react';
import { Counter } from '@/components/ui/Counter';

/**
 * Métrica no estilo da proposta MK Ads 2027.
 * Sem ícone: rótulo em caixa alta, índice "01 / 04", número grande e uma linha que se desenha.
 *
 * props:
 *   index, total  — posição do card (ex.: 1 de 4)
 *   label         — texto do rótulo
 *   value         — número (anima com contador) ou texto pronto (ex.: "R$ 6.000,00")
 *   tone          — 'default' | 'positive' | 'negative'
 *   note          — linha pequena opcional embaixo
 *   delay         — atraso da animação em ms
 *   size          — 'lg' (padrão) | 'md'
 */
export default function MkStat({ index, total, label, value, tone = 'default', note, delay = 0, size = 'lg' }) {
  const idx = index != null ? String(index).padStart(2, '0') : null;
  const tot = total != null ? String(total).padStart(2, '0') : null;

  return (
    <div className={`mk-stat mk-stat--${tone} mk-stat--${size}`} style={{ animationDelay: `${delay}ms` }}>
      <div className="mk-stat__top">
        <span className="mk-stat__label">{label}</span>
        {idx && <span className="mk-stat__index">{idx}{tot && <em> / {tot}</em>}</span>}
      </div>

      <p className="mk-stat__value">
        {typeof value === 'number' ? <Counter value={value} /> : value}
      </p>

      <div className="mk-stat__rule"><span style={{ animationDelay: `${delay + 250}ms` }} /></div>
      {note && <p className="mk-stat__note">{note}</p>}
    </div>
  );
}

/** Grade responsiva para os cards de métrica (4 → 2 colunas no celular). */
export function MkStatGrid({ children, cols = 4 }) {
  return <div className={`mk-stat-grid mk-stat-grid--${cols}`}>{children}</div>;
}
