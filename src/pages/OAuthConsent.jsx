import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// Tela que aparece quando alguém conecta o Claude (ou outro app) ao MK Ads Sistema.
// O Supabase manda para cá com ?authorization_id=...; a pessoa precisa estar logada e aprovar.
export default function OAuthConsent() {
  const params = new URLSearchParams(window.location.search);
  const authorizationId = params.get('authorization_id');
  const [details, setDetails] = useState(null);
  const [email, setEmail] = useState('');
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      if (!authorizationId) { setError('Pedido de autorização inválido.'); return; }
      const { data: s } = await supabase.auth.getSession();
      if (!s?.session) {
        const back = `/oauth/consent?authorization_id=${encodeURIComponent(authorizationId)}`;
        window.location.href = `/login?next=${encodeURIComponent(back)}`;
        return;
      }
      setEmail(s.session.user.email);
      const { data, error: e } = await supabase.auth.oauth.getAuthorizationDetails(authorizationId);
      if (e) { setError(e.message); return; }
      if (data && !('authorization_id' in data) && data.redirect_url) { window.location.href = data.redirect_url; return; }
      setDetails(data);
    })();
  }, [authorizationId]);

  const decide = async (approve) => {
    setBusy(true); setError(null);
    const fn = approve ? supabase.auth.oauth.approveAuthorization : supabase.auth.oauth.denyAuthorization;
    const { data, error: e } = await fn.call(supabase.auth.oauth, authorizationId, { skipBrowserRedirect: true });
    if (e) { setError(e.message); setBusy(false); return; }
    window.location.href = data.redirect_url;
  };

  const clientName = details?.client?.name || details?.client?.client_name || 'Um aplicativo';
  const isClaude = /claude|anthropic/i.test(clientName + (details?.redirect_uri || ''));

  const btn = (primary) => ({
    width: '100%', padding: '14px', borderRadius: 10, cursor: busy ? 'wait' : 'pointer', fontWeight: 700, fontSize: 15,
    fontFamily: 'Montserrat, sans-serif', border: primary ? 'none' : '1px solid rgba(197,203,214,0.2)',
    background: primary ? 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 45%, #8F98AA 70%, #E8ECF4 100%)' : 'transparent',
    color: primary ? '#0B0B0D' : '#E8ECF4', opacity: busy ? 0.7 : 1,
  });

  return (
    <div style={{ minHeight: '100%', height: '100%', overflowY: 'auto', background: 'radial-gradient(120% 120% at 0% 0%, #17191E 0%, #0B0B0D 55%)' }}>
      <div style={{ maxWidth: 440, margin: '0 auto', padding: 'calc(48px + env(safe-area-inset-top)) 24px 48px', display: 'flex', flexDirection: 'column', minHeight: '100%', justifyContent: 'center' }}>
        <img src="/logo-mk-prata.svg" alt="MK Ads" style={{ width: 84, marginBottom: 36 }} />
        <p className="mk-eyebrow">Autorizar acesso <b>· MK Ads Sistema</b></p>

        {error ? (
          <p style={{ color: '#FCA5A5', fontSize: 15, marginTop: 16 }}>{error}</p>
        ) : !details ? (
          <div style={{ marginTop: 24 }}><span className="mk-spinner" /></div>
        ) : (
          <>
            <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 28, color: '#fff', letterSpacing: '-0.03em', margin: '10px 0 14px', lineHeight: 1.15 }}>
              {isClaude ? 'Conectar o seu Claude' : `Conectar ${clientName}`}
            </h1>
            <p style={{ color: 'rgba(232,236,244,0.65)', fontSize: 14.5, lineHeight: 1.6, margin: 0 }}>
              <b style={{ color: '#fff' }}>{clientName}</b> quer acessar o MK Ads Sistema com a sua conta
              {email && <> (<b style={{ color: '#fff' }}>{email}</b>)</>}.
            </p>
            <div style={{ margin: '22px 0 26px', padding: '16px 18px', borderRadius: 12, border: '1px solid rgba(197,203,214,0.12)', background: 'rgba(197,203,214,0.03)' }}>
              <p className="mk-stat__label" style={{ margin: '0 0 10px' }}>Ele vai poder</p>
              <ul style={{ margin: 0, paddingLeft: 18, listStyle: 'disc', color: 'rgba(232,236,244,0.8)', fontSize: 14, lineHeight: 1.8 }}>
                <li>Ver e criar compromissos na Agenda MK</li>
                <li>Ver, criar e atualizar tarefas</li>
                <li>Consultar clientes, posts e o resumo do financeiro</li>
                <li>Lançar entradas e saídas no financeiro</li>
              </ul>
              <p style={{ margin: '12px 0 0', fontSize: 12.5, color: 'rgba(232,236,244,0.45)' }}>
                Tudo fica registrado no seu nome. Você pode desconectar a qualquer momento em "Conectar Claude".
              </p>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <button style={btn(true)} disabled={busy} onClick={() => decide(true)}>{busy ? 'Aguarde…' : 'Autorizar'}</button>
              <button style={btn(false)} disabled={busy} onClick={() => decide(false)}>Recusar</button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
