import React, { useState, useEffect } from 'react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import MkStat, { MkStatGrid } from '@/components/mk/MkStat';
import { BarChart3, Calendar, CheckCircle, Clock, User as UserIcon, TrendingUp } from 'lucide-react';
import { format, startOfWeek, endOfWeek, isWithinInterval, subWeeks } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import withAuth from '../components/auth/withAuth';
import { Task } from '@/entities/Task';
import { User } from '@/entities/User';
import { Client } from '@/entities/Client';

// ── Priority config — monochromatic ──────────────────────────────────────────
const priorityConfig = {
  low:    { label: 'Baixa',   style: { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.50)', border: '1px solid rgba(255,255,255,0.10)' } },
  medium: { label: 'Média',   style: { background: 'rgba(253,224,71,0.08)', color: 'rgba(253,224,71,0.80)',  border: '1px solid rgba(253,224,71,0.18)'  } },
  high:   { label: 'Alta',    style: { background: 'rgba(255,200,100,0.08)', color: 'rgba(255,200,100,0.80)',border: '1px solid rgba(255,200,100,0.18)' } },
  urgent: { label: 'Urgente', style: { background: 'rgba(252,165,165,0.08)', color: 'rgba(252,165,165,0.80)',border: '1px solid rgba(252,165,165,0.18)' } },
};

// ── Glass card ────────────────────────────────────────────────────────────────
const GlassCard = ({ children, style = {} }) => (
  <div style={{
    background: 'rgba(22,24,29,0.72)',
    backdropFilter: 'blur(22px) saturate(180%)',
    WebkitBackdropFilter: 'blur(22px) saturate(180%)',
    border: '1px solid rgba(255,255,255,0.09)',
    borderRadius: 18, position: 'relative', overflow: 'hidden',
    ...style,
  }}>
    <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)', pointerEvents: 'none' }} />
    {children}
  </div>
);

const mkSelectStyle = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10, color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' };
const mkSelectContent = { background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12 };

