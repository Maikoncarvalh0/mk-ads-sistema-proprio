import React, { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';

// Tela de login no padrão da capa da proposta MK Ads 2027
// Para onde voltar depois de entrar (ex.: tela de autorização do Claude). Só caminhos internos.
function nextPath() {
  const n = new URLSearchParams(window.location.search).get('next') || '/';
  return n.startsWith('/') && !n.startsWith('//') ? n : '/';
}

export default function Login() {
  const [mode, setMode] = useState('entrar'); // 'entrar' | 'criar' | 'esqueci' | 'nova'
  const [name, setName] = useState('');

  // Volta do e-mail de "esqueci a senha": o Supabase abre a página já com a sessão de recuperação
  useEffect(() => {
    const { data: sub } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setMode('nova');
    });
    if (window.location.hash.includes('type=recovery')) setMode('nova');
    return () => sub?.subscription?.unsubscribe();
  }, []);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true); setMsg(null);
    try {
      if (mode === 'entrar') {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        window.location.href = nextPath();
      } else if (mode === 'criar') {
        if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        const { data, error } = await supabase.auth.signUp({
          email, password,
          options: { data: { full_name: name }, emailRedirectTo: `${window.location.origin}/login${window.location.search}` },
        });
        if (error) throw error;
        if (data?.session) { window.location.href = nextPath(); return; }
        setMsg({ ok: true, text: 'Conta criada. Confirme pelo link que enviamos para o seu e-mail e depois entre.' });
        setMode('entrar');
      } else if (mode === 'nova') {
        if (password.length < 8) throw new Error('A senha precisa ter pelo menos 8 caracteres.');
        const { error } = await supabase.auth.updateUser({ password });
        if (error) throw error;
        window.location.href = nextPath();
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/login` });
        if (error) throw error;
        setMsg({ ok: true, text: 'Enviamos um link para o seu e-mail.' });
      }
    } catch (err) {
      const t = /Invalid login/i.test(err.message) ? 'E-mail ou senha incorretos.' : err.message;
      setMsg({ ok: false, text: t });
    } finally {
      setBusy(false);
    }
  };

  const input = {
    width: '100%', background: 'rgba(197,203,214,0.04)', border: '1px solid rgba(197,203,214,0.14)',
    borderRadius: 10, padding: '13px 14px', color: '#E8ECF4', fontSize: 15, outline: 'none', fontFamily: 'Inter, sans-serif',
  };

  const linkBtn = { background: 'none', border: 'none', color: 'rgba(197,203,214,0.6)', fontSize: 13, cursor: 'pointer', padding: '6px 0' };

  return (
    <div style={{ minHeight: '100%', height: '100%', overflowY: 'auto', background: 'radial-gradient(120% 120% at 0% 0%, #17191E 0%, #0B0B0D 55%)', position: 'relative' }}>
      <div className="mk-watermark" style={{ right: '-10%', bottom: '-10%', width: '70vmin', height: '70vmin', opacity: 0.04, position: 'fixed' }} />
      <div style={{ maxWidth: 420, margin: '0 auto', padding: 'calc(48px + env(safe-area-inset-top)) 24px 48px', position: 'relative', zIndex: 1, display: 'flex', flexDirection: 'column', minHeight: '100%', justifyContent: 'center' }}>
        <img src="/logo-mk-prata.svg" alt="MK Ads" className="mk-logo-in" style={{ width: 96, marginBottom: 40 }} />
        <p className="mk-eyebrow mk-rise">Sistema de gestão <b>· 2027</b></p>
        <h1 className="mk-rise mk-d1" style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 34, letterSpacing: '-0.03em', color: '#fff', margin: '10px 0 28px', lineHeight: 1.1 }}>
          {{ entrar: 'Entrar', criar: 'Primeiro acesso', esqueci: 'Recuperar senha', nova: 'Nova senha' }[mode]}
        </h1>

        <form onSubmit={submit} className="mk-rise mk-d2" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          {mode === 'criar' && (
            <>
              <label className="mk-stat__label" htmlFor="nome">Nome</label>
              <input id="nome" autoComplete="name" required value={name} onChange={(e) => setName(e.target.value)} style={input} />
            </>
          )}
          {mode !== 'nova' && (
            <>
              <label className="mk-stat__label" htmlFor="email" style={{ marginTop: mode === 'criar' ? 6 : 0 }}>E-mail</label>
              <input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} style={input} placeholder="voce@agenciamkads.com" />
            </>
          )}
          {mode !== 'esqueci' && (
            <>
              <label className="mk-stat__label" htmlFor="senha" style={{ marginTop: 6 }}>Senha</label>
              <input id="senha" type="password" autoComplete={mode === 'entrar' ? 'current-password' : 'new-password'} minLength={mode === 'entrar' ? undefined : 8} required value={password} onChange={(e) => setPassword(e.target.value)} style={input} />
            </>
          )}
          {msg && <p style={{ fontSize: 13, color: msg.ok ? '#6EE7B7' : '#FCA5A5', margin: '4px 0 0' }}>{msg.text}</p>}
          <button type="submit" disabled={busy} style={{
            marginTop: 10, padding: '14px', borderRadius: 10, border: 'none', cursor: busy ? 'wait' : 'pointer',
            background: 'linear-gradient(135deg, #F3F4F7 0%, #C5CBD6 45%, #8F98AA 70%, #E8ECF4 100%)',
            color: '#0B0B0D', fontFamily: 'Montserrat, sans-serif', fontWeight: 700, fontSize: 15, opacity: busy ? 0.7 : 1,
          }}>
            {busy ? 'Aguarde…' : { entrar: 'Entrar', criar: 'Criar minha conta', esqueci: 'Enviar link', nova: 'Salvar senha' }[mode]}
          </button>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 6 }}>
            {mode === 'entrar' ? (
              <>
                <button type="button" onClick={() => { setMode('criar'); setMsg(null); }} style={linkBtn}>Primeiro acesso</button>
                <button type="button" onClick={() => { setMode('esqueci'); setMsg(null); }} style={linkBtn}>Esqueci minha senha</button>
              </>
            ) : mode !== 'nova' && (
              <button type="button" onClick={() => { setMode('entrar'); setMsg(null); }} style={linkBtn}>Voltar para o login</button>
            )}
          </div>
        </form>

        <p style={{ marginTop: 48, fontSize: 11, color: 'rgba(197,203,214,0.35)', fontFamily: 'Inter, sans-serif' }}>
          maikon@agenciamkads.com · keven@agenciamkads.com
        </p>
      </div>
    </div>
  );
}
