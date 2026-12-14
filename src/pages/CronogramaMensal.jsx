import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from 'react';
import { MonthlySchedule } from '@/entities/MonthlySchedule';
import { Client } from '@/entities/Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { 
  Calendar as CalendarIcon, 
  ChevronLeft, 
  ChevronRight, 
  Plus, 
  FileText,
  Settings,
  Copy,
  Check,
  Printer,
  Image,
  Video,
  Film,
  Layers
} from 'lucide-react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, addMonths, subMonths, isToday } from 'date-fns';
import { ptBR } from 'date-fns/locale';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { base44 } from '@/api/base44Client';
import withAuth from '../components/auth/withAuth';

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const contentTypeIcons = {
  post: Image,
  story: Film,
  reel: Video,
  carrossel: Layers,
  video: Video
};

const contentTypeStyles = {
  post:      { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.60)', border: '1px solid rgba(255,255,255,0.10)' },
  story:     { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.50)', border: '1px solid rgba(255,255,255,0.08)' },
  reel:      { background: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.65)', border: '1px solid rgba(255,255,255,0.12)' },
  carrossel: { background: 'rgba(255,255,255,0.05)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.09)' },
  video:     { background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.60)', border: '1px solid rgba(255,255,255,0.11)' }
};

const statusStyles = {
  planejado: { background: 'rgba(255,255,255,0.04)', color: 'rgba(255,255,255,0.40)', border: '1px solid rgba(255,255,255,0.08)' },
  producao:  { background: 'rgba(253,224,71,0.06)',  color: 'rgba(253,224,71,0.70)',  border: '1px solid rgba(253,224,71,0.14)'  },
  aprovacao: { background: 'rgba(253,224,71,0.08)',  color: 'rgba(253,224,71,0.80)',  border: '1px solid rgba(253,224,71,0.18)'  },
  agendado:  { background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.55)', border: '1px solid rgba(255,255,255,0.10)' },
  publicado: { background: 'rgba(134,239,172,0.06)', color: 'rgba(134,239,172,0.70)', border: '1px solid rgba(134,239,172,0.14)'}
};

