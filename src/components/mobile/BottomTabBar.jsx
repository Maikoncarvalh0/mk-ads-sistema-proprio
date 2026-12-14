import React, { useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import {
  LayoutDashboard,
  Users,
  CheckSquare,
  Calendar,
  DollarSign,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const tabs = [
  { title: 'Painel', url: createPageUrl('Dashboard'), icon: LayoutDashboard },
  { title: 'Clientes', url: createPageUrl('Clients'), icon: Users },
  { title: 'Tarefas', url: createPageUrl('Tasks'), icon: CheckSquare },
  { title: 'Agenda', url: createPageUrl('Cronograma'), icon: Calendar },
  { title: 'Financeiro', url: createPageUrl('Finance'), icon: DollarSign },
];

export default function BottomTabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  // Use replace:true so tab switches never stack history — fixes iOS back-button blowup
  const handleTabPress = useCallback((e, tab, isActive) => {
    e.preventDefault();
    if (!isActive) {
      navigate(tab.url, { replace: true });
    }
    // If already active, scroll the main content area back to top (iOS UX pattern)
    else {
      const scrollable = document.querySelector('main [data-scroll-root]') ||
                         document.querySelector('.overflow-auto');
      if (scrollable) scrollable.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [navigate]);

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 md:hidden mk-surface"
      style={{
        borderTop: '1px solid var(--mk-glass-border)',
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
      aria-label="Navegação principal"
    >
      <div className="flex items-stretch justify-around">
        {tabs.map((tab) => {
          const isActive = location.pathname === tab.url ||
            (tab.url !== '/' && location.pathname.startsWith(tab.url));
          return (
            <a
              key={tab.title}
              href={tab.url}
              role="tab"
              aria-label={tab.title}
              aria-selected={isActive}
              aria-current={isActive ? 'page' : undefined}
              onClick={(e) => handleTabPress(e, tab, isActive)}
              className={cn(
                'flex flex-col items-center justify-center flex-1 select-none relative',
                'min-h-[56px] py-2 px-1',
                'transition-transform duration-100 active:scale-90',
              )}
              style={{ color: isActive ? 'hsl(var(--mk-accent))' : 'hsl(var(--mk-text-subtle))' }}
            >
              <tab.icon
                className="w-6 h-6 mb-1"
                aria-hidden="true"
                style={isActive ? { filter: 'drop-shadow(0 0 6px var(--mk-accent-glow))' } : undefined}
              />
              <span className="text-[10px] font-medium leading-none">{tab.title}</span>
              {isActive && (
                <span
                  className="absolute top-0 left-1/2 -translate-x-1/2 w-8 h-0.5 rounded-full"
                  aria-hidden="true"
                  style={{ background: 'hsl(var(--mk-accent))' }}
                />
              )}
            </a>
          );
        })}
      </div>
    </nav>
  );
}