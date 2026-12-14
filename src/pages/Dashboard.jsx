import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from "react";
import { Client } from "@/entities/Client";
import { Task } from "@/entities/Task";
import { SocialMediaPost } from "@/entities/SocialMediaPost";
import { format, isToday, isThisWeek } from "date-fns";
import { ptBR } from "date-fns/locale";
import TasksOverview from "../components/dashboard/TasksOverview";
import ClientsOverview from "../components/dashboard/ClientsOverview";
import SocialMediaOverview from "../components/dashboard/SocialMediaOverview";
import withAuth from "../components/auth/withAuth";
import { useUserPermissions } from "../components/auth/withPermissions";
import { Counter } from "../components/ui/Counter";
import MkStat, { MkStatGrid } from "@/components/mk/MkStat";
import { ParticleField } from "../components/ui/ParticleField";
import { MarqueeStrip } from "../components/ui/MarqueeStrip";

// ─── Custom geometric SVG icons ───────────────────────────────────────────────
const IconHex    = ({ size = 16 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l8.5 5v10L12 22l-8.5-5V7L12 2z"/></svg>;
const IconOct    = ({ size = 16 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86L7.86 2z"/></svg>;
const IconDia    = ({ size = 16 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M2.7 10.3a2.41 2.41 0 0 0 0 3.41l7.59 7.59a2.41 2.41 0 0 0 3.41 0l7.59-7.59a2.41 2.41 0 0 0 0-3.41L13.7 2.71a2.41 2.41 0 0 0-3.41 0z"/></svg>;
const IconTriple = ({ size = 16 }) => <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="2"/></svg>;

// ─── Card wrapper with glass + lift ───────────────────────────────────────────
const GlassCard = ({ children, onClick, style = {}, delay = 0 }) => (
  <div
    onClick={onClick}
    style={{
      background: 'rgba(22,24,29,0.72)',
      backdropFilter: 'blur(22px) saturate(180%)',
      WebkitBackdropFilter: 'blur(22px) saturate(180%)',
      border: '1px solid rgba(255,255,255,0.09)',
      borderRadius: 14,
      position: 'relative',
      overflow: 'hidden',
      transition: 'transform 0.28s cubic-bezier(0.22,1,0.36,1), box-shadow 0.28s ease, border-color 0.28s ease',
      cursor: onClick ? 'pointer' : 'default',
      animation: `blurReveal 0.65s cubic-bezier(0.22,1,0.36,1) ${delay}ms both`,
      ...style,
    }}
    onMouseEnter={e => {
      const el = e.currentTarget;
      el.style.transform = 'translateY(-3px) scale(1.006)';
      el.style.boxShadow = '0 0 0 1px rgba(255,255,255,0.14), 0 24px 64px rgba(0,0,0,0.65)';
      el.style.borderColor = 'rgba(255,255,255,0.15)';
    }}
    onMouseLeave={e => {
      const el = e.currentTarget;
      el.style.transform = '';
      el.style.boxShadow = '';
      el.style.borderColor = 'rgba(255,255,255,0.09)';
    }}
  >
    {/* Inner top highlight line */}
    <div style={{
      position: 'absolute', top: 0, left: '10%', right: '10%',
      height: 1, background: 'linear-gradient(90deg, transparent, rgba(197,203,214,0.30), transparent)',
      pointerEvents: 'none',
    }} />
    {children}
  </div>
);

// ─── Big metric display ────────────────────────────────────────────────────────
const BigStat = ({ value, label, icon: Icon, delay = 0 }) => (
  <GlassCard delay={delay} style={{ padding: '1.625rem 1.5rem' }}>
    <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: '1rem' }}>
      <div style={{
        width: 32, height: 32, borderRadius: 9,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.09)',
        color: 'rgba(255,255,255,0.55)',
      }}>
        <Icon size={15} />
      </div>
    </div>
    <p
      className="text-glow-hover number-reveal"
      style={{
        fontFamily: 'Montserrat, system-ui, sans-serif',
        fontSize: 'clamp(2.6rem, 5vw, 3.6rem)',
        fontWeight: 700,
        letterSpacing: '-0.04em',
        color: '#fff',
        lineHeight: 1,
        marginBottom: '0.5rem',
        fontVariantNumeric: 'tabular-nums',
        animationDelay: `${delay}ms`,
      }}
    >
      {typeof value === 'number' ? <Counter value={value} /> : value}
    </p>
    <p className="mk-stat-label">
      {label}
    </p>
  </GlassCard>
);

// ─── Saudação dinâmica por horário ────────────────────────────────────────────
function getGreeting() {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12)  return 'Bom dia';
  if (hour >= 12 && hour < 18) return 'Boa tarde';
  return 'Boa noite';
}

// ─── Dashboard ─────────────────────────────────────────────────────────────────
function Dashboard() {
  const [clients, setClients]     = useState([]);
  const [tasks, setTasks]         = useState([]);
  const [socialPosts, setSocialPosts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const { permissions, user } = useUserPermissions();

  // Pega o primeiro nome do usuário logado
  const firstName = user?.full_name
    ? user.full_name.trim().split(' ')[0]
    : user?.email?.split('@')[0] || 'você';

  useEffect(() => { loadData(); }, []);

  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

  useLiveRefresh(["clients", "tasks", "social_media_posts"], () => loadData(true));

  const loadData = async (silent = false) => {
    try {
      const [c, t, p] = await Promise.all([Client.list(), Task.list("-created_date"), SocialMediaPost.list()]);
      setClients(c); setTasks(t); setSocialPosts(p);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const m = (() => {
    const today     = tasks.filter(t => t.status === "completed" && t.completion_date && isToday(new Date(t.completion_date))).length;
    const week      = tasks.filter(t => t.status === "completed" && t.completion_date && isThisWeek(new Date(t.completion_date), { weekStartsOn: 1 })).length;
    const active    = clients.filter(c => c.status === "active").length;
    const revenue   = clients.reduce((s, c) => s + (c.monthly_budget || 0), 0);
    const completed = tasks.filter(t => t.status === "completed").length;
    const total     = tasks.length;
    const rate      = total > 0 ? Math.round((completed / total) * 100) : 0;
    const pending   = tasks.filter(t => t.status === "pending").length;
    const inProg    = tasks.filter(t => t.status === "in_progress").length;
    const dow       = new Date().getDay(); const days = dow === 0 ? 7 : dow;
    const productivity = (week / Math.max(days, 1)).toFixed(1);
    return { today, week, active, revenue, completed, total, rate, pending, inProg, productivity };
  })();

  const marqueeItems = [
    { label: 'Clientes ativos',    value: m.active },
    { label: 'Concluídas hoje',    value: m.today  },
    { label: 'Esta semana',        value: m.week   },
    { label: 'Taxa de conclusão',  value: `${m.rate}%` },
    { label: 'Em andamento',       value: m.inProg },
    { label: 'Pendentes',          value: m.pending },
    { label: 'Produtividade/dia',  value: m.productivity },
  ];

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ height: 240, borderRadius: 18 }} className="shimmer-loading" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[...Array(4)].map((_, i) => <div key={i} style={{ height: 150, borderRadius: 18 }} className="shimmer-loading" />)}
        </div>
      </div>
    );
  }


  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* ════════════════════════════════════════════════════════
          HERO — plat-form style: particles + massive heading
          ════════════════════════════════════════════════════════ */}
      <section className="mk-hero" style={{
        position: 'relative', overflow: 'hidden', borderRadius: 14,
        background: 'radial-gradient(120% 140% at 0% 0%, #17191E 0%, #0B0B0D 55%)',
        border: '1px solid rgba(197,203,214,0.10)',
        minHeight: 300,
      }}>
        {/* MK gigante ao fundo, como na capa */}
        <div className="mk-watermark mk-hero-mark" style={{ right: '-4%', top: '-18%', width: '58%', height: '150%', opacity: 0.05 }} />
        <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(90deg, rgba(11,11,13,0.0) 40%, rgba(11,11,13,0.55) 100%)', pointerEvents: 'none' }} />

        <div style={{ position: 'relative', zIndex: 1, padding: 'clamp(1.75rem, 3.5vw, 2.75rem)', display: 'flex', flexDirection: 'column', gap: 28, minHeight: 300, justifyContent: 'space-between' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 16 }}>
            <p className="mk-eyebrow mk-rise">Painel <b>· {format(new Date(), "EEEE, dd 'de' MMMM", { locale: ptBR })}</b></p>
            <p className="mk-rise mk-d2 hidden md:block" style={{ fontFamily: 'Montserrat, sans-serif', fontSize: 10, fontWeight: 600, letterSpacing: '0.24em', color: 'rgba(197,203,214,0.45)', textAlign: 'right' }}>
              MK ADS · 2027
            </p>
          </div>

          <div>
            <h1 style={{
              fontFamily: 'Montserrat, system-ui, sans-serif',
              fontSize: 'clamp(2.4rem, 5.4vw, 4.4rem)', fontWeight: 700,
              letterSpacing: '-0.035em', lineHeight: 1.02, color: '#fff', margin: 0,
            }}>
              <span className="mk-split">
                {`${getGreeting()}, ${firstName}`.split(' ').map((w, i) => (
                  <span key={i}><span style={{ animationDelay: `${120 + i * 90}ms` }}>{w}</span></span>
                ))}
              </span>
            </h1>
            <p className="mk-rise mk-d4" style={{ marginTop: 14, fontSize: '1rem', color: 'rgba(232,236,244,0.58)', maxWidth: 520, lineHeight: 1.55 }}>
              Tráfego, conteúdo e vídeo — tudo o que está rodando na <span className="mk-prata-text" style={{ fontWeight: 600 }}>MK Ads</span> hoje.
            </p>
          </div>

          {/* Faixa de campos, igual ao rodapé da capa */}
          <div className="mk-hero-fields" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 'clamp(12px, 3vw, 40px)' }}>
            {[
              { label: 'Clientes ativos', value: m.active },
              { label: 'Concluídas na semana', value: m.week },
              { label: 'Concluídas hoje', value: m.today },
            ].map((kpi, i) => (
              <div key={kpi.label} className={`mk-rise mk-d${i + 4}`} style={{ borderTop: '1px solid rgba(197,203,214,0.14)', paddingTop: 12 }}>
                <p style={{ fontFamily: 'Montserrat, sans-serif', fontSize: 9.5, fontWeight: 600, letterSpacing: '0.22em', textTransform: 'uppercase', color: 'rgba(138,151,179,0.85)', marginBottom: 6 }}>
                  {kpi.label}
                </p>
                <p style={{ fontFamily: 'Montserrat, sans-serif', fontSize: 'clamp(1.6rem, 3vw, 2.2rem)', fontWeight: 700, letterSpacing: '-0.03em', color: '#fff', lineHeight: 1, fontVariantNumeric: 'tabular-nums' }}>
                  <Counter value={kpi.value} />
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ════════════════════════════════════════════════════════
          MARQUEE — horizontal scrolling metrics strip
          ════════════════════════════════════════════════════════ */}
      <MarqueeStrip items={marqueeItems} speed={28} />

      {/* ════════════════════════════════════════════════════════
          BENTO GRID — main stats
          ════════════════════════════════════════════════════════ */}
      <MkStatGrid cols={4}>
        <MkStat index={1} total={4} value={m.today}  label="Concluídos hoje" delay={60} />
        <MkStat index={2} total={4} value={m.week}   label="Esta semana"     delay={110} />
        <MkStat index={3} total={4} value={m.active} label="Clientes ativos" delay={160} />
        {permissions?.canViewRevenue ? (
          <MkStat index={4} total={4} value={`R$\u00a0${(m.revenue / 1000).toFixed(1).replace('.', ',')}k`} label="Receita mensal" delay={210} />
        ) : (
          <MkStat index={4} total={4} value={`${m.rate}%`} label="Taxa de conclusão" delay={210} />
        )}
      </MkStatGrid>

      {/* ════════════════════════════════════════════════════════
          DATA PANELS — Tarefas + Clientes
          ════════════════════════════════════════════════════════ */}
      <div className="mk-panels-grid" style={{
        display: 'grid',
        gridTemplateColumns: '3fr 2fr',
        gap: 14,
        animation: 'blurReveal 0.7s ease 260ms both',
      }}>
        {/* Tasks — wrapped in GlassCard style override */}
        <div style={{
          background: 'rgba(22,24,29,0.72)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.09)',
          borderRadius: 18, overflow: 'hidden',
        }}>
          <TasksOverview tasks={tasks} />
        </div>

        {/* Clients */}
        <div style={{
          background: 'rgba(22,24,29,0.72)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.09)',
          borderRadius: 18, overflow: 'hidden',
        }}>
          <ClientsOverview clients={clients} />
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════
          BOTTOM ROW — Social + AI assistant
          ════════════════════════════════════════════════════════ */}
      <div style={{
        display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14,
        animation: 'blurReveal 0.7s ease 340ms both',
      }}>
        {/* Social media overview */}
        <div style={{
          background: 'rgba(22,24,29,0.72)',
          backdropFilter: 'blur(22px) saturate(180%)',
          WebkitBackdropFilter: 'blur(22px) saturate(180%)',
          border: '1px solid rgba(255,255,255,0.09)',
          borderRadius: 18, overflow: 'hidden',
        }}>
          <SocialMediaOverview posts={socialPosts} />
        </div>

      </div>
    </div>
  );
}

export default withAuth(Dashboard);