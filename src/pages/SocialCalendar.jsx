import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect, useMemo } from 'react';
import { SocialMediaPost } from '@/entities/SocialMediaPost';
import { Client } from '@/entities/Client';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from '@/components/ui/badge';
import { Plus, ChevronLeft, ChevronRight, Calendar, Filter } from 'lucide-react';
import { startOfMonth, endOfMonth, eachDayOfInterval, format, getDay, addMonths, subMonths } from 'date-fns';
import { parseLocalDate } from '@/utils';
import { ptBR } from 'date-fns/locale';
import SocialPostCard from '../components/social/SocialPostCard';
import SocialPostModal from '../components/social/SocialPostModal';
import ConfirmationModal from '../components/shared/ConfirmationModal';
import withAuth from '../components/auth/withAuth';

const weekDays = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

function SocialCalendarPage() {
  const [posts, setPosts] = useState([]);
  const [clients, setClients] = useState([]);
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedClient, setSelectedClient] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [selectedPlatform, setSelectedPlatform] = useState('all');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedPost, setSelectedPost] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [postToDelete, setPostToDelete] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showFilters, setShowFilters] = useState(false);

  const fetchData = async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const [postsData, clientsData] = await Promise.all([
        SocialMediaPost.list('-scheduled_date'),
        Client.list(),
      ]);
      setPosts(postsData);
      setClients(clientsData);
    } catch (error) {
      console.error("Erro ao carregar dados:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);
  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo
  useLiveRefresh(["social_media_posts", "clients"], () => fetchData(true));

  const calendarDays = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(currentMonth);
    const days = eachDayOfInterval({ start: monthStart, end: monthEnd });
    const startingDayIndex = getDay(monthStart);
    
    const leadingEmptyDays = Array.from({ length: startingDayIndex }, (_, i) => ({ key: `empty-${i}`, isEmpty: true }));

    return [...leadingEmptyDays, ...days.map(d => ({ date: d, isEmpty: false }))];
  }, [currentMonth]);

  const filteredPosts = useMemo(() => {
    return posts.filter(post => {
      const clientMatch = selectedClient === 'all' || post.client_id === selectedClient;
      const statusMatch = selectedStatus === 'all' || post.status === selectedStatus;
      const platformMatch = selectedPlatform === 'all' || post.platform === selectedPlatform;
      return clientMatch && statusMatch && platformMatch;
    });
  }, [posts, selectedClient, selectedStatus, selectedPlatform]);

  const postsByDay = useMemo(() => {
    const grouped = {};
    filteredPosts.forEach(post => {
      const day = format(parseLocalDate(post.scheduled_date), 'yyyy-MM-dd');
      if (!grouped[day]) {
        grouped[day] = [];
      }
      grouped[day].push(post);
    });
    return grouped;
  }, [filteredPosts]);

  const handleModalOpen = (post = null, day = null) => {
    setSelectedPost(post);
    setSelectedDay(day);
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedPost(null);
    setSelectedDay(null);
  };
  
  const handleSavePost = async (postData) => {
    if (postData.id) {
        await SocialMediaPost.update(postData.id, postData);
    } else {
        await SocialMediaPost.create(postData);
    }
    fetchData();
  };
  
  const handleDeleteClick = (postId) => {
      setPostToDelete(postId);
      setIsModalOpen(false);
      setIsDeleteModalOpen(true);
  };
  
  const handleConfirmDelete = async () => {
      if (postToDelete) {
          await SocialMediaPost.delete(postToDelete);
          fetchData();
          setPostToDelete(null);
          setIsDeleteModalOpen(false);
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
    <div className="p-4 md:p-8 text-white flex flex-col h-full">
      {/* Header */}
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
        
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <button onClick={() => setShowFilters(!showFilters)} className="glass-btn" style={{ gap: 7 }}>
            <Filter size={14} />
            Filtros
          </button>
          <button onClick={() => handleModalOpen(null, new Date())} className="glass-btn-primary" style={{ gap: 7 }}>
            <Plus size={15} />
            Novo Post
          </button>
        </div>
      </div>

      {/* Filtros */}
      {showFilters && (
        <div className="glass-effect rounded-lg p-4 mb-6 grid grid-cols-1 md:grid-cols-4 gap-4">
          <Select value={selectedClient} onValueChange={setSelectedClient}>
            <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
              <SelectValue placeholder="Filtrar por cliente" />
            </SelectTrigger>
            <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
              <SelectItem value="all" className="text-white hover:bg-white/10">Todos os Clientes</SelectItem>
              {clients.map(client => (
                <SelectItem key={client.id} value={client.id} className="text-white hover:bg-white/10">{client.company || client.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={selectedStatus} onValueChange={setSelectedStatus}>
            <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
              <SelectItem value="all" className="text-white hover:bg-white/10">Todos os Status</SelectItem>
              <SelectItem value="to_do" className="text-white hover:bg-white/10">A Fazer</SelectItem>
              <SelectItem value="in_production" className="text-white hover:bg-white/10">Em Produção</SelectItem>
              <SelectItem value="for_approval" className="text-white hover:bg-white/10">Para Aprovação</SelectItem>
              <SelectItem value="scheduled" className="text-white hover:bg-white/10">Agendado</SelectItem>
              <SelectItem value="published" className="text-white hover:bg-white/10">Publicado</SelectItem>
            </SelectContent>
          </Select>

          <Select value={selectedPlatform} onValueChange={setSelectedPlatform}>
            <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
              <SelectValue placeholder="Plataforma" />
            </SelectTrigger>
            <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
              <SelectItem value="all" className="text-white hover:bg-white/10">Todas as Plataformas</SelectItem>
              <SelectItem value="instagram" className="text-white hover:bg-white/10">Instagram</SelectItem>
              <SelectItem value="facebook" className="text-white hover:bg-white/10">Facebook</SelectItem>
              <SelectItem value="twitter" className="text-white hover:bg-white/10">Twitter</SelectItem>
              <SelectItem value="linkedin" className="text-white hover:bg-white/10">LinkedIn</SelectItem>
              <SelectItem value="tiktok" className="text-white hover:bg-white/10">TikTok</SelectItem>
              <SelectItem value="youtube" className="text-white hover:bg-white/10">YouTube</SelectItem>
            </SelectContent>
          </Select>

          <Button 
            onClick={() => {
              setSelectedClient('all');
              setSelectedStatus('all');
              setSelectedPlatform('all');
            }}
            variant="outline"
            className="glass-effect border-white/20 text-white hover:bg-white/10"
          >
            Limpar Filtros
          </Button>
        </div>
      )}

      {/* Resumo rápido */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 10, marginBottom: 24 }}>
        {['to_do', 'in_production', 'for_approval', 'scheduled', 'published'].map(status => {
          const count = filteredPosts.filter(p => p.status === status).length;
          const labels = { to_do: 'A Fazer', in_production: 'Produção', for_approval: 'Aprovação', scheduled: 'Agendado', published: 'Publicado' };
          const dotClass = { to_do: 'status-dot', in_production: 'status-dot status-dot-yellow', for_approval: 'status-dot status-dot-yellow', scheduled: 'status-dot status-dot-green', published: 'status-dot status-dot-green' };
          return (
            <div key={status} style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12, padding: '10px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className={dotClass[status]} />
              <span style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>{labels[status]}</span>
              <span style={{ marginLeft: 'auto', fontSize: '0.875rem', color: 'rgba(255,255,255,0.90)', fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{count}</span>
            </div>
          );
        })}
      </div>

      {/* Calendário */}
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
                  <span className="text-sm font-semibold text-white">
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
                  {(postsByDay[format(day.date, 'yyyy-MM-dd')] || []).map(post => (
                    <SocialPostCard 
                      key={post.id} 
                      post={post} 
                      client={getClientById(post.client_id)}
                      onClick={() => handleModalOpen(post)} 
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        ))}
      </div>
      
      <SocialPostModal 
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSave={handleSavePost}
        onDelete={handleDeleteClick}
        post={selectedPost}
        clients={clients}
        day={selectedDay}
      />
      
      <ConfirmationModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
        title="Excluir Post"
        description="Tem certeza que deseja excluir este post? Esta ação não pode ser desfeita."
      />
    </div>
  );
}

export default withAuth(SocialCalendarPage);