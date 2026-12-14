import React, { useState, useEffect, useRef, useCallback } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { User } from "@/entities/User";
import { Notification } from "@/entities/Notification";
import { AppSettings } from "@/entities/AppSettings";
import UserAvatar from "@/components/mk/UserAvatar";
import { supabase } from "@/lib/supabase";
import { startLive } from "@/lib/live";
import AvatarUploadDialog from "@/components/mk/AvatarUploadDialog";
import { Task } from "@/entities/Task";
import { Client } from "@/entities/Client";
import { Note } from "@/entities/Note";
import { FinancialTransaction } from "@/entities/FinancialTransaction";
import PWAInstallPrompt from "@/components/shared/PWAInstallPrompt";
import PWAManager from "@/components/shared/PWAManager";
import BottomTabBar from "@/components/mobile/BottomTabBar";
import RouteTransition from "@/components/mobile/RouteTransition";
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Calendar,
  Package,
  BarChart3,
  DollarSign,
  Settings,
  Camera,
  Sparkles,
  Bell,
  Search,
  ChevronDown,
  Menu,
  ClipboardEdit,
  FolderKanban,
  GitBranch,
  X,
  Bot,
  LogOut,
  ChevronRight,
  Zap,
  CheckSquare2,
  Users2,
  FileText,
  DollarSign as DollarSignIcon,
  CheckCheck,
  BellOff,
  Loader2,
} from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarHeader,
  SidebarFooter,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

// ─── Navigation ───────────────────────────────────────────────────────────────
const navGroups = [
  {
    label: "Principal",
    items: [
      { title: "Painel",            url: createPageUrl("Dashboard"),        icon: LayoutDashboard },
      { title: "Clientes",          url: createPageUrl("Clients"),           icon: Users },
      { title: "Tarefas",           url: createPageUrl("Tasks"),             icon: CheckSquare },
    ]
  },
  {
    label: "Planejamento",
    items: [
      { title: "Agenda MK",         url: createPageUrl("Cronograma"),        icon: Calendar },
      { title: "Cronograma Mensal", url: createPageUrl("CronogramaMensal"),  icon: Calendar },
      { title: "Calendário Social", url: createPageUrl("SocialCalendar"),    icon: Calendar },
    ]
  },
  {
    label: "Negócios",
    items: [
      { title: "Pacotes",           url: createPageUrl("Packages"),          icon: Package },
      { title: "Relatórios",        url: createPageUrl("Reports"),           icon: BarChart3 },
      { title: "Financeiro",        url: createPageUrl("Finance"),           icon: DollarSign },
    ]
  },
  {
    label: "Ferramentas",
    items: [
      { title: "Anotações",         url: createPageUrl("Anotacoes"),         icon: ClipboardEdit },
      { title: "Drive",             url: createPageUrl("Drive"),             icon: FolderKanban },
      { title: "Mapa Mental",       url: createPageUrl("MapaMental"),        icon: GitBranch },
      { title: "Gestão de Projetos", url: createPageUrl("GestaoClientes"),  icon: FolderKanban },
    ]
  },
];

const pageNames = {
  Dashboard: 'Painel', Cronograma: 'Agenda MK', CronogramaMensal: 'Cronograma Mensal',
  SocialCalendar: 'Cronograma Social', Clients: 'Clientes', Tasks: 'Tarefas',
  Packages: 'Pacotes', Reports: 'Relatórios',
  Finance: 'Financeiro', Anotacoes: 'Anotações',
  Drive: 'Drive', MapaMental: 'Mapa Mental', Settings: 'Configurações',
  GestaoClientes: 'Gestão de Projetos', Equipe: 'Equipe', ConectarClaude: 'Conectar Claude',
};

