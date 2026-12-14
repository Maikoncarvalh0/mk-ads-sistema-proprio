import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Smartphone, X, Download } from 'lucide-react';

export default function PWAInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isIOS, setIsIOS] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // Detectar iOS
    const iOS = /iPad|iPhone|iPod/.test(navigator.userAgent);
    setIsIOS(iOS);

    // Verificar se já está instalado
    const isInStandaloneMode = window.matchMedia('(display-mode: standalone)').matches;
    setIsInstalled(isInStandaloneMode);

    // Listener para o evento beforeinstallprompt
    const handleBeforeInstallPrompt = (e) => {
      e.preventDefault();
      setDeferredPrompt(e);
      
      // Verificar se o usuário já rejeitou a instalação antes
      const hasRejected = localStorage.getItem('pwa-install-rejected');
      if (!hasRejected && !isInStandaloneMode) {
        setTimeout(() => setShowPrompt(true), 3000); // Mostrar após 3 segundos
      }
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstall = async () => {
    if (!deferredPrompt) return;

    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    
    if (outcome === 'accepted') {
      console.log('PWA instalado');
      setIsInstalled(true);
    } else {
      localStorage.setItem('pwa-install-rejected', 'true');
    }
    
    setDeferredPrompt(null);
    setShowPrompt(false);
  };

  const handleDismiss = () => {
    setShowPrompt(false);
    localStorage.setItem('pwa-install-rejected', 'true');
  };

  if (isInstalled || !showPrompt) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 max-w-sm">
      <Card className="glass-effect border-white/15 bg-black/90 backdrop-blur-xl">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-white flex items-center gap-2 text-lg">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-r from-white/20 to-white/10 flex items-center justify-center">
                <Smartphone className="w-4 h-4 text-white" />
              </div>
              Instalar App
            </CardTitle>
            <Button
              variant="ghost"
              size="icon"
              onClick={handleDismiss}
              className="h-6 w-6 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <p className="text-slate-300 text-sm mb-4">
            {isIOS 
              ? 'Adicione à tela inicial para acesso rápido. Toque no botão de compartilhar e selecione "Adicionar à Tela de Início".'
              : 'Instale o MK ADS como aplicativo para acesso mais rápido e notificações.'
            }
          </p>
          {!isIOS && (
            <div className="flex gap-2">
              <Button
                onClick={handleInstall}
                className="bg-white hover:bg-white/90 text-black font-semibold flex-1"
              >
                <Download className="w-4 h-4 mr-2" />
                Instalar
              </Button>
              <Button
                variant="outline"
                onClick={handleDismiss}
                className="glass-effect border-white/20 text-white hover:bg-white/10"
              >
                Depois
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}