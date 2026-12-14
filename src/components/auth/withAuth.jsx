import React, { useEffect, useState } from 'react';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { LogIn } from 'lucide-react';

const withAuth = (WrappedComponent) => {
  return (props) => {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
      const checkAuth = async () => {
        try {
          await User.me();
          setIsAuthenticated(true);
        } catch (error) {
          setIsAuthenticated(false);
        } finally {
          setIsLoading(false);
        }
      };
      checkAuth();
    }, []);

    if (isLoading) {
      return (
        <div className="flex items-center justify-center h-screen w-full">
          <div className="w-16 h-16 border-4 border-dashed rounded-full animate-spin border-[#C5CBD6]"></div>
        </div>
      );
    }

    if (!isAuthenticated) {
      return (
        <div className="flex flex-col items-center justify-center h-screen w-full text-white text-center p-8">
            <div className="glass-effect p-10 rounded-2xl">
                <h1 className="text-3xl font-bold mb-3">Acesso Negado</h1>
                <p className="text-slate-400 mb-8">Você precisa estar logado para acessar o sistema.</p>
                <Button 
                    onClick={() => User.login()} 
                    className="bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold glow-effect text-lg px-8 py-6"
                >
                    <LogIn className="w-5 h-5 mr-3" />
                    Fazer Login
                </Button>
            </div>
        </div>
      );
    }

    return <WrappedComponent {...props} />;
  };
};

export default withAuth;