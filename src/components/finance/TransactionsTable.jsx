import React, { useState, useMemo, useEffect } from 'react';
import { MoreHorizontal, Edit, Trash2, ArrowDownLeft, ArrowUpRight, CheckCircle2, Clock, ChevronDown, ChevronRight } from 'lucide-react';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { parseLocalDate } from '@/utils';

const PAGE_SIZE = 6;

const brl = (value) => value.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function groupByMonth(transactions) {
  const groups = new Map();
  transactions.forEach(t => {
    const date = parseLocalDate(t.transaction_date) || new Date(0);
    const key = format(date, 'yyyy-MM');
    if (!groups.has(key)) groups.set(key, { key, date, items: [] });
    groups.get(key).items.push(t);
  });
  return Array.from(groups.values()).sort((a, b) => b.key.localeCompare(a.key));
}

function monthLabel(date) {
  const label = format(date, "MMMM 'de' yyyy", { locale: ptBR });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export default function TransactionsTable({ transactions, categoryMap, onEdit, onDelete, onStatusChange }) {
  const groups = useMemo(() => groupByMonth(transactions), [transactions]);
  const [open, setOpen] = useState({});
  const [shown, setShown] = useState({});

  useEffect(() => {
    if (!groups.length) return;
    setOpen(prev => (Object.keys(prev).length ? prev : { [groups[0].key]: true }));
  }, [groups]);

  if (transactions.length === 0) {
    return (
      <div style={{ padding: '3rem 2rem', textAlign: 'center', color: 'rgba(255,255,255,0.25)', fontSize: 13 }}>
        Nenhuma transação encontrada.
      </div>
    );
  }

  const toggle = (key) => setOpen(prev => ({ ...prev, [key]: !prev[key] }));

  const renderRow = (t, idx, total) => {
    const isIncome = t.type === 'income';
    const isPaid = t.status === 'paid';
    return (
      <tr
        key={t.id}
        style={{ borderBottom: idx < total - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none', transition: 'background 0.15s' }}
        onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.025)'}
        onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
      >
        <td style={{ padding: '12px 16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: 9,
              background: isIncome ? 'rgba(52,211,153,0.10)' : 'rgba(248,113,113,0.10)',
              border: `1px solid ${isIncome ? 'rgba(52,211,153,0.20)' : 'rgba(248,113,113,0.20)'}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
            }}>
              {isIncome ? <ArrowUpRight size={15} style={{ color: '#34d399' }} /> : <ArrowDownLeft size={15} style={{ color: '#f87171' }} />}
            </div>
            <span style={{ fontWeight: 600, fontSize: 13.5, color: 'rgba(255,255,255,0.88)', letterSpacing: '-0.01em' }}>
              {t.description}
            </span>
          </div>
        </td>

        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
          <span style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 700, fontSize: 14, letterSpacing: '-0.025em', color: isIncome ? '#34d399' : '#f87171' }}>
            {isIncome ? '+' : '-'} R$ {brl(t.amount)}
          </span>
        </td>

        <td style={{ padding: '12px 16px' }}>
          <span style={{ fontSize: 12, fontWeight: 500, padding: '3px 9px', borderRadius: 20, background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.09)', color: 'rgba(255,255,255,0.55)' }}>
            {categoryMap[t.category_id] || '—'}
          </span>
        </td>

        <td style={{ padding: '12px 16px', whiteSpace: 'nowrap' }}>
          <span style={{ fontSize: 12.5, color: 'rgba(255,255,255,0.38)' }}>
            {t.transaction_date ? format(parseLocalDate(t.transaction_date), 'dd MMM yyyy', { locale: ptBR }) : '—'}
          </span>
        </td>

        <td style={{ padding: '12px 16px' }}>
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11.5, fontWeight: 600,
            padding: '3px 10px', borderRadius: 20,
            background: isPaid ? 'rgba(52,211,153,0.10)' : 'rgba(251,191,36,0.10)',
            border: `1px solid ${isPaid ? 'rgba(52,211,153,0.25)' : 'rgba(251,191,36,0.25)'}`,
            color: isPaid ? '#34d399' : '#fbbf24',
          }}>
            {isPaid ? <CheckCircle2 size={11} /> : <Clock size={11} />}
            {isPaid ? 'Pago' : 'Pendente'}
          </span>
        </td>

        <td style={{ padding: '12px 16px', textAlign: 'right' }}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button style={{
                background: 'none', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 8,
                width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center',
                cursor: 'pointer', color: 'rgba(255,255,255,0.40)',
              }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.color = '#fff'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = 'rgba(255,255,255,0.40)'; }}
              >
                <MoreHorizontal size={15} />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 10 }}>
              <DropdownMenuItem onClick={() => onEdit(t)} style={{ color: 'rgba(255,255,255,0.75)', fontSize: 13, cursor: 'pointer' }}>
                <Edit size={13} style={{ marginRight: 8 }} /> Editar
              </DropdownMenuItem>
              {t.status === 'pending' && (
                <DropdownMenuItem onClick={() => onStatusChange(t, 'paid')} style={{ color: '#34d399', fontSize: 13, cursor: 'pointer' }}>
                  <CheckCircle2 size={13} style={{ marginRight: 8 }} /> Marcar como Pago
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onDelete(t)} style={{ color: '#f87171', fontSize: 13, cursor: 'pointer' }}>
                <Trash2 size={13} style={{ marginRight: 8 }} /> Excluir
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </td>
      </tr>
    );
  };

  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.06)' }}>
            {['Descrição', 'Valor', 'Categoria', 'Data', 'Status', ''].map(h => (
              <th key={h} style={{
                padding: '10px 16px', textAlign: 'left', fontSize: 11, fontWeight: 600,
                color: 'rgba(255,255,255,0.30)', letterSpacing: '0.06em', textTransform: 'uppercase',
                fontFamily: 'Inter, system-ui, sans-serif', whiteSpace: 'nowrap',
              }}>
                {h}
              </th>
            ))}
          </tr>
        </thead>

        {groups.map(group => {
          const income = group.items.filter(t => t.type === 'income').reduce((s, t) => s + t.amount, 0);
          const expense = group.items.filter(t => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
          const isOpen = !!open[group.key];
          const limit = shown[group.key] || PAGE_SIZE;
          const visible = group.items.slice(0, limit);
          const remaining = group.items.length - visible.length;

          return (
            <tbody key={group.key}>
              <tr>
                <td colSpan={6} style={{ padding: 0 }}>
                  <button
                    onClick={() => toggle(group.key)}
                    style={{
                      width: '100%', display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap',
                      padding: '12px 16px', background: 'rgba(255,255,255,0.03)',
                      border: 'none', borderTop: '1px solid rgba(255,255,255,0.06)',
                      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                    }}
                  >
                    <span style={{ color: 'rgba(255,255,255,0.45)', display: 'flex' }}>
                      {isOpen ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
                    </span>
                    <span style={{ fontFamily: 'Montserrat, system-ui, sans-serif', fontWeight: 700, fontSize: 13.5, color: 'rgba(255,255,255,0.85)', letterSpacing: '-0.02em' }}>
                      {monthLabel(group.date)}
                    </span>
                    <span style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.3)' }}>
                      {group.items.length} {group.items.length === 1 ? 'lançamento' : 'lançamentos'}
                    </span>
                    <span style={{ marginLeft: 'auto', display: 'flex', gap: 12, fontSize: 11.5, fontWeight: 600, whiteSpace: 'nowrap' }}>
                      {income > 0 && <span style={{ color: '#34d399' }}>+ R$ {brl(income)}</span>}
                      {expense > 0 && <span style={{ color: '#f87171' }}>- R$ {brl(expense)}</span>}
                    </span>
                  </button>
                </td>
              </tr>

              {isOpen && visible.map((t, idx) => renderRow(t, idx, visible.length))}

              {isOpen && remaining > 0 && (
                <tr>
                  <td colSpan={6} style={{ padding: '10px 16px', textAlign: 'center', borderBottom: '1px solid rgba(255,255,255,0.04)' }}>
                    <button
                      onClick={() => setShown(prev => ({ ...prev, [group.key]: prev[group.key] ? prev[group.key] + PAGE_SIZE : PAGE_SIZE * 2 }))}
                      style={{
                        background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.10)',
                        borderRadius: 9, padding: '7px 16px', cursor: 'pointer',
                        color: 'rgba(255,255,255,0.6)', fontSize: 12, fontWeight: 600, fontFamily: 'inherit',
                      }}
                    >
                      Ver mais {Math.min(remaining, PAGE_SIZE)} de {group.items.length}
                    </button>
                  </td>
                </tr>
              )}
            </tbody>
          );
        })}
      </table>
    </div>
  );
}