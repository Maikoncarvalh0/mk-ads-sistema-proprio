import React, { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/lib/supabase';
import { User } from '@/entities/User';
import UserAvatar from '@/components/mk/UserAvatar';

// Papéis: admin (gerencia a equipe) · user (equipe, acesso normal) · pending (sem acesso)
const ROLES = [
  { value: 'user', label: 'Equipe', hint: 'Acessa o sistema normalmente' },
  { value: 'admin', label: 'Administrador', hint: 'Também aprova e gerencia a equipe' },
  { value: 'pending', label: 'Sem acesso', hint: 'Não vê nenhum dado' },
];

export default function Equipe() {
  const [me, setMe] = useState(null);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState(null);
  const [error, setError] = useState(null);
  const qc = useQueryClient();

  const load = async () => {
    setLoading(true); setError(null);
    try {
      const [u, { data, error: e }] = await Promise.all([
        User.me(),
        supabase.from('profiles').select('id, full_name, email, role, avatar_url, created_date').order('created_date'),
      ]);
      if (e) throw e;
      setMe(u); setPeople(data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const setRole = async (person, role) => {
    if (person.role === role) return;
    setSavingId(person.id); setError(null);
    try {
      const { error: e } = await supabase.from('profiles').update({ role }).eq('id', person.id);
      if (e) throw e;
      setPeople((ps) => ps.map((p) => (p.id === person.id ? { ...p, role } : p)));
      qc.invalidateQueries({ queryKey: ['mk-team'] });
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingId(null);
    }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}><span className="mk-spinner" /></div>;

  if (me?.role !== 'admin') {
    return (
      <div style={{ padding: 40, textAlign: 'center', color: 'rgba(232,236,244,0.6)' }}>
        Só administradores podem gerenciar a equipe.
      </div>
    );
  }

  const pending = people.filter((p) => p.role === 'pending');
  const active = people.filter((p) => p.role !== 'pending');

  const Row = ({ p }) => (
    <div className="mk-team-row" style={{
      display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
      borderTop: '1px solid rgba(197,203,214,0.07)', flexWrap: 'wrap',
    }}>
      <UserAvatar user={p} size={40} />
      <div style={{ flex: '1 1 200px', minWidth: 0 }}>
        <p style={{ margin: 0, fontWeight: 600, color: '#fff', fontSize: 14.5 }}>
          {p.full_name || p.email}{p.id === me?.id && <span style={{ color: 'rgba(138,151,179,.9)', fontWeight: 500 }}> · você</span>}
        </p>
        <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'rgba(232,236,244,0.45)', overflow: 'hidden', textOverflow: 'ellipsis' }}>{p.email}</p>
      </div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {ROLES.map((r) => {
          const on = p.role === r.value;
          const self = p.id === me?.id;
          return (
            <button key={r.value} title={r.hint}
              disabled={savingId === p.id || (self && r.value !== 'admin')}
              onClick={() => setRole(p, r.value)}
              style={{
                padding: '7px 12px', borderRadius: 999, fontSize: 12.5, fontWeight: 600, cursor: 'pointer',
                fontFamily: 'Montserrat, sans-serif',
                border: on ? 'none' : '1px solid rgba(197,203,214,0.16)',
                background: on
                  ? (r.value === 'pending' ? 'rgba(248,113,113,0.18)' : 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 50%, #8F98AA 100%)')
                  : 'transparent',
                color: on ? (r.value === 'pending' ? '#FCA5A5' : '#0B0B0D') : 'rgba(232,236,244,0.6)',
                opacity: self && r.value !== 'admin' ? 0.35 : 1,
              }}>
              {r.label}
            </button>
          );
        })}
      </div>
    </div>
  );

  const card = { background: 'linear-gradient(180deg, rgba(29,31,36,0.70), rgba(18,19,23,0.70))', border: '1px solid rgba(197,203,214,0.09)', borderRadius: 14, overflow: 'hidden' };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
      <div>
        <p className="mk-eyebrow">Conta <b>· Equipe</b></p>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', fontWeight: 700, color: '#fff', margin: '6px 0 6px' }}>Equipe</h1>
        <p style={{ color: 'rgba(232,236,244,0.55)', fontSize: 14, margin: 0 }}>
          Quem se cadastra com e-mail @agenciamkads.com entra direto. Qualquer outro e-mail fica sem acesso até você aprovar aqui.
        </p>
      </div>

      {error && <p style={{ color: '#FCA5A5', fontSize: 13 }}>{error}</p>}

      {pending.length > 0 && (
        <div style={card}>
          <p className="mk-section-title" style={{ padding: '14px 16px', margin: 0 }}><em>{String(pending.length).padStart(2, '0')}</em>Aguardando aprovação</p>
          {pending.map((p) => <Row key={p.id} p={p} />)}
        </div>
      )}

      <div style={card}>
        <p className="mk-section-title" style={{ padding: '14px 16px', margin: 0 }}><em>{String(active.length).padStart(2, '0')}</em>Com acesso</p>
        {active.map((p) => <Row key={p.id} p={p} />)}
      </div>
    </div>
  );
}