function ReportsPage() {
  const [tasks, setTasks]         = useState([]);
  const [users, setUsers]         = useState([]);
  const [clients, setClients]     = useState([]);
  const [selectedWeek, setSelectedWeek] = useState('current');
  const [selectedUser, setSelectedUser] = useState('all');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [tasksData, usersData, clientsData] = await Promise.allSettled([
        Task.list('-created_date'),
        User.list(),
        Client.list('-created_date'),
      ]);
      setTasks(tasksData.status === 'fulfilled' ? tasksData.value : []);
      setUsers(usersData.status === 'fulfilled' ? usersData.value : []);
      setClients(clientsData.status === 'fulfilled' ? clientsData.value : []);
    } catch (e) { console.error(e); }
    finally { setIsLoading(false); }
  };

  const getWeekRange = (weekType) => {
    const now = new Date();
    if (weekType === 'current') return { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
    const lastWeek = subWeeks(now, 1);
    return { start: startOfWeek(lastWeek, { weekStartsOn: 1 }), end: endOfWeek(lastWeek, { weekStartsOn: 1 }) };
  };

  const getFilteredTasks = () => {
    const weekRange = getWeekRange(selectedWeek);
    return tasks.filter(task => {
      const isCompleted = task.status === 'completed' && task.completion_date;
      const isInWeek = isCompleted && isWithinInterval(new Date(task.completion_date), weekRange);
      const matchesUser = selectedUser === 'all' || task.assigned_to === selectedUser;
      return isInWeek && matchesUser;
    });
  };

  const getUserStats = () => {
    const filteredTasks = getFilteredTasks();
    const userStats = {};
    users.forEach(user => {
      const userTasks = filteredTasks.filter(t => t.assigned_to === user.email);
      userStats[user.email] = { name: user.full_name, email: user.email, totalTasks: userTasks.length, tasks: userTasks };
    });
    return Object.values(userStats).sort((a, b) => b.totalTasks - a.totalTasks);
  };

  const getClientName = (clientId) => {
    const c = clients.find(c => c.id === clientId);
    return c ? (c.company || c.name) : 'Cliente não identificado';
  };

  const weekRange = getWeekRange(selectedWeek);
  const userStats = getUserStats();
  const totalTasksCompleted = getFilteredTasks().length;

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ height: 60, borderRadius: 14 }} className="shimmer-loading" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 14 }}>
          {[...Array(4)].map((_, i) => <div key={i} style={{ height: 110, borderRadius: 18 }} className="shimmer-loading" />)}
        </div>
        <div style={{ height: 200, borderRadius: 18 }} className="shimmer-loading" />
      </div>
    );
  }

  const summaryCards = [
    { label: 'Tarefas Concluídas', value: totalTasksCompleted,                                                                       icon: CheckCircle },
    { label: 'Usuários Ativos',    value: userStats.filter(u => u.totalTasks > 0).length,                                            icon: UserIcon    },
    { label: 'Média/Dia',          value: totalTasksCompleted > 0 ? Math.round(totalTasksCompleted / 7 * 10) / 10 : 0,              icon: TrendingUp  },
    { label: 'Média/Usuário',      value: userStats.length > 0 && totalTasksCompleted > 0 ? Math.round(totalTasksCompleted / userStats.filter(u => u.totalTasks > 0).length) : 0, icon: Calendar },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>

      {/* Header */}
      <GlassCard style={{ padding: '1.5rem 1.75rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff' }}>
              Relatórios de Produtividade
            </h1>
            <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.35)', marginTop: 4, letterSpacing: '-0.01em' }}>
              Período: {format(weekRange.start, "dd 'de' MMM", { locale: ptBR })} até {format(weekRange.end, "dd 'de' MMM", { locale: ptBR })}
            </p>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <Select value={selectedWeek} onValueChange={setSelectedWeek}>
              <SelectTrigger style={{ ...mkSelectStyle, width: 170 }}><SelectValue placeholder="Período" /></SelectTrigger>
              <SelectContent style={mkSelectContent}>
                <SelectItem value="current" style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>Semana Atual</SelectItem>
                <SelectItem value="last"    style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>Semana Passada</SelectItem>
              </SelectContent>
            </Select>
            <Select value={selectedUser} onValueChange={setSelectedUser}>
              <SelectTrigger style={{ ...mkSelectStyle, width: 190 }}><SelectValue placeholder="Usuário" /></SelectTrigger>
              <SelectContent style={mkSelectContent}>
                <SelectItem value="all" style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>Todos os Usuários</SelectItem>
                {users.map(u => <SelectItem key={u.id} value={u.email} style={{ color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' }}>{u.full_name}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>
      </GlassCard>

      {/* Summary row */}
      <MkStatGrid cols={4}>
        {summaryCards.map((card, i) => (
          <MkStat key={card.label} index={i + 1} total={summaryCards.length} label={card.label} value={card.value} delay={i * 60} size="md" />
        ))}
      </MkStatGrid>

      {/* Per-user report */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {userStats.length === 0 ? (
          <GlassCard style={{ padding: '3rem', textAlign: 'center' }}>
            <BarChart3 size={48} style={{ margin: '0 auto 14px', color: 'rgba(255,255,255,0.15)' }} />
            <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.60)', marginBottom: 6 }}>Nenhum dado encontrado</p>
            <p style={{ fontSize: '0.875rem', color: 'rgba(255,255,255,0.28)' }}>Não há tarefas concluídas no período selecionado</p>
          </GlassCard>
        ) : userStats.map(userStat => (
          <GlassCard key={userStat.email}>
            {/* User header */}
            <div style={{ padding: '16px 20px', borderBottom: '1px solid rgba(255,255,255,0.05)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ width: 40, height: 40, borderRadius: 11, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', color: 'rgba(255,255,255,0.80)', fontWeight: 700, fontSize: '0.9375rem', flexShrink: 0 }}>
                  {userStat.name.charAt(0).toUpperCase()}
                </div>
                <div>
                  <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.90)', fontSize: '0.9375rem', letterSpacing: '-0.02em' }}>{userStat.name}</p>
                  <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: 1 }}>{userStat.email}</p>
                </div>
              </div>
              <span style={{ padding: '4px 12px', borderRadius: 99, background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.60)', fontSize: '0.75rem', fontWeight: 600 }}>
                {userStat.totalTasks} tarefa{userStat.totalTasks !== 1 ? 's' : ''} concluída{userStat.totalTasks !== 1 ? 's' : ''}
              </span>
            </div>

            {/* Task list */}
            <div style={{ padding: '10px 12px 12px' }}>
              {userStat.tasks.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                  {userStat.tasks.map(task => {
                    const pCfg = priorityConfig[task.priority] || priorityConfig.low;
                    return (
                      <div key={task.id} className="mk-list-item" style={{ justifyContent: 'space-between' }}>
                        <div>
                          <p style={{ fontWeight: 600, color: 'rgba(255,255,255,0.82)', fontSize: '0.875rem' }}>{task.title}</p>
                          <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: 3 }}>
                            {getClientName(task.client_id)} · Concluída {format(new Date(task.completion_date), "dd/MM 'às' HH:mm", { locale: ptBR })}
                          </p>
                        </div>
                        <span style={{ ...pCfg.style, padding: '2px 9px', borderRadius: 99, fontSize: '0.6875rem', fontWeight: 600, letterSpacing: '0.02em', flexShrink: 0 }}>
                          {pCfg.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '2rem', color: 'rgba(255,255,255,0.22)' }}>
                  <Clock size={36} style={{ margin: '0 auto 10px', opacity: 0.5 }} />
                  <p style={{ fontSize: '0.875rem' }}>Nenhuma tarefa concluída neste período</p>
                </div>
              )}
            </div>
          </GlassCard>
        ))}
      </div>
    </div>
  );
}

export default withAuth(ReportsPage);
