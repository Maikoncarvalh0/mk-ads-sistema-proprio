import React, { useEffect, useState } from 'react';
import { User } from '@/entities/User';
import { Shield } from 'lucide-react';

// Define os emails e suas permissões
const USER_PERMISSIONS = {
  'acessomkads@gmail.com': {
    role: 'employee',
    canViewFinancials: false,
    canViewRevenue: false,
    canViewPackagePrices: false,
    canViewClientFinancials: false,
    canViewClientContacts: false, // Nova permissão para contatos
    canAccessFinance: false,
    canAccessBudgetGenerator: false,
    canResetSystem: false, // Nova permissão para resetar sistema
    canViewTasks: true, // Pode ver tarefas
    canViewReports: true, // Pode ver relatórios
    blockedPages: ['Finance', 'GeradorOrcamento']
  },
  // gfelpsdsn@gmail.com agora tem acesso total (mesmas permissões de admin)
  // Outros usuários (admins) têm acesso completo
  default: {
    role: 'admin',
    canViewFinancials: true,
    canViewRevenue: true,
    canViewPackagePrices: true,
    canViewClientFinancials: true,
    canViewClientContacts: true,
    canAccessFinance: true,
    canAccessBudgetGenerator: true,
    canResetSystem: true,
    canViewTasks: true,
    canViewReports: true,
    blockedPages: []
  }
};

export const useUserPermissions = () => {
  const [permissions, setPermissions] = useState(null);
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadUserPermissions = async () => {
      try {
        const currentUser = await User.me();
        setUser(currentUser);
        
        const userPermissions = USER_PERMISSIONS[currentUser.email] || USER_PERMISSIONS.default;
        setPermissions(userPermissions);
      } catch (error) {
        console.error('Erro ao carregar permissões:', error);
        setPermissions(USER_PERMISSIONS.default);
      } finally {
        setIsLoading(false);
      }
    };

    loadUserPermissions();
  }, []);

  return { permissions, user, isLoading };
};

export const withPagePermissions = (WrappedComponent, requiredPermissions = []) => {
  return (props) => {
    const { permissions, isLoading } = useUserPermissions();

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-screen w-full">
          <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-[#C5CBD6]"></div>
        </div>
      );
    }

    // Verifica se a página atual está bloqueada
    const currentPage = window.location.pathname.split('/').pop() || 'Dashboard';
    
    if (permissions && permissions.blockedPages.includes(currentPage)) {
      return (
        <div className="flex flex-col items-center justify-center h-screen w-full text-white text-center p-8">
          <div className="glass-effect p-10 rounded-2xl">
            <Shield className="w-16 h-16 text-red-400 mx-auto mb-4" />
            <h1 className="text-3xl font-bold mb-3">Acesso Restrito</h1>
            <p className="text-slate-400 mb-4">Você não tem permissão para acessar esta área.</p>
            <p className="text-sm text-slate-500">Entre em contato com o administrador se precisar de acesso.</p>
          </div>
        </div>
      );
    }

    return <WrappedComponent {...props} permissions={permissions} />;
  };
};

export default useUserPermissions;