function CronogramaMensalPage() {
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState(null);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [schedule, setSchedule] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [isContentModalOpen, setIsContentModalOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState(null);
  const [newContent, setNewContent] = useState({
    type: 'post',
    platform: 'instagram',
    title: '',
    description: '',
    time: '10:00',
    status: 'planejado'
  });
  const [config, setConfig] = useState({
    posts_per_week: 3,
    stories_per_week: 5,
    reels_per_week: 2,
    preferred_days: ['seg', 'qua', 'sex'],
    preferred_time: '10:00'
  });
  const [report, setReport] = useState('');
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (selectedClient) {
      loadSchedule();
    }
  }, [selectedClient, currentMonth]);
  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo
  useLiveRefresh(["monthly_schedules", "clients"], () => loadSchedule(true));

  const loadClients = async () => {
    try {
      const clientsData = await Client.filter({ status: 'active' });
      setClients(clientsData);
    } catch (error) {
      console.error('Erro ao carregar clientes:', error);
    }
  };

  const loadSchedule = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const monthRef = format(currentMonth, 'yyyy-MM');
      const schedules = await MonthlySchedule.filter({
        client_id: selectedClient,
        month_reference: monthRef
      });

      if (schedules.length > 0) {
        setSchedule(schedules[0]);
        setConfig(schedules[0].schedule_config || config);
      } else {
        setSchedule(null);
      }
    } catch (error) {
      console.error('Erro ao carregar cronograma:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const saveConfig = async () => {
    try {
      const monthRef = format(currentMonth, 'yyyy-MM');
      
      if (schedule) {
        await MonthlySchedule.update(schedule.id, {
          schedule_config: config
        });
      } else {
        const newSchedule = await MonthlySchedule.create({
          client_id: selectedClient,
          month_reference: monthRef,
          schedule_config: config,
          daily_content: {}
        });
        setSchedule(newSchedule);
      }
      
      setIsConfigOpen(false);
      await loadSchedule();
    } catch (error) {
      console.error('Erro ao salvar configuração:', error);
      alert('Erro ao salvar configuração');
    }
  };

  const addContent = async () => {
    if (!newContent.title.trim()) {
      alert('O título é obrigatório!');
      return;
    }

    try {
      const dayKey = format(selectedDay, 'yyyy-MM-dd');
      const updatedDailyContent = {
        ...(schedule?.daily_content || {}),
        [dayKey]: [
          ...(schedule?.daily_content?.[dayKey] || []),
          newContent
        ]
      };

      if (schedule) {
        await MonthlySchedule.update(schedule.id, {
          daily_content: updatedDailyContent
        });
      } else {
        const monthRef = format(currentMonth, 'yyyy-MM');
        const newSchedule = await MonthlySchedule.create({
          client_id: selectedClient,
          month_reference: monthRef,
          schedule_config: config,
          daily_content: updatedDailyContent
        });
        setSchedule(newSchedule);
      }

      setNewContent({
        type: 'post',
        platform: 'instagram',
        title: '',
        description: '',
        time: '10:00',
        status: 'planejado'
      });
      setIsContentModalOpen(false);
      await loadSchedule();
    } catch (error) {
      console.error('Erro ao adicionar conteúdo:', error);
      alert('Erro ao adicionar conteúdo');
    }
  };

  const removeContent = async (dayKey, contentIndex) => {
    try {
      const updatedDailyContent = { ...(schedule?.daily_content || {}) };
      updatedDailyContent[dayKey] = updatedDailyContent[dayKey].filter((_, idx) => idx !== contentIndex);
      
      if (updatedDailyContent[dayKey].length === 0) {
        delete updatedDailyContent[dayKey];
      }

      await MonthlySchedule.update(schedule.id, {
        daily_content: updatedDailyContent
      });

      await loadSchedule();
    } catch (error) {
      console.error('Erro ao remover conteúdo:', error);
    }
  };

  const generateReport = async () => {
    if (!selectedClient || !schedule) {
      alert('Selecione um cliente e crie um cronograma primeiro');
      return;
    }

    setIsGeneratingReport(true);
    try {
      const client = clients.find(c => c.id === selectedClient);
      const monthName = format(currentMonth, 'MMMM yyyy', { locale: ptBR });

      // Preparar dados do cronograma
      const dailyContent = schedule.daily_content || {};
      const totalDays = Object.keys(dailyContent).length;
      
      let contentByType = {
        post: 0,
        story: 0,
        reel: 0,
        carrossel: 0,
        video: 0
      };

      let contentByPlatform = {
        instagram: 0,
        facebook: 0,
        tiktok: 0,
        linkedin: 0
      };

      let contentDetails = '';

      Object.entries(dailyContent).sort().forEach(([date, contents]) => {
        const dateFormatted = format(new Date(date), "dd/MM/yyyy (EEEE)", { locale: ptBR });
        contentDetails += `\n${dateFormatted}:\n`;
        
        contents.forEach(content => {
          contentByType[content.type] = (contentByType[content.type] || 0) + 1;
          contentByPlatform[content.platform] = (contentByPlatform[content.platform] || 0) + 1;
          
          contentDetails += `  - ${content.title} (${content.type} - ${content.platform}) às ${content.time}\n`;
          if (content.description) {
            contentDetails += `    ${content.description}\n`;
          }
        });
      });

      const prompt = `PROMPT — RELATÓRIO DE CRONOGRAMA MENSAL DE CONTEÚDO

PAPEL
Você é o gerador oficial de relatórios de cronograma mensal da MK ADS. Sua função é criar um relatório profissional, detalhado e bem formatado do planejamento de conteúdo mensal para apresentação ao cliente.

FORMATAÇÃO
- Estruture a resposta de forma clara e profissional
- Use seções bem definidas: Cabeçalho, Resumo Executivo, Distribuição de Conteúdo, Planejamento Detalhado, Recomendações
- Inclua métricas e estatísticas relevantes
- Mantenha tom profissional e consultivo

----------------------------------------------------------------------
DADOS DO CLIENTE E PERÍODO
----------------------------------------------------------------------
Cliente: ${client.company || client.name}
Período: ${monthName}
Total de dias com publicações: ${totalDays}

CONFIGURAÇÃO DO CRONOGRAMA:
- Posts por semana: ${config.posts_per_week}
- Stories por semana: ${config.stories_per_week}
- Reels por semana: ${config.reels_per_week}
- Dias preferenciais: ${config.preferred_days.join(', ')}
- Horário preferencial: ${config.preferred_time}

DISTRIBUIÇÃO POR TIPO DE CONTEÚDO:
${Object.entries(contentByType).map(([type, count]) => `- ${type}: ${count}`).join('\n')}

DISTRIBUIÇÃO POR PLATAFORMA:
${Object.entries(contentByPlatform).map(([platform, count]) => `- ${platform}: ${count}`).join('\n')}

PLANEJAMENTO DETALHADO DO MÊS:
${contentDetails}

OBSERVAÇÕES:
${schedule.notes || 'Nenhuma observação adicional'}

----------------------------------------------------------------------
ESTRUTURA DO RELATÓRIO
----------------------------------------------------------------------
1) CABEÇALHO
   - Nome do cliente, período, data de geração

2) RESUMO EXECUTIVO
   - Overview do planejamento mensal
   - Total de publicações programadas
   - Distribuição semanal estimada
   - Plataformas utilizadas

3) DISTRIBUIÇÃO DE CONTEÚDO
   - Breakdown por tipo de conteúdo
   - Breakdown por plataforma
   - Frequência de publicações

4) PLANEJAMENTO DETALHADO
   - Cronograma dia a dia
   - Descrição de cada publicação
   - Horários programados

5) RECOMENDAÇÕES E OBSERVAÇÕES
   - Sugestões de melhoria
   - Pontos de atenção
   - Próximos passos

Gere um relatório completo, profissional e bem estruturado.`;

      const response = await base44.integrations.Core.InvokeLLM({ prompt });
      setReport(response);
    } catch (error) {
      console.error('Erro ao gerar relatório:', error);
      alert('Erro ao gerar relatório');
    } finally {
      setIsGeneratingReport(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(report);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.error('Erro ao copiar:', error);
    }
  };

  const handlePrint = () => {
    if (!report) return;

    const client = clients.find(c => c.id === selectedClient);
    const monthName = format(currentMonth, 'MMMM yyyy', { locale: ptBR });

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <html>
      <head>
        <title>Cronograma Mensal - ${client?.company || client?.name}</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap');
          
          * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
          }
          
          body { 
            font-family: 'Inter', sans-serif;
            line-height: 1.6;
            color: #1f2937;
            padding: 40px;
          }
          
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding-bottom: 30px;
            border-bottom: 2px solid #f3f4f6;
            margin-bottom: 40px;
          }
          
          .logo { height: 50px; }
          
          .header-info { text-align: right; }
          
          .document-title {
            font-size: 24px;
            font-weight: 700;
            color: #111827;
          }
          
          .timestamp {
            font-size: 14px;
            color: #6b7280;
            margin-top: 4px;
          }
          
          .content {
            font-size: 15px;
            line-height: 1.7;
            white-space: pre-wrap;
            word-wrap: break-word;
            color: #374151;
          }
          
          @media print {
            body { padding: 20px; }
          }
        </style>
      </head>
      <body>
        <div class="header">
          <img class="logo" src="${window.location.origin}/logo-mk-preta.svg" alt="MK ADS" />
          <div class="header-info">
            <h1 class="document-title">Cronograma Mensal - ${client?.company || client?.name}</h1>
            <p class="timestamp">${monthName}</p>
          </div>
        </div>
        <div class="content">${report}</div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
      printWindow.close();
    }, 250);
  };

  const calendarDays = React.useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startingDayIndex = getDay(monthStart);
    
    const leadingEmptyDays = Array.from({ length: startingDayIndex }, (_, i) => ({ 
      key: `empty-${i}`, 
      isEmpty: true 
    }));

    return [...leadingEmptyDays, ...days.map(d => ({ date: d, isEmpty: false }))];
  }, [currentMonth]);

  const getClientName = () => {
    const client = clients.find(c => c.id === selectedClient);
    return client?.company || client?.name || '';
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ height: 60, borderRadius: 14 }} className="shimmer-loading" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 6 }}>
          {[...Array(21)].map((_, i) => <div key={i} style={{ height: 100, borderRadius: 10 }} className="shimmer-loading" />)}
        </div>
      </div>
    );
  }


  return (
    <div className="p-4 md:p-8 text-white">
      <div className="mb-6">
        <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff', display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
          <CalendarIcon size={22} style={{ color: 'rgba(255,255,255,0.50)' }} />
          Cronograma Mensal de Conteúdo
        </h1>
        <p className="text-slate-400">Planeje e organize o conteúdo mensal dos seus clientes</p>
      </div>

      {/* Seleção de Cliente e Mês */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card className="glass-effect border-white/10">
          <CardContent className="pt-6">
            <Label className="text-white mb-2 block">Cliente</Label>
            <Select value={selectedClient} onValueChange={setSelectedClient}>
              <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                <SelectValue placeholder="Selecione um cliente" />
              </SelectTrigger>
              <SelectContent className="glass-effect border-white/20 bg-black/80">
                {clients.map(client => (
                  <SelectItem key={client.id} value={client.id} className="text-white hover:bg-white/10">
                    {client.company || client.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        <Card className="glass-effect border-white/10">
          <CardContent className="pt-6">
            <Label className="text-white mb-2 block">Período</Label>
            <div className="flex items-center gap-2">
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setCurrentMonth(subMonths(currentMonth, 1))}
                className="glass-effect border-white/20 hover:bg-white/10"
              >
                <ChevronLeft className="w-4 h-4" />
              </Button>
              <div className="flex-1 text-center text-white font-semibold capitalize">
                {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
              </div>
              <Button 
                variant="outline" 
                size="icon"
                onClick={() => setCurrentMonth(addMonths(currentMonth, 1))}
                className="glass-effect border-white/20 hover:bg-white/10"
              >
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-effect border-white/10">
          <CardContent className="pt-6 flex gap-2">
            <Button 
              onClick={() => setIsConfigOpen(true)}
              disabled={!selectedClient}
              variant="outline"
              className="flex-1 glass-effect border-white/20 text-white hover:bg-white/10"
            >
              <Settings className="w-4 h-4 mr-2" />
              Configurar
            </Button>
            <Button
              onClick={generateReport}
              disabled={!selectedClient || !schedule || isGeneratingReport}
              className="glass-btn-primary flex-1"
              style={{ gap: 7, justifyContent: 'center' }}
            >
              {isGeneratingReport ? (
                <>
                  <CalendarIcon className="w-4 h-4 mr-2 animate-spin" />
                  Gerando...
                </>
              ) : (
                <>
                  <FileText className="w-4 h-4 mr-2" />
                  Relatório
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      </div>

      {selectedClient ? (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Calendário */}
          <Card className="glass-effect border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Calendário de Conteúdo</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-7 gap-1">
                {weekDays.map(day => (
                  <div key={day} className="text-center text-xs font-semibold text-slate-400 py-2">
                    {day}
                  </div>
                ))}
                
                {calendarDays.map((day, index) => (
                  <div
                    key={day.key || format(day.date, 'yyyy-MM-dd')}
                    className={`min-h-[100px] p-2 rounded-lg glass-effect ${
                      !day.isEmpty ? 'hover:bg-white/5 cursor-pointer' : ''
                    } ${isToday(day.date) ? 'ring-1 ring-white/30' : ''}`}
                    onClick={() => {
                      if (!day.isEmpty) {
                        setSelectedDay(day.date);
                        setIsContentModalOpen(true);
                      }
                    }}
                  >
                    {!day.isEmpty && (
                      <>
                        <div className="text-sm font-semibold text-white mb-2">
                          {format(day.date, 'd')}
                        </div>
                        <div className="space-y-1">
                          {(schedule?.daily_content?.[format(day.date, 'yyyy-MM-dd')] || []).map((content, idx) => {
                            const Icon = contentTypeIcons[content.type] || Image;
                            return (
                              <div
                                key={idx}
                                style={{ ...contentTypeStyles[content.type] || contentTypeStyles.post, fontSize: '0.6875rem', padding: '2px 5px', borderRadius: 5, display: 'flex', alignItems: 'center', gap: 4 }}
                              >
                                <Icon className="w-3 h-3 flex-shrink-0" />
                                <span className="truncate flex-1">{content.title}</span>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Relatório */}
          <Card className="glass-effect border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                Relatório Mensal
                {report && (
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handlePrint}
                      className="glass-effect border-white/20 text-white hover:bg-white/10"
                    >
                      <Printer className="w-4 h-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopy}
                      className="glass-effect border-white/20 text-white hover:bg-white/10"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {report ? (
                <div className="glass-effect border-white/10 p-4 rounded-lg bg-black/20 h-[600px] overflow-y-auto">
                  <pre className="whitespace-pre-wrap text-slate-300 text-sm leading-relaxed">
                    {report}
                  </pre>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center h-[600px] text-slate-500">
                  <FileText className="w-16 h-16 mb-4 opacity-50" />
                  <p className="text-center">
                    Configure o cronograma e clique em "Relatório" para gerar o documento.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      ) : (
        <Card className="glass-effect border-white/10">
          <CardContent className="py-20">
            <div className="text-center text-slate-400">
              <CalendarIcon className="w-16 h-16 mx-auto mb-4 opacity-50" />
              <p className="text-lg">Selecione um cliente para começar</p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Modal de Configuração */}
      <Dialog open={isConfigOpen} onOpenChange={setIsConfigOpen}>
        <DialogContent className="glass-effect border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">Configuração do Cronograma</DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4 py-4">
            <div className="grid grid-cols-3 gap-4">
              <div>
                <Label className="text-white">Posts/semana</Label>
                <Input
                  type="number"
                  min="0"
                  value={config.posts_per_week}
                  onChange={(e) => setConfig(prev => ({ ...prev, posts_per_week: parseInt(e.target.value) || 0 }))}
                  className="glass-effect border-white/20 text-white bg-black/20"
                />
              </div>
              <div>
                <Label className="text-white">Stories/semana</Label>
                <Input
                  type="number"
                  min="0"
                  value={config.stories_per_week}
                  onChange={(e) => setConfig(prev => ({ ...prev, stories_per_week: parseInt(e.target.value) || 0 }))}
                  className="glass-effect border-white/20 text-white bg-black/20"
                />
              </div>
              <div>
                <Label className="text-white">Reels/semana</Label>
                <Input
                  type="number"
                  min="0"
                  value={config.reels_per_week}
                  onChange={(e) => setConfig(prev => ({ ...prev, reels_per_week: parseInt(e.target.value) || 0 }))}
                  className="glass-effect border-white/20 text-white bg-black/20"
                />
              </div>
            </div>

            <div>
              <Label className="text-white">Horário Preferencial</Label>
              <Input
                type="time"
                value={config.preferred_time}
                onChange={(e) => setConfig(prev => ({ ...prev, preferred_time: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20"
              />
            </div>

            <div>
              <Label className="text-white mb-2 block">Dias Preferenciais</Label>
              <div className="flex flex-wrap gap-2">
                {['seg', 'ter', 'qua', 'qui', 'sex', 'sab', 'dom'].map(day => (
                  <Button
                    key={day}
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      const currentDays = config.preferred_days || [];
                      const newDays = currentDays.includes(day)
                        ? currentDays.filter(d => d !== day)
                        : [...currentDays, day];
                      setConfig(prev => ({ ...prev, preferred_days: newDays }));
                    }}
                    className={`${
                      config.preferred_days?.includes(day)
                        ? 'glass-btn-primary'
                        : 'glass-btn'
                    }`}
                  >
                    {day}
                  </Button>
                ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsConfigOpen(false)}
              className="glass-effect border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={saveConfig}
              className="glass-btn-primary"
            >
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal de Adicionar Conteúdo */}
      <Dialog open={isContentModalOpen} onOpenChange={setIsContentModalOpen}>
        <DialogContent className="glass-effect border-white/10 text-white">
          <DialogHeader>
            <DialogTitle className="text-white">
              Adicionar Conteúdo - {selectedDay && format(selectedDay, "dd/MM/yyyy", { locale: ptBR })}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Tipo</Label>
                <Select value={newContent.type} onValueChange={(v) => setNewContent(prev => ({ ...prev, type: v }))}>
                  <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80">
                    <SelectItem value="post" className="text-white">Post</SelectItem>
                    <SelectItem value="story" className="text-white">Story</SelectItem>
                    <SelectItem value="reel" className="text-white">Reel</SelectItem>
                    <SelectItem value="carrossel" className="text-white">Carrossel</SelectItem>
                    <SelectItem value="video" className="text-white">Vídeo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-white">Plataforma</Label>
                <Select value={newContent.platform} onValueChange={(v) => setNewContent(prev => ({ ...prev, platform: v }))}>
                  <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80">
                    <SelectItem value="instagram" className="text-white">Instagram</SelectItem>
                    <SelectItem value="facebook" className="text-white">Facebook</SelectItem>
                    <SelectItem value="tiktok" className="text-white">TikTok</SelectItem>
                    <SelectItem value="linkedin" className="text-white">LinkedIn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label className="text-white">Título *</Label>
              <Input
                value={newContent.title}
                onChange={(e) => setNewContent(prev => ({ ...prev, title: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20"
                placeholder="Ex: Post institucional"
              />
            </div>

            <div>
              <Label className="text-white">Descrição</Label>
              <Textarea
                value={newContent.description}
                onChange={(e) => setNewContent(prev => ({ ...prev, description: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20"
                placeholder="Detalhes do conteúdo..."
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label className="text-white">Horário</Label>
                <Input
                  type="time"
                  value={newContent.time}
                  onChange={(e) => setNewContent(prev => ({ ...prev, time: e.target.value }))}
                  className="glass-effect border-white/20 text-white bg-black/20"
                />
              </div>

              <div>
                <Label className="text-white">Status</Label>
                <Select value={newContent.status} onValueChange={(v) => setNewContent(prev => ({ ...prev, status: v }))}>
                  <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80">
                    <SelectItem value="planejado" className="text-white">Planejado</SelectItem>
                    <SelectItem value="producao" className="text-white">Em Produção</SelectItem>
                    <SelectItem value="aprovacao" className="text-white">Aprovação</SelectItem>
                    <SelectItem value="agendado" className="text-white">Agendado</SelectItem>
                    <SelectItem value="publicado" className="text-white">Publicado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Lista de conteúdos existentes no dia */}
            {selectedDay && schedule?.daily_content?.[format(selectedDay, 'yyyy-MM-dd')]?.length > 0 && (
              <div className="border-t border-white/10 pt-4">
                <Label className="text-white mb-2 block">Conteúdos Agendados</Label>
                <div className="space-y-2">
                  {schedule.daily_content[format(selectedDay, 'yyyy-MM-dd')].map((content, idx) => (
                    <div key={idx} className="flex items-center justify-between glass-effect p-2 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span style={{ ...(statusStyles[content.status] || statusStyles.planejado), padding: '2px 8px', borderRadius: 99, fontSize: '0.6875rem', fontWeight: 600 }}>
                          {content.type}
                        </span>
                        <span className="text-sm text-white">{content.title}</span>
                        <span className="text-xs text-slate-400">{content.time}</span>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeContent(format(selectedDay, 'yyyy-MM-dd'), idx)}
                        className="text-red-400 hover:bg-red-500/20"
                      >
                        ×
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setIsContentModalOpen(false);
                setNewContent({
                  type: 'post',
                  platform: 'instagram',
                  title: '',
                  description: '',
                  time: '10:00',
                  status: 'planejado'
                });
              }}
              className="glass-effect border-white/20 text-white hover:bg-white/10"
            >
              Cancelar
            </Button>
            <Button
              onClick={addContent}
              className="glass-btn-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default withAuth(CronogramaMensalPage);