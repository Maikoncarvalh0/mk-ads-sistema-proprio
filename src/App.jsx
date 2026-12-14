import './App.css'
import { Toaster } from "@/components/ui/toaster"
import { QueryClientProvider } from '@tanstack/react-query'
import { queryClientInstance } from '@/lib/query-client'
import NavigationTracker from '@/lib/NavigationTracker'
import { pagesConfig } from './pages.config'
import { BrowserRouter as Router, Route, Routes } from 'react-router-dom';
import PageNotFound from './lib/PageNotFound';
import { AuthProvider, useAuth } from '@/lib/AuthContext';
import UserNotRegisteredError from '@/components/UserNotRegisteredError';
import OAuthConsent from './pages/OAuthConsent';
import Login from './pages/Login';
import { Suspense } from 'react';

const PageLoader = () => (
  <div className="fixed inset-0 flex items-center justify-center bg-black/60">
    <div className="w-8 h-8 border-4 border-white/40 border-t-transparent rounded-full animate-spin"></div>
  </div>
);

const { Pages, Layout, mainPage } = pagesConfig;
const mainPageKey = mainPage ?? Object.keys(Pages)[0];
const MainPage = mainPageKey ? Pages[mainPageKey] : <></>;

const LayoutWrapper = ({ children, currentPageName }) => Layout ?
  <Layout currentPageName={currentPageName}>{children}</Layout>
  : <>{children}</>;

const AuthenticatedApp = () => {
  const { isLoadingAuth, isLoadingPublicSettings, authError, isAuthenticated, navigateToLogin, user, logout } = useAuth();

  // Show loading spinner while checking app public settings or auth
  if (isLoadingPublicSettings || isLoadingAuth) {
    return (
      <div className="fixed inset-0 flex items-center justify-center">
        <div className="w-8 h-8 border-4 border-slate-200 border-t-slate-800 rounded-full animate-spin"></div>
      </div>
    );
  }

  // Handle authentication errors
  if (authError) {
    if (authError.type === 'user_not_registered') {
      return <UserNotRegisteredError />;
    } else if (authError.type === 'auth_required') {
      // Redirect to login automatically
      navigateToLogin();
      return null;
    }
  }

  // Conta criada com e-mail de fora da equipe: sem acesso até um admin aprovar
  if (user?.role === 'pending') {
    return (
      <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center', background: '#0B0B0D' }}>
        <div style={{ maxWidth: 380 }}>
          <img src="/logo-mk-prata.svg" alt="MK Ads" style={{ width: 80, margin: '0 auto 28px' }} />
          <h1 style={{ fontFamily: 'Montserrat, sans-serif', fontSize: 24, fontWeight: 700, color: '#fff', marginBottom: 10 }}>Aguardando aprovação</h1>
          <p style={{ color: 'rgba(232,236,244,0.6)', fontSize: 14, lineHeight: 1.6 }}>Sua conta ({user.email}) foi criada, mas ainda não foi liberada pela equipe MK Ads.</p>
          <button onClick={() => logout()} style={{ marginTop: 24, background: 'none', border: '1px solid rgba(197,203,214,0.2)', color: '#E8ECF4', borderRadius: 10, padding: '10px 18px', cursor: 'pointer' }}>Sair</button>
        </div>
      </div>
    );
  }

  // Render the main app
  return (
    <Routes>
      <Route path="/" element={
        <LayoutWrapper currentPageName={mainPageKey}>
            <Suspense fallback={<PageLoader />}>
              <MainPage />
            </Suspense>
        </LayoutWrapper>
      } />
      {Object.entries(Pages).map(([path, Page]) => (
        <Route
          key={path}
          path={`/${path}`}
          element={
            <LayoutWrapper currentPageName={path}>
                <Suspense fallback={<PageLoader />}>
                  <Page />
                </Suspense>
            </LayoutWrapper>
          }
        />
      ))}
      <Route path="*" element={<PageNotFound />} />
    </Routes>
  );
};


function App() {

  return (
    <AuthProvider>
      <QueryClientProvider client={queryClientInstance}>
        <Router>
          <NavigationTracker />
          {window.location.pathname.replace(/\/+$/, "") === "/login" ? (
            <Login />
          ) : window.location.pathname.replace(/\/+$/, "") === "/oauth/consent" ? (
            <OAuthConsent />
          ) : (
            <AuthenticatedApp />
          )}
        </Router>
        <Toaster />
      </QueryClientProvider>
    </AuthProvider>
  )
}

export default App