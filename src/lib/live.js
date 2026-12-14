// Tempo real: o banco avisa o site quando algo muda (Supabase Realtime).
// Uma única conexão para o sistema todo; cada tela escuta só as tabelas que mostra
// e recarrega em silêncio (sem spinner), em ~0,3 s.
import { useEffect, useRef } from 'react';
import { supabase } from '@/lib/supabase';

const EVENT = 'mk:db-change';
let channel = null;

function emit(table) {
  window.dispatchEvent(new CustomEvent(EVENT, { detail: { table } }));
}

export function startLive() {
  if (channel) return () => {};
  channel = supabase
    .channel('mk-live')
    .on('postgres_changes', { event: '*', schema: 'public' }, (payload) => emit(payload.table))
    .subscribe((status) => {
      // Ao (re)conectar, atualiza tudo uma vez para não perder nada que mudou enquanto estava desconectado
      if (status === 'SUBSCRIBED') emit('*');
    });

  // Voltou para a aba depois de um tempo fora: confere se perdeu algo
  let hiddenAt = 0;
  const onVisibility = () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > 30000) emit('*');
  };
  document.addEventListener('visibilitychange', onVisibility);

  // Login renovado: a conexão de tempo real passa a usar o token novo
  const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => {
    if (session?.access_token) supabase.realtime.setAuth(session.access_token);
  });

  return () => {
    document.removeEventListener('visibilitychange', onVisibility);
    sub?.subscription?.unsubscribe();
    if (channel) { supabase.removeChannel(channel); channel = null; }
  };
}

/**
 * Recarrega a tela quando alguma das tabelas mudar.
 * @param {string[]} tables  tabelas do Postgres (ex.: ['tasks', 'clients'])
 * @param {() => any} reload função que busca os dados de novo SEM mostrar carregando
 */
export function useLiveRefresh(tables, reload) {
  const reloadRef = useRef(reload);
  reloadRef.current = reload;
  const key = tables.join(',');

  useEffect(() => {
    const watch = new Set(tables);
    let timer = null;
    const onChange = (e) => {
      const t = e.detail?.table;
      if (t !== '*' && !watch.has(t)) return;
      clearTimeout(timer);
      // agrupa várias mudanças seguidas numa única recarga
      timer = setTimeout(() => { try { reloadRef.current?.(); } catch {} }, 300);
    };
    window.addEventListener(EVENT, onChange);
    return () => { window.removeEventListener(EVENT, onChange); clearTimeout(timer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}
