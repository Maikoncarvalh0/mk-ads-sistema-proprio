import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createPageUrl } from '@/utils';
import { cn } from '@/lib/utils';

// Pages that live in the bottom tab bar — no back button needed
const ROOT_PAGES = new Set([
  createPageUrl('Dashboard'),
  createPageUrl('Clients'),
  createPageUrl('Tasks'),
  createPageUrl('Cronograma'),
  createPageUrl('Finance'),
  '/',
]);

/**
 * PageHeader
 * Renders the page title and, when on a sub-page, a back button.
 *
 * Props:
 *   title      — string  — page display title
 *   className  — string  — optional extra classes for the wrapper
 */
export default function PageHeader({ title, className }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isSubPage = !ROOT_PAGES.has(location.pathname);

  // Only go back if there is genuine history inside the app (avoids blank page on direct link)
  const handleBack = () => {
    if (window.history.state?.idx > 0) {
      navigate(-1);
    } else {
      navigate('/', { replace: true });
    }
  };

  return (
    <div className={cn('flex items-center gap-3', className)}>
      {isSubPage && (
        <button
          type="button"
          onClick={handleBack}
          aria-label="Voltar para a página anterior"
          className={cn(
            'inline-flex items-center justify-center',
            'w-9 h-9 rounded-lg',
            'text-slate-400 hover:text-white',
            'hover:bg-white/10 active:bg-white/20',
            'transition-colors duration-[var(--mk-transition-fast)]',
            'focus-visible:outline-2 focus-visible:outline-offset-2',
          )}
          style={{ color: 'hsl(var(--mk-text-muted))' }}
        >
          <ArrowLeft className="w-5 h-5" aria-hidden="true" />
        </button>
      )}
      <h1
        className="text-xl font-bold text-white hidden sm:block"
        style={{ color: 'hsl(var(--mk-text-primary))' }}
      >
        {title}
      </h1>
    </div>
  );
}