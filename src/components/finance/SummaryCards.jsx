import React from 'react';
import MkStat, { MkStatGrid } from '@/components/mk/MkStat';

const fmt = (v) => `R$ ${v.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function SummaryCards({ metrics }) {
  const cards = [
    { label: 'Entradas no mês', value: fmt(metrics.income),   tone: 'positive' },
    { label: 'Saídas no mês',   value: fmt(metrics.expenses), tone: 'negative' },
    { label: 'Saldo atual',     value: fmt(metrics.balance),  tone: metrics.balance >= 0 ? 'default' : 'negative' },
  ];

  return (
    <MkStatGrid cols={3}>
      {cards.map((c, i) => (
        <MkStat key={c.label} index={i + 1} total={3} label={c.label} value={c.value} tone={c.tone} size="md" delay={i * 70} />
      ))}
    </MkStatGrid>
  );
}
