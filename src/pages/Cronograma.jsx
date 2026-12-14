import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from 'react';
import { Event } from '@/entities/Event';
import { Client } from '@/entities/Client';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight, Plus, Filter, Clock, RefreshCw, Download, LogOut } from 'lucide-react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, addMonths, subMonths, isSameMonth, isToday, startOfWeek, endOfWeek, addDays } from 'date-fns';
import { parseLocalDate } from '@/utils';
import { ptBR } from 'date-fns/locale';
import EventModal from '../components/cronograma/EventModal';
import EventCard from '../components/cronograma/EventCard';
import ConfirmationModal from '../components/shared/ConfirmationModal';
import withAuth from '../components/auth/withAuth';
import PullToRefresh from '../components/mobile/PullToRefresh';
import { base44 } from '@/api/base44Client';

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

const eventTypeColors = {
  meeting:      'badge badge-white',
  deadline:     'badge badge-danger',
  call:         'badge badge-success',
  presentation: 'badge badge-white',
  recording:    'badge badge-warning',
  internal:     'badge badge-white',
  other:        'badge badge-white'
};

const eventTypeLabels = {
  meeting: 'Reunião',
  deadline: 'Prazo',
  call: 'Ligação',
  presentation: 'Apresentação',
  recording: 'Gravação',
  internal: 'Interno',
  other: 'Outro'
};

