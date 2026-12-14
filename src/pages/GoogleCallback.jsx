import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import { CalendarIcon, CheckCircle, XCircle } from 'lucide-react';

export default function GoogleCallbackPage() {
  const [status, setStatus] = useState('processing');
  const navigate = useNavigate();

  useEffect(() => {
    const handleCallback = async () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const code = urlParams.get('code');
        const error = urlParams.get('error');

        if (error) {
          setStatus('error');
          setTimeout(() => navigate('/cronograma'), 3000);
          return;
        }

        if (!code) {
          setStatus('error');
          setTimeout(() => navigate('/cronograma'), 3000);
          return;
        }

        // Troca o código pelo token
        const response = await base44.functions.invoke('googleCalendarSync', {
          action: 'exchange_code',
          code: code
        });

        if (response.error) {
          throw new Error(response.error);
        }

        setStatus('success');
        setTimeout(() => {
          window.close(); // Fecha o popup se foi aberto como popup
          navigate('/cronograma');
        }, 2000);

      } catch (error) {
        console.error('Erro no callback:', error);
        setStatus('error');
        setTimeout(() => navigate('/cronograma'), 3000);
      }
    };

    handleCallback();
  }, [navigate]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 to-slate-800 p-4">
      <div className="glass-effect rounded-2xl p-8 max-w-md w-full text-center">
        {status === 'processing' && (
          <>
            <CalendarIcon className="w-16 h-16 mx-auto mb-4 text-white/50 animate-spin" />
            <h1 className="text-2xl font-bold text-white mb-2">Conectando...</h1>
            <p className="text-slate-400">Configurando integração com Google Calendar</p>
          </>
        )}

        {status === 'success' && (
          <>
            <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-400" />
            <h1 className="text-2xl font-bold text-white mb-2">Conectado com sucesso!</h1>
            <p className="text-slate-400">Redirecionando...</p>
          </>
        )}

        {status === 'error' && (
          <>
            <XCircle className="w-16 h-16 mx-auto mb-4 text-red-400" />
            <h1 className="text-2xl font-bold text-white mb-2">Erro na conexão</h1>
            <p className="text-slate-400">Tente novamente</p>
          </>
        )}
      </div>
    </div>
  );
}