// ─── NavItem — Uiverse glass button style ─────────────────────────────────────
const NavItem = ({ item, isActive }) => (
  <Link to={item.url} className="sidebar-nav-link">
    <div className={cn("sidebar-nav-item", isActive && "active")}>
      {/* cyan glow blob */}
      <div className="sidebar-nav-blob" />
      {/* inner pill */}
      <div className="sidebar-nav-inner">
        <span className="flex items-center justify-center w-6 h-6 flex-shrink-0">
          <item.icon className="w-[15px] h-[15px]" />
        </span>
        <span className="truncate flex-1">{item.title}</span>
        {item.badge > 0 && (
          <span style={{ minWidth: 18, height: 18, padding: '0 5px', borderRadius: 9, background: '#FCA5A5', color: '#0B0B0D', fontSize: 10.5, fontWeight: 700, display: 'inline-flex', alignItems: 'center', justifyContent: 'center' }}>{item.badge}</span>
        )}
        {isActive && <ChevronRight className="w-3 h-3 ml-auto opacity-50 flex-shrink-0" />}
      </div>
    </div>
  </Link>
);

// ─── Layout ───────────────────────────────────────────────────────────────────
export default function Layout({ children, currentPageName }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [notifications, setNotifications] = useState([]);
  const [user, setUser] = useState(null);
  const [isConnected, setIsConnected] = useState(true);
  const [motivationalPhrase, setMotivationalPhrase] = useState('Organização e rotina = Desempenho e prosperidade');
  const [showMotivation, setShowMotivation] = useState(true);
  const [appLogo, setAppLogo] = useState('');
  const [appName, setAppName] = useState('MK ADS');
  const [appSubtitle, setAppSubtitle] = useState('Sistema de Gestão');
  const [brandingLoaded, setBrandingLoaded] = useState(false);

  // ── Search state ──────────────────────────────────────────────────────────
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState({ tasks: [], clients: [], notes: [], transactions: [] });
  const [showSearch, setShowSearch] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const searchRef = useRef(null);
  const searchDebounceRef = useRef(null);

  const fetchInitialData = async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      if (currentUser?.email) {
        try {
          const unreadNotifs = await Notification.filter({ user_email: currentUser.email, is_read: false }, '-created_date');
          setNotifications(unreadNotifs || []);
        } catch { setNotifications([]); }
        try {
          const allSettings = await AppSettings.list();
          const get = (key, def = '') => { const s = allSettings.find(s => s.key === key); return s ? s.value : def; };
          setMotivationalPhrase(get('motivational_phrase', 'Organização e rotina = Desempenho e prosperidade'));
          setAppLogo(get('app_logo', ''));
          setAppName(get('app_name', 'MK ADS'));
          setAppSubtitle(get('app_subtitle', 'Sistema de Gestão'));
          setBrandingLoaded(true);
        } catch { setBrandingLoaded(true); }
      } else {
        setUser(null); setNotifications([]);
      }
      setBrandingLoaded(true);
      setIsConnected(true);
    } catch (error) {
      if (error.message?.includes('auth')) { setUser(null); setNotifications([]); }
      else setIsConnected(false);
      setBrandingLoaded(true);
    }
  };

  // Listen for branding updates from Settings page (no reload needed)
  useEffect(() => {
    const handler = (e) => {
      const { logo, name, subtitle } = e.detail || {};
      if (logo !== undefined) setAppLogo(logo);
      if (name) setAppName(name);
      if (subtitle) setAppSubtitle(subtitle);
    };
    window.addEventListener('app-branding-updated', handler);
    return () => window.removeEventListener('app-branding-updated', handler);
  }, []);

  useEffect(() => {
    fetchInitialData();
    const id = setInterval(() => { if (navigator.onLine) fetchInitialData(); else setIsConnected(false); }, 60000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const up = () => { setIsConnected(true); fetchInitialData(); };
    const down = () => setIsConnected(false);
    window.addEventListener('online', up);
    window.addEventListener('offline', down);
    return () => { window.removeEventListener('online', up); window.removeEventListener('offline', down); };
  }, []);

  const handleNotificationClick = async (notification) => {
    try {
      await Notification.update(notification.id, { is_read: true });
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
      if (notification.link_to) navigate(notification.link_to);
    } catch {}
  };

  const handleMarkAllRead = async () => {
    try {
      await Promise.all(notifications.map(n => Notification.update(n.id, { is_read: true })));
      setNotifications([]);
    } catch {}
  };

  // ── Search ────────────────────────────────────────────────────────────────
  const performSearch = useCallback(async (q) => {
    if (!q || q.trim().length < 2) {
      setSearchResults({ tasks: [], clients: [], notes: [], transactions: [] });
      setIsSearching(false);
      return;
    }
    setIsSearching(true);
    const lower = q.toLowerCase();
    try {
      const [tasks, clients, notes, transactions] = await Promise.allSettled([
        Task.list('-created_date'),
        Client.list('-created_date'),
        Note.list('-updated_date'),
        FinancialTransaction.list('-transaction_date'),
      ]);
      const filterItems = (result, fields) => {
        if (result.status !== 'fulfilled') return [];
        return result.value.filter(item =>
          fields.some(f => item[f] && String(item[f]).toLowerCase().includes(lower))
        ).slice(0, 4);
      };
      setSearchResults({
        tasks: filterItems(tasks, ['title', 'description']),
        clients: filterItems(clients, ['name', 'email', 'company']),
        notes: filterItems(notes, ['title', 'content']),
        transactions: filterItems(transactions, ['description', 'notes']),
      });
    } catch {}
    setIsSearching(false);
  }, []);

  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    setShowSearch(true);
    clearTimeout(searchDebounceRef.current);
    searchDebounceRef.current = setTimeout(() => performSearch(q), 280);
  };

  // Close search on outside click
  useEffect(() => {
    const handler = (e) => {
      if (searchRef.current && !searchRef.current.contains(e.target)) {
        setShowSearch(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const handleLogout = async () => {
    try { await User.logout(); navigate(createPageUrl('Dashboard')); }
    catch { window.location.href = '/'; }
  };

  const [avatarOpen, setAvatarOpen] = useState(false);
  // Tempo real: uma conexão para o sistema todo enquanto estiver logado
  useEffect(() => {
    if (!user?.id) return;
    return startLive();
  }, [user?.id]);
  // Quantos cadastros esperam aprovação (só para admin)
  const [pendingCount, setPendingCount] = useState(0);
  useEffect(() => {
    if (user?.role !== 'admin') return;
    supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'pending')
      .then(({ count }) => setPendingCount(count || 0));
  }, [user?.role, location.pathname]);
  const pageTitle = pageNames[currentPageName] ?? currentPageName ?? 'Painel';

  return (
    <div className="min-h-screen text-white relative" style={{ background: 'var(--mk-bg)' }}>
      {/* ── Global background: dot matrix + slow-pan grid ──── */}
      <div aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 0, pointerEvents: 'none', overflow: 'hidden' }}>
        {/* Fine dot matrix */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.030) 1px, transparent 1px)',
          backgroundSize: '22px 22px',
        }} />
        {/* Larger grid lines — slow drift */}
        <div style={{
          position: 'absolute', inset: 0,
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.022) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.022) 1px, transparent 1px)',
          backgroundSize: '88px 88px',
          animation: 'gridPan 50s linear infinite',
        }} />
      </div>

      <PWAManager />
      <PWAInstallPrompt />

      {/* Offline banner */}
      {!isConnected && (
        <div className="fixed top-0 inset-x-0 z-[100] text-white text-xs text-center py-2 font-medium"
          style={{ background: 'rgba(239,68,68,0.85)', backdropFilter: 'blur(8px)' }}>
          Sem conexão com a internet. Algumas funcionalidades podem não funcionar.
        </div>
      )}

      {/* Motivational floating badge */}
      {showMotivation && (
        <div className="fixed bottom-20 md:bottom-6 right-4 z-40 animate-fade-in max-w-[260px]">
          <div className="relative px-3.5 py-2.5 shadow-2xl"
            style={{
              background: 'rgba(17,18,22,0.92)',
              backdropFilter: 'blur(18px)',
              border: '1px solid rgba(255,255,255,0.10)',
              borderRadius: '12px',
            }}>
            <button
              onClick={() => setShowMotivation(false)}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full flex items-center justify-center transition-colors"
              style={{ background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.10)' }}
              onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.14)'}
              onMouseLeave={e => e.currentTarget.style.background = 'rgba(255,255,255,0.08)'}
            >
              <X className="w-2.5 h-2.5 text-white/60" />
            </button>
            <div className="flex items-start gap-2">
              <Zap className="w-3.5 h-3.5 text-white/50 mt-0.5 flex-shrink-0" />
              <p className="text-xs leading-relaxed" style={{ color: 'rgba(255,255,255,0.65)' }}>
                {motivationalPhrase}
              </p>
            </div>
          </div>
        </div>
      )}

      <SidebarProvider>
        <div className="flex w-full h-screen overflow-hidden" style={{ position: 'relative', zIndex: 1 }}>

          {/* ── Sidebar ───────────────────────────────────────────────────── */}
          <Sidebar className="flex flex-col" style={{
            background: '#0B0B0D',
            borderRight: '1px solid rgba(255,255,255,0.08)',
            backdropFilter: 'blur(24px)',
          }}>

            {/* Logo — usa a marca configurada em Configurações */}
            <SidebarHeader style={{ borderBottom: '1px solid rgba(255,255,255,0.07)', padding: '24px 16px 20px', minHeight: 130 }}>
              <div className="flex flex-col items-center justify-center" style={{ minHeight: 82 }}>
                {!brandingLoaded
                  /* aguarda dados — nada visível, sem flash */
                  ? null
                  : appLogo
                    ? <img src={appLogo} alt="logo" className="mk-logo-in" style={{ width: '180px', height: 'auto', maxHeight: '110px', objectFit: 'contain', display: 'block' }} />
                    : <img src="/logo-mk-prata.svg" alt="MK Ads" className="mk-logo-in" style={{ width: 112, height: 'auto', display: 'block', filter: 'drop-shadow(0 6px 24px rgba(197,203,214,0.10))' }} />
                }
              </div>
            </SidebarHeader>

            {/* Nav groups */}
            <SidebarContent className="flex-1 overflow-y-auto px-3 py-3"
              style={{ scrollbarWidth: 'none' }}>
              <SidebarGroup>
                <SidebarGroupContent>
                  <SidebarMenu className="space-y-0.5">
                    {[...navGroups, { label: 'Conta', items: [
                      { title: 'Conectar Claude', url: createPageUrl('ConectarClaude'), icon: Sparkles },
                      ...(user?.role === 'admin' ? [{ title: 'Equipe', url: createPageUrl('Equipe'), icon: Users, badge: pendingCount }] : []),
                    ] }].map((group, gi) => (
                      <div key={group.label} className="mb-1">
                        <p className="mk-nav-group">
                          <span className="n">{String(gi + 1).padStart(2, '0')}</span> {group.label}
                        </p>
                        {group.items.map((item) => (
                          <SidebarMenuItem key={item.title} className="list-none">
                            <NavItem item={item} isActive={location.pathname === item.url} />
                          </SidebarMenuItem>
                        ))}
                      </div>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            </SidebarContent>

            {/* Footer */}
            <SidebarFooter style={{ borderTop: '1px solid rgba(255,255,255,0.07)', padding: '12px' }}>
              {/* User card */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button
                    className="w-full flex items-center gap-2.5 p-2.5 rounded-lg transition-all duration-200"
                    style={{
                      background: 'rgba(255,255,255,0.03)',
                      border: '1px solid rgba(255,255,255,0.09)',
                    }}
                    onMouseEnter={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.07)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.15)';
                    }}
                    onMouseLeave={e => {
                      e.currentTarget.style.background = 'rgba(255,255,255,0.03)';
                      e.currentTarget.style.borderColor = 'rgba(255,255,255,0.09)';
                    }}
                  >
                    <UserAvatar user={user} size={36} />
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium truncate leading-tight" style={{ color: 'rgba(255,255,255,0.85)' }}>
                        {user?.full_name ?? 'Maikon Vilela'}
                      </p>
                      <p className="text-[11px] capitalize leading-tight" style={{ color: 'rgba(255,255,255,0.30)' }}>
                        {user?.role ?? 'admin'}
                      </p>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 flex-shrink-0" style={{ color: 'rgba(255,255,255,0.28)' }} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52 border-white/10 text-white"
                  style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(20px)', border: '1px solid rgba(255,255,255,0.10)' }}>
                  <DropdownMenuLabel className="text-xs" style={{ color: 'rgba(255,255,255,0.40)' }}>Conta</DropdownMenuLabel>
                  <DropdownMenuSeparator style={{ background: 'rgba(255,255,255,0.06)' }} />
                  <DropdownMenuItem
                    onClick={() => setAvatarOpen(true)}
                    className="cursor-pointer flex items-center gap-2"
                    style={{ color: 'rgba(232,236,244,0.85)' }}
                  >
                    <Camera className="w-4 h-4" /> Alterar foto
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={handleLogout}
                    className="cursor-pointer flex items-center gap-2"
                    style={{ color: 'rgba(248,113,113,0.90)' }}
                    onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                    onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                  >
                    <LogOut className="w-4 h-4" />
                    Sair
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </SidebarFooter>
          </Sidebar>

          {/* ── Main content ──────────────────────────────────────────────── */}
          <main data-mk-main className="flex-1 flex flex-col overflow-hidden">

            {/* Header */}
            <header
              className="flex items-center justify-between px-5 z-10 flex-shrink-0"
              style={{
                background: 'rgba(11,11,13,0.90)',
                backdropFilter: 'blur(24px)',
                WebkitBackdropFilter: 'blur(24px)',
                position: 'relative',
                paddingTop: 'calc(0.85rem + env(safe-area-inset-top, 0px))',
                paddingBottom: '0.85rem',
              }}>

              {/* Linha shimmer no bottom */}
              <div className="header-shimmer-line" />

              <div className="flex items-center gap-3">
                <SidebarTrigger className="lg:hidden w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                  style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                  onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.07)'}
                  onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                >
                  <Menu className="w-4 h-4 text-white/60" />
                </SidebarTrigger>

                {/* Título animado — key força re-animação a cada troca de página */}
                <div key={pageTitle}>
                  <h1
                    className="header-title-animate"
                    style={{
                      fontFamily: 'Montserrat, system-ui, sans-serif',
                      fontSize: 16,
                      fontWeight: 700,
                      letterSpacing: '-0.028em',
                      color: 'rgba(255,255,255,0.95)',
                      lineHeight: 1.2,
                      margin: 0,
                    }}
                  >
                    {pageTitle}
                  </h1>
                  <p className="header-sub-animate mk-eyebrow" style={{ fontSize: 9.5, marginTop: 4, letterSpacing: '0.24em' }}>
                    {appName} <b>· 2027</b>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {/* ── Search ──────────────────────────────────────────────── */}
                <div className="relative hidden md:flex items-center" ref={searchRef}>
                  {isSearching
                    ? <Loader2 className="absolute left-3 w-3.5 h-3.5 animate-spin" style={{ color: 'rgba(255,255,255,0.35)' }} />
                    : <Search className="absolute left-3 w-3.5 h-3.5" style={{ color: 'rgba(255,255,255,0.25)' }} />
                  }
                  <input
                    value={searchQuery}
                    onChange={handleSearchChange}
                    onFocus={() => { setShowSearch(true); if (searchQuery.length >= 2) performSearch(searchQuery); }}
                    placeholder="Buscar tarefas, clientes, notas..."
                    className="pl-9 pr-9 py-1.5 text-sm rounded-lg transition-all duration-200"
                    style={{
                      background: 'rgba(255,255,255,0.04)',
                      border: '1px solid rgba(255,255,255,0.07)',
                      color: 'rgba(255,255,255,0.85)',
                      outline: 'none',
                      width: showSearch && searchQuery ? 300 : 220,
                    }}
                    onMouseEnter={e => { e.target.style.borderColor = 'rgba(255,255,255,0.13)'; }}
                    onMouseLeave={e => { if (document.activeElement !== e.target) e.target.style.borderColor = 'rgba(255,255,255,0.07)'; }}
                  />
                  {searchQuery && (
                    <button
                      onClick={() => { setSearchQuery(''); setSearchResults({ tasks: [], clients: [], notes: [], transactions: [] }); setShowSearch(false); }}
                      className="absolute right-2.5 w-4 h-4 flex items-center justify-center rounded-full"
                      style={{ background: 'rgba(255,255,255,0.10)', color: 'rgba(255,255,255,0.50)' }}
                    >
                      <X className="w-2.5 h-2.5" />
                    </button>
                  )}

                  {/* Search Dropdown */}
                  {showSearch && searchQuery.length >= 2 && (
                    <div
                      className="absolute top-full mt-2 right-0 z-50 overflow-hidden"
                      style={{
                        width: 360,
                        background: 'rgba(12,12,12,0.98)',
                        backdropFilter: 'blur(28px)',
                        WebkitBackdropFilter: 'blur(28px)',
                        border: '1px solid rgba(255,255,255,0.10)',
                        borderRadius: 14,
                        boxShadow: '0 16px 40px rgba(0,0,0,0.55)',
                      }}
                    >
                      {isSearching ? (
                        <div style={{ padding: '20px 16px', textAlign: 'center', color: 'rgba(255,255,255,0.30)', fontSize: 13 }}>
                          Buscando...
                        </div>
                      ) : (
                        (() => {
                          const totalResults = searchResults.tasks.length + searchResults.clients.length + searchResults.notes.length + searchResults.transactions.length;
                          if (totalResults === 0) return (
                            <div style={{ padding: '20px 16px', textAlign: 'center', color: 'rgba(255,255,255,0.28)', fontSize: 13 }}>
                              Nenhum resultado para "{searchQuery}"
                            </div>
                          );
                          return (
                            <div style={{ maxHeight: 420, overflowY: 'auto', padding: '8px 0' }}>
                              {/* Tasks */}
                              {searchResults.tasks.length > 0 && (
                                <div>
                                  <div style={{ padding: '6px 16px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.22)', fontFamily: 'Inter, system-ui, sans-serif' }}>
                                    Tarefas
                                  </div>
                                  {searchResults.tasks.map(t => (
                                    <button key={t.id}
                                      onClick={() => { navigate(createPageUrl('Tasks')); setShowSearch(false); setSearchQuery(''); }}
                                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                    >
                                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(251,191,36,0.10)', border: '1px solid rgba(251,191,36,0.20)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <CheckSquare2 size={13} style={{ color: '#fbbf24' }} />
                                      </div>
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.title}</p>
                                        {t.status && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', margin: 0 }}>{t.status}</p>}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                              {/* Clients */}
                              {searchResults.clients.length > 0 && (
                                <div>
                                  <div style={{ padding: '6px 16px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.22)', fontFamily: 'Inter, system-ui, sans-serif' }}>
                                    Clientes
                                  </div>
                                  {searchResults.clients.map(c => (
                                    <button key={c.id}
                                      onClick={() => { navigate(createPageUrl('Clients')); setShowSearch(false); setSearchQuery(''); }}
                                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                    >
                                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(52,211,153,0.10)', border: '1px solid rgba(52,211,153,0.20)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <Users2 size={13} style={{ color: '#34d399' }} />
                                      </div>
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.name}</p>
                                        {c.email && <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.32)', margin: 0 }}>{c.email}</p>}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                              {/* Notes */}
                              {searchResults.notes.length > 0 && (
                                <div>
                                  <div style={{ padding: '6px 16px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.22)', fontFamily: 'Inter, system-ui, sans-serif' }}>
                                    Notas
                                  </div>
                                  {searchResults.notes.map(n => (
                                    <button key={n.id}
                                      onClick={() => { navigate(createPageUrl('Anotacoes')); setShowSearch(false); setSearchQuery(''); }}
                                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                    >
                                      <div style={{ width: 28, height: 28, borderRadius: 8, background: 'rgba(147,51,234,0.10)', border: '1px solid rgba(147,51,234,0.22)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <FileText size={13} style={{ color: '#a78bfa' }} />
                                      </div>
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{n.title || 'Sem título'}</p>
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                              {/* Transactions */}
                              {searchResults.transactions.length > 0 && (
                                <div>
                                  <div style={{ padding: '6px 16px 4px', fontSize: 10, fontWeight: 700, letterSpacing: '0.07em', textTransform: 'uppercase', color: 'rgba(255,255,255,0.22)', fontFamily: 'Inter, system-ui, sans-serif' }}>
                                    Lançamentos
                                  </div>
                                  {searchResults.transactions.map(t => (
                                    <button key={t.id}
                                      onClick={() => { navigate(createPageUrl('Finance')); setShowSearch(false); setSearchQuery(''); }}
                                      style={{ width: '100%', display: 'flex', alignItems: 'center', gap: 10, padding: '8px 16px', background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left' }}
                                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.05)'}
                                      onMouseLeave={e => e.currentTarget.style.background = 'none'}
                                    >
                                      <div style={{ width: 28, height: 28, borderRadius: 8, background: t.type === 'income' ? 'rgba(52,211,153,0.10)' : 'rgba(248,113,113,0.10)', border: `1px solid ${t.type === 'income' ? 'rgba(52,211,153,0.20)' : 'rgba(248,113,113,0.20)'}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                        <DollarSignIcon size={13} style={{ color: t.type === 'income' ? '#34d399' : '#f87171' }} />
                                      </div>
                                      <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: 0, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{t.description}</p>
                                        {t.amount && <p style={{ fontSize: 11, color: t.type === 'income' ? '#34d399' : '#f87171', margin: 0 }}>R$ {Number(t.amount).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}</p>}
                                      </div>
                                    </button>
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })()
                      )}
                    </div>
                  )}
                </div>

                {/* ── Notifications ─────────────────────────────────────────── */}
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <button
                      className="relative w-8 h-8 rounded-lg flex items-center justify-center transition-colors"
                      style={{ border: '1px solid rgba(255,255,255,0.07)' }}
                      onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.06)'}
                      onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                    >
                      <Bell className="w-4 h-4" style={{ color: 'rgba(255,255,255,0.55)' }} />
                      {notifications.length > 0 && (
                        <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full flex items-center justify-center text-[10px] font-bold"
                          style={{ background: '#ef4444', color: '#fff', boxShadow: '0 0 0 2px rgba(11,11,13,0.90)' }}>
                          {notifications.length > 9 ? '9+' : notifications.length}
                        </span>
                      )}
                    </button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" className="w-80 border-white/10 text-white p-0"
                    style={{ background: 'rgba(12,12,12,0.98)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 14, overflow: 'hidden' }}>
                    {/* Header */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 16px 10px', borderBottom: '1px solid rgba(255,255,255,0.07)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Bell size={13} style={{ color: 'rgba(255,255,255,0.40)' }} />
                        <span style={{ fontSize: 12, fontWeight: 700, color: 'rgba(255,255,255,0.75)', letterSpacing: '-0.01em' }}>Notificações</span>
                        {notifications.length > 0 && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 6px', borderRadius: 99, background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.25)' }}>
                            {notifications.length} nova{notifications.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </div>
                      {notifications.length > 0 && (
                        <button onClick={handleMarkAllRead}
                          style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: 'rgba(255,255,255,0.38)', background: 'none', border: 'none', cursor: 'pointer', padding: '2px 6px', borderRadius: 6 }}
                          onMouseEnter={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.70)'; e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; }}
                          onMouseLeave={e => { e.currentTarget.style.color = 'rgba(255,255,255,0.38)'; e.currentTarget.style.background = 'none'; }}
                        >
                          <CheckCheck size={11} />
                          Marcar todas
                        </button>
                      )}
                    </div>
                    {/* Body */}
                    {notifications.length > 0 ? (
                      <div style={{ maxHeight: 320, overflowY: 'auto' }}>
                        {notifications.map((notif, idx) => (
                          <button key={notif.id}
                            onClick={() => handleNotificationClick(notif)}
                            style={{
                              width: '100%', display: 'flex', alignItems: 'flex-start', gap: 12,
                              padding: '11px 16px',
                              background: 'none', border: 'none', cursor: 'pointer', textAlign: 'left',
                              borderBottom: idx < notifications.length - 1 ? '1px solid rgba(255,255,255,0.04)' : 'none',
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'rgba(255,255,255,0.04)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'none'}
                          >
                            <div style={{ width: 7, height: 7, borderRadius: '50%', background: '#ef4444', flexShrink: 0, marginTop: 5 }} />
                            <div style={{ flex: 1, minWidth: 0 }}>
                              <p style={{ fontSize: 13, fontWeight: 600, color: 'rgba(255,255,255,0.85)', margin: '0 0 2px', lineHeight: 1.3 }}>{notif.title}</p>
                              {notif.description && <p style={{ fontSize: 12, color: 'rgba(255,255,255,0.38)', margin: 0, lineHeight: 1.4 }}>{notif.description}</p>}
                              {notif.created_date && (
                                <p style={{ fontSize: 10.5, color: 'rgba(255,255,255,0.22)', margin: '4px 0 0', fontFamily: 'Inter, system-ui, sans-serif' }}>
                                  {new Date(notif.created_date).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </p>
                              )}
                            </div>
                          </button>
                        ))}
                      </div>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '28px 16px 24px' }}>
                        <BellOff size={22} style={{ color: 'rgba(255,255,255,0.15)' }} />
                        <p style={{ fontSize: 13, color: 'rgba(255,255,255,0.28)', margin: 0 }}>Tudo em dia!</p>
                        <p style={{ fontSize: 11, color: 'rgba(255,255,255,0.18)', margin: 0 }}>Nenhuma notificação nova</p>
                      </div>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>

                {/* Foto do usuário (header) — clique para trocar */}
                <button onClick={() => setAvatarOpen(true)} title="Alterar foto de perfil" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }}>
                  <UserAvatar user={user} size={34} />
                </button>
              </div>
            </header>

            {/* Page content */}
            <div className="flex-1 overflow-hidden">
              <RouteTransition>
                <div
                  data-scroll-root
                  className="h-full overflow-y-auto overflow-x-hidden p-4 md:p-6 lg:p-7 pb-[calc(5rem+env(safe-area-inset-bottom,0px))] md:pb-7"
                  style={{ overscrollBehavior: 'contain' }}
                >
                  {children}
                </div>
              </RouteTransition>
            </div>

            {/* Footer */}
            <footer
              className="hidden md:flex items-center justify-between px-7 py-3 text-[11px]"
              style={{
                color: 'rgba(197,203,214,0.38)',
                borderTop: '1px solid rgba(197,203,214,0.08)',
                background: '#0B0B0D',
                paddingBottom: 'calc(0.75rem + env(safe-area-inset-bottom, 0px))',
                fontFamily: 'Inter, sans-serif',
              }}>
              <span>maikon@agenciamkads.com · keven@agenciamkads.com</span>
              <span style={{ fontFamily: 'Montserrat, sans-serif', fontWeight: 600, letterSpacing: '0.24em', fontSize: 9.5 }}>QUERÊNCIA — MT</span>
            </footer>

            <BottomTabBar />
            {user && (
              <AvatarUploadDialog
                open={avatarOpen}
                onOpenChange={setAvatarOpen}
                user={user}
                onSaved={(data) => setUser((u) => ({ ...u, ...data }))}
              />
            )}
          </main>
        </div>
      </SidebarProvider>
    </div>
  );
}