function CronogramaPage() {
  const [events, setEvents] = useState([]);
  const [clients, setClients] = useState([]);
  const [users, setUsers] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [eventToDelete, setEventToDelete] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [googleConnected, setGoogleConnected] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  useEffect(() => {
    fetchData();
    // Don't check connection on mount to avoid errors
  }, []);
  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo
  useLiveRefresh(["events", "clients"], () => fetchData(true));

  const checkGoogleConnection = async () => {
    try {
      const response = await base44.functions.invoke('googleCalendarSync', {
        action: 'check_connection'
      });
      setGoogleConnected(response.data.connected);
    } catch (error) {
      console.error('Erro ao verificar conexão:', error);
      setGoogleConnected(false);
    }
  };

  const handleGoogleConnect = async () => {
    try {
      const response = await base44.functions.invoke('googleCalendarSync', {
        action: 'get_auth_url'
      });
      
      if (response.data?.redirect_uri && response.data?.auth_url) {
        // Mostra a URL de callback para o usuário adicionar no Google Cloud Console
        alert(`🔧 IMPORTANTE: Configure no Google Cloud Console\n\nAdicione esta URL nas "URIs de redirecionamento autorizadas":\n\n${response.data.redirect_uri}\n\nCaminho: APIs e Serviços > Credenciais > Suas credenciais OAuth > URIs de redirecionamento autorizadas`);
        
        window.open(response.data.auth_url, '_blank', 'width=600,height=700');
      } else {
        alert('❌ Erro: Configure o secret BASE44_APP_URL no dashboard');
      }
    } catch (error) {
      console.error('Erro ao conectar:', error);
      alert('❌ Erro ao conectar. Verifique se os secrets estão configurados.');
    }
  };

  const handleGoogleDisconnect = async () => {
    try {
      await base44.functions.invoke('googleCalendarSync', {
        action: 'disconnect'
      });
      setGoogleConnected(false);
      alert('Desconectado do Google Calendar');
    } catch (error) {
      console.error('Erro ao desconectar:', error);
    }
  };

  const handleImportEvents = async () => {
    setIsSyncing(true);
    try {
      const response = await base44.functions.invoke('googleCalendarSync', {
        action: 'import_events'
      });
      alert(response.data.message);
      await fetchData();
    } catch (error) {
      console.error('Erro ao importar:', error);
      alert('❌ Erro ao importar eventos');
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSyncToGoogle = async (eventId) => {
    const event = events.find(e => e.id === eventId);
    if (!event) return;

    try {
      if (event.google_calendar_id) {
        // Update existing
        await base44.functions.invoke('googleCalendarSync', {
          action: 'update_event',
          event_data: event,
          google_event_id: event.google_calendar_id
        });
      } else {
        // Create new
        await base44.functions.invoke('googleCalendarSync', {
          action: 'create_event',
          event_data: event,
          event_id: event.id
        });
      }
      await fetchData();
      alert('✅ Sincronizado com Google Calendar!');
    } catch (error) {
      console.error('Erro ao sincronizar:', error);
      alert('❌ Erro ao sincronizar');
    }
  };

  const fetchData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [eventsData, clientsData, usersData] = await Promise.all([
        Event.list('-start_date'),
        Client.list(),
        User.list()
      ]);
      setEvents(eventsData);
      setClients(clientsData);
      setUsers(usersData);
    } catch (error) {
      console.error('Erro ao carregar dados:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const calendarDays = React.useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startingDayIndex = getDay(monthStart);
    
    const leadingEmptyDays = Array.from({ length: startingDayIndex }, (_, i) => ({ key: `empty-${i}`, isEmpty: true }));

    return [...leadingEmptyDays, ...days.map(d => ({ date: d, isEmpty: false }))];
  }, [currentMonth]);

  const eventsByDay = React.useMemo(() => {
    const grouped = {};
    events.forEach(event => {
      const day = format(parseLocalDate(event.start_date), 'yyyy-MM-dd');
      if (!grouped[day]) {
        grouped[day] = [];
      }
      grouped[day].push(event);
    });
    
    // Ordena eventos por horário dentro de cada dia
    Object.keys(grouped).forEach(day => {
      grouped[day].sort((a, b) => {
        const timeA = new Date(a.start_date).getTime();
        const timeB = new Date(b.start_date).getTime();
        return timeA - timeB;
      });
    });
    
    return grouped;
  }, [events]);

  const handleModalOpen = (event = null, day = null) => {
    setSelectedEvent(event);
    setSelectedDay(day);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedEvent(null);
    setSelectedDay(null);
  };

  const handleSaveEvent = async (eventData, syncToGoogle = false) => {
    try {
      let savedEvent;
      if (eventData.id) {
        await Event.update(eventData.id, eventData);
        savedEvent = eventData;
      } else {
        savedEvent = await Event.create(eventData);
      }
      
      // Sync to Google Calendar if requested and connected
      if (syncToGoogle && googleConnected) {
        await handleSyncToGoogle(savedEvent.id);
      }
      
      await fetchData();
    } catch (error) {
      console.error('Erro ao salvar evento:', error);
      throw error;
    }
  };

  const handleDeleteClick = (eventId) => {
    setEventToDelete(eventId);
    setIsModalOpen(false);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (eventToDelete) {
      try {
        const eventExists = events.find(e => e.id === eventToDelete);
        
        if (eventExists) {
          // Delete from Google Calendar if synced
          if (eventExists.google_calendar_id && googleConnected) {
            try {
              await base44.functions.invoke('googleCalendarSync', {
                action: 'delete_event',
                google_event_id: eventExists.google_calendar_id
              });
            } catch (gcalError) {
              console.error('Erro ao deletar do Google Calendar:', gcalError);
            }
          }
          
          await Event.delete(eventToDelete);
        }
        
        setEvents(prevEvents => prevEvents.filter(e => e.id !== eventToDelete));
        await fetchData();
      } catch (error) {
        console.error('Erro ao deletar evento:', error);
        
        if (error.response?.status === 404) {
          setEvents(prevEvents => prevEvents.filter(e => e.id !== eventToDelete));
        }
      } finally {
        setEventToDelete(null);
        setIsDeleteModalOpen(false);
      }
    }
  };

  const getClientById = (clientId) => {
    return clients.find(c => c.id === clientId);
  };

  if (isLoading) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <div style={{ height: 60, borderRadius: 14 }} className="shimmer-loading" />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
          {[...Array(21)].map((_, i) => <div key={i} style={{ height: 120, borderRadius: 10 }} className="shimmer-loading" />)}
        </div>
      </div>
    );
  }


  return (
    <PullToRefresh onRefresh={fetchData}>
    <div className="p-4 md:p-8 text-white flex flex-col min-h-full">
      <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <h2 className="text-2xl font-bold text-white capitalize">
            {format(currentMonth, 'MMMM yyyy', { locale: ptBR })}
          </h2>
          <div className="flex gap-1">
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(subMonths(currentMonth, 1))} className="glass-effect border-white/20 hover:bg-white/10">
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button variant="outline" size="icon" onClick={() => setCurrentMonth(addMonths(currentMonth, 1))} className="glass-effect border-white/20 hover:bg-white/10">
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          
          <button onClick={() => handleModalOpen(null, new Date())} className="glass-btn-primary" style={{ gap: 7 }}>
            <Plus size={15} />
            Novo Evento
          </button>
        </div>
      </div>

      <div className="flex-grow grid grid-cols-7 gap-1">
        {weekDays.map(day => (
          <div key={day} className="text-center font-semibold text-slate-400 text-sm py-2 border-b border-white/10">{day}</div>
        ))}
        
        {calendarDays.map((day, index) => (
          <div 
            key={day.key || format(day.date, 'yyyy-MM-dd')}
            className="glass-effect rounded-lg p-2 flex flex-col min-h-[120px] hover:bg-white/5 transition-colors"
          >
            {!day.isEmpty && (
              <>
                <div className="flex items-center justify-between mb-2">
                  <span className={`text-sm font-semibold ${isToday(day.date) ? 'text-white ring-1 ring-white/40 rounded-full w-6 h-6 flex items-center justify-center' : 'text-white/70'}`}>
                    {format(day.date, 'd')}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="w-6 h-6 opacity-0 hover:opacity-100 transition-opacity hover:bg-white/10 text-white/60"
                    onClick={() => handleModalOpen(null, day.date)}
                  >
                    <Plus className="w-3 h-3" />
                  </Button>
                </div>
                <div className="space-y-1 flex-grow overflow-y-auto">
                  {(eventsByDay[format(day.date, 'yyyy-MM-dd')] || []).map(event => (
                    <EventCard 
                      key={event.id} 
                      event={event} 
                      client={getClientById(event.client_id)}
                      onClick={() => handleModalOpen(event)} 
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      
      <EventModal 
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSave={handleSaveEvent}
        onDelete={handleDeleteClick}
        event={selectedEvent}
        clients={clients}
        users={users}
        day={selectedDay}
        googleConnected={googleConnected}
        onSyncToGoogle={handleSyncToGoogle}
      />
      
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Excluir Evento"
        description="Tem certeza que deseja excluir este evento? Esta ação não pode ser desfeita."
      />
    </div>
    </PullToRefresh>
  );
}

export default withAuth(CronogramaPage);