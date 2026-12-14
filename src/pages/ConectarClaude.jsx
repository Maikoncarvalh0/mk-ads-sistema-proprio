import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

const MCP_URL = 'https://www.mksistema.com/mcp';

const PASSOS = [
  { t: 'Abra os conectores do Claude', d: 'No Claude (site, app do computador ou celular), entre em Configurações → Conectores e escolha adicionar um conector personalizado.' },
  { t: 'Cole o endereço do sistema', d: 'Nome: MK Ads Sistema. URL: o endereço logo acima. Não precisa preencher mais nada.' },
  { t: 'Entre com o seu login', d: 'O Claude abre a tela do MK Ads Sistema. Entre com o seu e-mail e senha daqui e clique em Autorizar.' },
  { t: 'Pronto', d: 'Peça ao Claude coisas como "marca gravação na Nacar sexta às 9h" ou "quais tarefas do Keven vencem essa semana?". Tudo aparece aqui no sistema, no seu nome.' },
];

export default function ConectarClaude() {
  const [copied, setCopied] = useState(false);
  const [grants, setGrants] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const loadGrants = async () => {
    try {
      const { data, error } = await supabase.auth.oauth.listGrants();
      setGrants(error ? [] : Array.isArray(data) ? data : (data?.grants || []));
    } catch { setGrants([]); }
  };
  useEffect(() => { loadGrants(); }, []);

  const copy = async () => {
    try { await navigator.clipboard.writeText(MCP_URL); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch {}
  };

  const revoke = async (g) => {
    const clientId = g.client?.id || g.client_id;
    setBusyId(clientId);
    try { await supabase.auth.oauth.revokeGrant({ clientId }); } catch {}
    await loadGrants();
    setBusyId(null);
  };

  const card = { background: 'linear-gradient(180deg, rgba(29,31,36,0.70), rgba(18,19,23,0.70))', border: '1px solid rgba(197,203,214,0.09)', borderRadius: 14 };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18, maxWidth: 860 }}>
      <div>
        <p className="mk-eyebrow">Conta <b>· Integrações</b></p>
        <h1 style={{ fontSize: 'clamp(1.6rem, 3vw, 2.1rem)', fontWeight: 700, color: '#fff', margin: '6px 0 6px' }}>Conectar Claude</h1>
        <p style={{ color: 'rgba(232,236,244,0.55)', fontSize: 14, margin: 0, lineHeight: 1.6 }}>
          Cada pessoa conecta o próprio Claude com o próprio login. O que o seu Claude fizer aqui sai no seu nome e não interfere na conexão de ninguém.
        </p>
      </div>

      <div style={{ ...card, padding: 18 }}>
        <p className="mk-stat__label" style={{ margin: '0 0 10px' }}>Endereço do conector</p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
          <code style={{ flex: '1 1 260px', padding: '12px 14px', borderRadius: 10, background: '#0B0B0D', border: '1px solid rgba(197,203,214,0.14)', color: '#E8ECF4', fontSize: 15, fontFamily: 'ui-monospace, Menlo, monospace' }}>{MCP_URL}</code>
          <button onClick={copy} style={{ padding: '12px 18px', borderRadius: 10, border: 'none', cursor: 'pointer', fontWeight: 700, fontFamily: 'Montserrat, sans-serif', background: 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 45%, #8F98AA 70%, #E8ECF4 100%)', color: '#0B0B0D' }}>
            {copied ? 'Copiado' : 'Copiar'}
          </button>
        </div>
      </div>

      <div style={card}>
        {PASSOS.map((p, i) => (
          <div key={p.t} style={{ display: 'flex', gap: 16, padding: '16px 18px', borderTop: i ? '1px solid rgba(197,203,214,0.07)' : 'none' }}>
            <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 22, color: 'rgba(197,203,214,0.5)', minWidth: 34, fontVariantNumeric: 'tabular-nums' }}>{String(i + 1).padStart(2, '0')}</span>
            <div>
              <p style={{ margin: 0, fontWeight: 700, color: '#fff', fontFamily: 'Montserrat, sans-serif', fontSize: 15 }}>{p.t}</p>
              <p style={{ margin: '4px 0 0', color: 'rgba(232,236,244,0.6)', fontSize: 14, lineHeight: 1.6 }}>{p.d}</p>
            </div>
          </div>
        ))}
      </div>

      <div style={card}>
        <p className="mk-section-title" style={{ padding: '14px 18px', margin: 0 }}><em>{String(grants?.length || 0).padStart(2, '0')}</em>Conexões ativas na sua conta</p>
        {grants === null ? null : grants.length === 0 ? (
          <p style={{ padding: '0 18px 16px', margin: 0, color: 'rgba(232,236,244,0.45)', fontSize: 13.5 }}>Nenhum app conectado ainda.</p>
        ) : grants.map((g) => {
          const id = g.client?.id || g.client_id;
          return (
            <div key={id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 18px', borderTop: '1px solid rgba(197,203,214,0.07)', flexWrap: 'wrap' }}>
              <div style={{ flex: 1, minWidth: 180 }}>
                <p style={{ margin: 0, color: '#fff', fontWeight: 600 }}>{g.client?.name || g.client?.client_name || 'App conectado'}</p>
                {g.granted_at && <p style={{ margin: '2px 0 0', fontSize: 12.5, color: 'rgba(232,236,244,0.45)' }}>Desde {new Date(g.granted_at).toLocaleDateString('pt-BR')}</p>}
              </div>
              <button disabled={busyId === id} onClick={() => revoke(g)} style={{ padding: '8px 14px', borderRadius: 999, border: '1px solid rgba(248,113,113,0.35)', background: 'transparent', color: '#FCA5A5', fontWeight: 600, cursor: 'pointer', fontSize: 13 }}>
                {busyId === id ? 'Desconectando…' : 'Desconectar'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
