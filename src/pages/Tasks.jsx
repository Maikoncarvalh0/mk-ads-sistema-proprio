import React, { useState, useEffect, useCallback } from "react";
import ReactDOM from "react-dom";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { Task } from "@/entities/Task";
import { User } from "@/entities/User";
import { Client } from "@/entities/Client";
import { ClientPackageSubscription } from "@/entities/ClientPackageSubscription";
import { Notification } from "@/entities/Notification";
import { SocialMediaPost } from '@/entities/SocialMediaPost';
import { createPageUrl } from "@/utils";
import { SendEmail } from "@/integrations/Core";
import { Plus, CheckSquare, Clock, Filter, Trash2, Mic, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import TaskCard from "../components/tasks/TaskCard";
import TaskModal from "../components/tasks/TaskModal";
import ConfirmationModal from "../components/shared/ConfirmationModal";
import VoiceAssistantModal from "../components/tasks/VoiceAssistantModal";
import withAuth from '../components/auth/withAuth';
import PullToRefresh from '../components/mobile/PullToRefresh';

// Data fetching
async function fetchAllTasksData() {
    const [tasksData, clientsData, usersData, subscriptionsData] = await Promise.all([
        Task.list('-created_date'),
        Client.list(),
        User.list(),
        ClientPackageSubscription.list()
    ]);
    return { tasks: tasksData, clients: clientsData, users: usersData, subscriptions: subscriptionsData };
}

const columnsConfig = {
    pending:     { name: "Pendentes",   icon: <Clock      size={16} style={{ color: 'rgba(255,255,255,0.45)' }} /> },
    in_progress: { name: "Em Andamento",icon: <CheckSquare size={16} style={{ color: 'rgba(255,255,255,0.45)' }} /> },
    completed:   { name: "Concluídos",  icon: <CheckSquare size={16} style={{ color: 'rgba(134,239,172,0.70)' }} /> },
};

function TasksPage() {
    const [tasks, setTasks] = useState([]);
    const [columns, setColumns] = useState({ pending: [], in_progress: [], completed: [] });
    const [users, setUsers] = useState([]);
    const [clients, setClients] = useState([]);
    const [subscriptions, setSubscriptions] = useState([]);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedTask, setSelectedTask] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [isClearCompletedModalOpen, setIsClearCompletedModalOpen] = useState(false);
    const [isVoiceModalOpen, setIsVoiceModalOpen] = useState(false);
    
    // Estados para filtros
    const [filters, setFilters] = useState({
        search: '',
        priority: 'all',
        category: 'all',
        assignee: 'all',
        client: 'all'
    });
    const [showFilters, setShowFilters] = useState(false);
    const [isFirstLoad, setIsFirstLoad] = useState(true);
    const [mobileStatusFilter, setMobileStatusFilter] = useState('pending');

    // Cache para evitar recarregamentos desnecessários
    const [dataCache, setDataCache] = useState({
        timestamp: null,
        data: null
    });

    const fetchData = useCallback(async (forceRefresh = false) => {
        const now = Date.now();
        const cacheAge = dataCache.timestamp ? now - dataCache.timestamp : Infinity;
        const cacheIsValid = cacheAge < 30000;

        if (!forceRefresh && cacheIsValid && dataCache.data) {
            const { tasks: cachedTasks, clients: cachedClients, users: cachedUsers, subscriptions: cachedSubs } = dataCache.data;
            setTasks(cachedTasks);
            setClients(cachedClients);
            setUsers(cachedUsers);
            setSubscriptions(cachedSubs);
            setIsLoading(false);
            if (isFirstLoad) setIsFirstLoad(false);
            return;
        }

        setIsLoading(true);
        try {
            const data = await fetchAllTasksData();
            setTasks(data.tasks);
            setClients(data.clients);
            setUsers(data.users);
            setSubscriptions(data.subscriptions);
            setDataCache({ timestamp: now, data });
        } catch (error) {
            console.error('Erro ao carregar dados:', error);
        } finally {
            setIsLoading(false);
            if (isFirstLoad) setIsFirstLoad(false);
        }
    }, [dataCache, isFirstLoad]);

    useEffect(() => { 
        fetchData(); 
    }, [fetchData]);

    const sendTaskNotification = async (taskData, isNewTask = true) => {
        if (!taskData.assigned_to) return;

        const assignedUser = users.find(u => u.email === taskData.assigned_to);
        const client = clients.find(c => c.id === taskData.client_id);
        
        if (!assignedUser) return;

        const clientName = client ? (client.company || client.name) : 'Cliente não especificado';
        const actionText = isNewTask ? 'atribuída' : 'atualizada';
        const priorityText = {
            low: 'Baixa',
            medium: 'Média', 
            high: 'Alta',
            urgent: 'Urgente'
        }[taskData.priority] || 'Não definida';

        const emailSubject = `MK ADS: Tarefa ${actionText} - ${taskData.title}`;
        const emailBody = `
Olá ${assignedUser.full_name},

Uma tarefa foi ${actionText} para você no sistema MK ADS:

📋 **Tarefa:** ${taskData.title}
👤 **Cliente:** ${clientName}
🔥 **Prioridade:** ${priorityText}
📅 **Prazo:** ${taskData.due_date ? new Date(taskData.due_date).toLocaleDateString('pt-BR') : 'Não definido'}

${taskData.description ? `**Descrição:**\n${taskData.description}` : ''}

Acesse o sistema para mais detalhes e para gerenciar suas tarefas.

Atenciosamente,
Equipe MK ADS
        `;

        try {
            await SendEmail({
                to: assignedUser.email,
                subject: emailSubject,
                body: emailBody,
                from_name: "MK ADS Sistema"
            });
            await Notification.create({
                user_email: assignedUser.email,
                title: `Tarefa ${actionText}: ${taskData.title}`,
                description: `Cliente: ${clientName}`,
                link_to: createPageUrl('Tasks')
            });
            console.log(`Notificação enviada para ${assignedUser.email} para a tarefa ${taskData.title}`);
        } catch (error) {
            console.error('Erro ao enviar notificação:', error);
        }
    };
    
    const updatePackageOnTaskComplete = async (task) => {
        if (!task.client_id || !task.package_service) return;

        const clientSubs = subscriptions.filter(sub => sub.client_id === task.client_id && sub.status === 'active');
        
        for (const sub of clientSubs) {
            const serviceToUpdate = sub.remaining_services.find(s => s.name === task.package_service);
            if (serviceToUpdate && serviceToUpdate.used < serviceToUpdate.total) {
                const updatedServices = sub.remaining_services.map(s => {
                    if (s.name === task.package_service) {
                        return { ...s, used: s.used + 1 };
                    }
                    return s;
                });
                await ClientPackageSubscription.update(sub.id, { remaining_services: updatedServices });
                break;
            }
        }
    };
    
    const handleDragEnd = async (result) => {
        const { source, destination, draggableId } = result;
        if (!destination) return;

        const taskToMove = tasks.find(t => t.id === draggableId);
        if (!taskToMove) return;

        // Optimistic UI update
        const sourceColumn = Array.from(columns[source.droppableId]);
        const destColumn = source.droppableId === destination.droppableId ? sourceColumn : Array.from(columns[destination.droppableId]);
        const [movedTask] = sourceColumn.splice(source.index, 1);
        movedTask.status = destination.droppableId;
        destColumn.splice(destination.index, 0, movedTask);
        setColumns(prev => ({ ...prev, [source.droppableId]: sourceColumn, [destination.droppableId]: destColumn }));
        
        const updateData = { status: destination.droppableId };
        if (destination.droppableId === 'completed') {
            updateData.completion_date = new Date().toISOString();
            await updatePackageOnTaskComplete({ ...taskToMove, ...updateData });
            
            // Nova funcionalidade: criar post no calendário social se configurado
            if (taskToMove.create_social_post && taskToMove.social_post_details && taskToMove.client_id) {
                try {
                    await SocialMediaPost.create({
                        title: `Post: ${taskToMove.title}`,
                        client_id: taskToMove.client_id,
                        platform: taskToMove.social_post_details.platform,
                        post_type: taskToMove.social_post_details.post_type,
                        caption: `Conteúdo baseado na tarefa: ${taskToMove.title}\n\n${taskToMove.description || ''}`,
                        scheduled_date: taskToMove.social_post_details.scheduled_date,
                        status: 'to_do',
                        internal_notes: `Criado automaticamente pela conclusão da tarefa: ${taskToMove.title}`,
                        priority: taskToMove.priority === 'urgent' ? 'high' : taskToMove.priority
                    });
                    
                    // Notificar o usuário sobre a criação do post
                    setTimeout(() => {
                        alert(`✅ Tarefa concluída!\n📅 Post criado automaticamente no Calendário Social para ${taskToMove.social_post_details.platform}`);
                    }, 500);
                } catch (error) {
                    console.error('Erro ao criar post automático:', error);
                }
            }
        }
        await Task.update(draggableId, updateData);
        await fetchData(true); // Força refresh
    };

    const handleSaveTask = async (taskData) => {
        const isNewTask = !selectedTask;
        let previousAssignee = null;
        if (selectedTask) {
            previousAssignee = selectedTask.assigned_to;
        }

        // Optimistic UI: Fecha o modal imediatamente
        setIsModalOpen(false);
        setSelectedTask(null);

        // Optimistic UI: Atualiza a interface antes de salvar no servidor
        if (isNewTask) {
            // Cria uma tarefa temporária com ID único
            const tempTask = {
                ...taskData,
                id: `temp-${Date.now()}`,
                created_date: new Date().toISOString(),
                updated_date: new Date().toISOString(),
                created_by: 'current_user' // You might want to replace this with the actual current user
            };
            
            // Adiciona imediatamente à lista
            setTasks(prevTasks => [tempTask, ...prevTasks]);
        } else {
            // Atualiza a tarefa existente imediatamente
            setTasks(prevTasks => prevTasks.map(task => 
                task.id === selectedTask.id ? { ...task, ...taskData } : task
            ));
        }

        try {
            // Salva no servidor em background
            if (isNewTask) {
                const savedTask = await Task.create(taskData);
                
                // Substitui a tarefa temporária pela real
                setTasks(prevTasks => prevTasks.map(task => 
                    task.id.startsWith('temp-') && task.title === taskData.title ? savedTask : task // More robust way to identify the temp task
                ));
                
                // Envia notificação se houver responsável
                if (taskData.assigned_to) {
                    await sendTaskNotification(taskData, true);
                }
            } else {
                await Task.update(selectedTask.id, taskData);
                
                // Envia notificação se o responsável mudou
                if (taskData.assigned_to && taskData.assigned_to !== previousAssignee) {
                    await sendTaskNotification(taskData, false);
                }
            }
            
            // Recarrega os dados para sincronizar com o servidor (com refresh forçado)
            await fetchData(true);
        } catch (error) {
            console.error('Erro ao salvar tarefa:', error);
            
            // Em caso de erro, reverte as mudanças
            if (isNewTask) {
                // Remove tarefas temporárias
                setTasks(prevTasks => prevTasks.filter(task => !task.id.startsWith('temp-')));
            } else {
                // Recarrega os dados originais
                await fetchData(true);
            }
            
            // Mostra erro para o usuário
            alert('Erro ao salvar tarefa. Por favor, tente novamente.');
        }
    };
    
    const handleDeleteClick = (taskId) => { setTaskToDelete(taskId); setIsDeleteModalOpen(true); };
    const handleConfirmDelete = async () => { if (taskToDelete) { await Task.delete(taskToDelete); await fetchData(true); setTaskToDelete(null); setIsDeleteModalOpen(false); } };
    const handleClearCompleted = () => { setIsClearCompletedModalOpen(true); };
    const handleConfirmClearCompleted = async () => { const completedTasks = tasks.filter(task => task.status === 'completed'); if (completedTasks.length > 0) { await Promise.all(completedTasks.map(task => Task.delete(task.id))); await fetchData(true); } setIsClearCompletedModalOpen(false); };
    const openTaskModal = (task = null) => { setSelectedTask(task); setIsModalOpen(true); };
    const handleVoiceCommand = async (command) => {
        const { action, task_details, task_identifier } = command;
        const findClientByName = (name) => clients.find(c => c.name.toLowerCase() === name.toLowerCase() || c.company?.toLowerCase() === name.toLowerCase());
        const findUserByName = (name) => users.find(u => u.full_name.toLowerCase().includes(name.toLowerCase()));
        try {
            if (action === 'create') {
                const client = findClientByName(task_details.client_name || '');
                const user = findUserByName(task_details.assigned_to_name || '');
                const newTaskData = { title: task_details.title, client_id: client ? client.id : undefined, assigned_to: user ? user.email : undefined, due_date: task_details.due_date, status: 'pending' };
                await Task.create(newTaskData);
                if (newTaskData.assigned_to) {
                    await sendTaskNotification(newTaskData, true);
                }
                alert(`Tarefa "${task_details.title}" criada com sucesso!`);
            } else if (action === 'update' || action === 'delete') {
                const targetTask = tasks.find(t => t.title.toLowerCase().includes(task_identifier.toLowerCase()));
                if (!targetTask) { alert(`Tarefa "${task_identifier}" não encontrada.`); return; }
                if(action === 'delete') { await Task.delete(targetTask.id); alert(`Tarefa "${targetTask.title}" excluída com sucesso!`); }
                else { 
                    const previousAssignee = targetTask.assigned_to;
                    const updatedData = {}; 
                    if(task_details.status) updatedData.status = task_details.status; 
                    if(task_details.due_date) updatedData.due_date = task_details.due_date; 
                    if(task_details.assigned_to_name) {
                        const newUser = findUserByName(task_details.assigned_to_name);
                        if (newUser) updatedData.assigned_to = newUser.email;
                    }

                    if(Object.keys(updatedData).length > 0) { 
                        await Task.update(targetTask.id, updatedData); 
                        // If assigned_to changed via voice command
                        if (updatedData.assigned_to && updatedData.assigned_to !== previousAssignee) {
                            await sendTaskNotification({ ...targetTask, ...updatedData }, false);
                        }
                        alert(`Tarefa "${targetTask.title}" atualizada com sucesso!`); 
                    } else { 
                        alert("Nenhum detalhe para atualização fornecido."); 
                    } 
                }
            }
            await fetchData(true); // Força refresh
            setIsVoiceModalOpen(false);
        } catch (e) { 
            console.error("Failed to execute voice command: ", e); 
            alert("Ocorreu um erro ao processar o comando. Verifique o console para mais detalhes."); 
        }
    };
    
    // This useEffect now directly handles filtering and column distribution
    useEffect(() => {
        const filteredTasks = tasks.filter(task => {
            const matchesSearch = !filters.search || 
                task.title.toLowerCase().includes(filters.search.toLowerCase()) ||
                (task.description && task.description.toLowerCase().includes(filters.search.toLowerCase()));
            
            const matchesPriority = filters.priority === 'all' || task.priority === filters.priority;
            const matchesCategory = filters.category === 'all' || task.category === filters.category;
            const matchesAssignee = filters.assignee === 'all' || task.assigned_to === filters.assignee;
            const matchesClient = filters.client === 'all' || task.client_id === filters.client;

            return matchesSearch && matchesPriority && matchesCategory && matchesAssignee && matchesClient;
        });
        
        const newColumns = { pending: [], in_progress: [], completed: [] };
        filteredTasks.forEach(task => {
            if (newColumns[task.status]) {
                newColumns[task.status].push(task);
            }
        });
        setColumns(newColumns);
    }, [tasks, filters]); // Depend on tasks (raw data) and filters

    // Mostra um loading mais sutil para carregamentos subsequentes
    if (isLoading && isFirstLoad) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ height: 56, borderRadius: 12 }} className="shimmer-loading" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                    {[...Array(3)].map((_, i) => <div key={i} style={{ height: 500, borderRadius: 18 }} className="shimmer-loading" />)}
                </div>
            </div>
        );
    }

    const mobileVisibleTasks = columns[mobileStatusFilter] || [];

    const mkSelectStyle = { background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10, color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem', minHeight: 40 };
    const mkSelectContent = { background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(16px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 12 };
    const mkSelectItem = { color: 'rgba(255,255,255,0.75)', fontSize: '0.875rem' };

    return (
        <PullToRefresh onRefresh={() => fetchData(true)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>
            {isLoading && !isFirstLoad && (
                <div style={{ position: 'fixed', top: 80, right: 16, zIndex: 50 }}>
                    <div style={{ background: 'rgba(17,18,22,0.90)', backdropFilter: 'blur(12px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 10, padding: '8px 14px', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <span className="mk-spinner mk-spinner-sm" />
                        <span style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.60)' }}>Atualizando...</span>
                    </div>
                </div>
            )}

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <div style={{ position: 'relative' }}>
                        <Search size={14} style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.25)', pointerEvents: 'none' }} />
                        <input
                            placeholder="Buscar tarefas..."
                            value={filters.search}
                            onChange={e => setFilters(prev => ({ ...prev, search: e.target.value }))}
                            style={{ paddingLeft: 36, paddingRight: 14, paddingTop: 8, paddingBottom: 8, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: 10, color: 'rgba(255,255,255,0.85)', fontSize: '0.875rem', fontFamily: 'inherit', letterSpacing: '-0.01em', outline: 'none', width: 240, transition: 'all 0.15s ease' }}
                            onFocus={e => { e.target.style.borderColor = 'rgba(255,255,255,0.22)'; e.target.style.background = 'rgba(255,255,255,0.06)'; }}
                            onBlur={e => { e.target.style.borderColor = 'rgba(255,255,255,0.08)'; e.target.style.background = 'rgba(255,255,255,0.04)'; }}
                        />
                    </div>
                    <button
                        onClick={() => setShowFilters(!showFilters)}
                        className="glass-btn"
                        style={{ padding: '8px 14px', gap: 6 }}
                    >
                        <Filter size={14} />
                        <span>Filtros</span>
                    </button>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <button onClick={() => setIsVoiceModalOpen(true)} className="glass-btn" style={{ gap: 7 }}>
                        <Mic size={14} />
                        Assistente
                    </button>
                    <button onClick={() => openTaskModal()} className="glass-btn-primary" style={{ gap: 7 }}>
                        <Plus size={15} />
                        Nova Tarefa
                    </button>
                </div>
            </div>

            {showFilters && (
                <div style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 14, padding: '14px 16px', display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(150px, 1fr))', gap: 10 }}>
                    <Select value={filters.priority} onValueChange={v => setFilters(prev => ({ ...prev, priority: v }))}>
                        <SelectTrigger style={mkSelectStyle}><SelectValue placeholder="Prioridade" /></SelectTrigger>
                        <SelectContent style={mkSelectContent}>
                            {[['all','Todas'],['low','Baixa'],['medium','Média'],['high','Alta'],['urgent','Urgente']].map(([v,l]) => <SelectItem key={v} value={v} style={mkSelectItem}>{l}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={filters.category} onValueChange={v => setFilters(prev => ({ ...prev, category: v }))}>
                        <SelectTrigger style={mkSelectStyle}><SelectValue placeholder="Categoria" /></SelectTrigger>
                        <SelectContent style={mkSelectContent}>
                            {[['all','Todas'],['social_media','Mídias Sociais'],['advertising','Tráfego Pago'],['design','Design'],['customer_service','Atendimento'],['prospecting','Prospecção'],['video_editing','Edição de Vídeo'],['other','Outro']].map(([v,l]) => <SelectItem key={v} value={v} style={mkSelectItem}>{l}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={filters.assignee} onValueChange={v => setFilters(prev => ({ ...prev, assignee: v }))}>
                        <SelectTrigger style={mkSelectStyle}><SelectValue placeholder="Responsável" /></SelectTrigger>
                        <SelectContent style={mkSelectContent}>
                            <SelectItem value="all" style={mkSelectItem}>Todos</SelectItem>
                            {users.map(u => <SelectItem key={u.email} value={u.email} style={mkSelectItem}>{u.full_name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Select value={filters.client} onValueChange={v => setFilters(prev => ({ ...prev, client: v }))}>
                        <SelectTrigger style={mkSelectStyle}><SelectValue placeholder="Cliente" /></SelectTrigger>
                        <SelectContent style={mkSelectContent}>
                            <SelectItem value="all" style={mkSelectItem}>Todos</SelectItem>
                            {clients.map(c => <SelectItem key={c.id} value={c.id} style={mkSelectItem}>{c.company || c.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <button
                        onClick={() => setFilters({ search: '', priority: 'all', category: 'all', assignee: 'all', client: 'all' })}
                        className="glass-btn"
                        style={{ fontSize: '0.8125rem' }}
                    >
                        Limpar filtros
                    </button>
                </div>
            )}

            {/* Mobile: status tab switcher + card list */}
            <div className="md:hidden">
                <div style={{ display: 'flex', gap: 4, padding: 4, background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 12, marginBottom: 12 }}>
                    {Object.entries(columnsConfig).map(([colId, col]) => (
                        <button
                            key={colId}
                            onClick={() => setMobileStatusFilter(colId)}
                            style={{
                                flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                                padding: '10px 6px', borderRadius: 9, fontSize: '0.75rem', fontWeight: 600,
                                background: mobileStatusFilter === colId ? 'rgba(255,255,255,0.10)' : 'transparent',
                                color: mobileStatusFilter === colId ? 'rgba(255,255,255,0.90)' : 'rgba(255,255,255,0.35)',
                                border: 'none', cursor: 'pointer', transition: 'all 0.15s ease',
                            }}
                        >
                            {col.icon}
                            <span>{col.name}</span>
                            <span style={{ background: 'rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.50)', borderRadius: 99, padding: '1px 7px', fontSize: '0.625rem' }}>
                                {(columns[colId] || []).length}
                            </span>
                        </button>
                    ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {mobileVisibleTasks.length === 0 ? (
                        <div style={{ background: 'rgba(22,24,29,0.72)', border: '1px solid rgba(255,255,255,0.07)', borderRadius: 14, padding: '2.5rem', textAlign: 'center', color: 'rgba(255,255,255,0.22)', fontSize: '0.875rem' }}>
                            Nenhuma tarefa aqui
                        </div>
                    ) : mobileVisibleTasks.map(task => (
                        <TaskCard key={task.id} task={task} onEdit={() => openTaskModal(task)} onDelete={handleDeleteClick} />
                    ))}
                </div>
            </div>

            {/* Desktop: Drag & drop kanban */}
            <div className="hidden md:block">
                <DragDropContext onDragEnd={handleDragEnd}>
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 }}>
                        {Object.entries(columns).map(([columnId, columnTasks]) => (
                            <div key={columnId} style={{
                                background: 'rgba(22,24,29,0.72)',
                                backdropFilter: 'blur(22px) saturate(180%)',
                                WebkitBackdropFilter: 'blur(22px) saturate(180%)',
                                border: '1px solid rgba(255,255,255,0.09)',
                                borderRadius: 18, overflow: 'hidden',
                            }}>
                                <div style={{ padding: '16px 16px 0' }}>
                                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            {columnsConfig[columnId].icon}
                                            <span style={{ fontWeight: 700, fontSize: '0.9375rem', color: 'rgba(255,255,255,0.88)', letterSpacing: '-0.025em' }}>{columnsConfig[columnId].name}</span>
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                            {columnId === 'completed' && columnTasks.length > 0 && (
                                                <button onClick={handleClearCompleted} title="Limpar tarefas concluídas"
                                                    style={{ width: 30, height: 30, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'transparent', border: '1px solid rgba(255,255,255,0.07)', color: 'rgba(255,255,255,0.30)', cursor: 'pointer', transition: 'all 0.12s ease' }}
                                                    onMouseEnter={e => { e.currentTarget.style.background = 'rgba(252,165,165,0.08)'; e.currentTarget.style.color = 'rgba(252,165,165,0.75)'; }}
                                                    onMouseLeave={e => { e.currentTarget.style.background = 'transparent'; e.currentTarget.style.color = 'rgba(255,255,255,0.30)'; }}
                                                >
                                                    <Trash2 size={13} />
                                                </button>
                                            )}
                                            <span style={{ fontSize: '0.75rem', fontWeight: 600, background: 'rgba(255,255,255,0.06)', color: 'rgba(255,255,255,0.45)', borderRadius: 99, padding: '2px 10px', border: '1px solid rgba(255,255,255,0.08)' }}>
                                                {columnTasks.length}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                                <Droppable droppableId={columnId}>
                                    {(provided, snapshot) => (
                                        <div {...provided.droppableProps} ref={provided.innerRef}
                                            style={{ padding: '8px 12px 12px', minHeight: 480, transition: 'background 0.15s ease', background: snapshot.isDraggingOver ? 'rgba(255,255,255,0.03)' : 'transparent', display: 'flex', flexDirection: 'column', gap: 10 }}>
                                            {columnTasks.map((task, index) => (
                                                <Draggable key={task.id} draggableId={task.id} index={index}>
                                                    {(provided, snapshot) => {
                                                        const card = (
                                                            <div ref={provided.innerRef} {...provided.draggableProps} {...provided.dragHandleProps}
                                                                style={{
                                                                    ...provided.draggableProps.style,
                                                                    opacity: snapshot.isDragging ? 0.96 : 1,
                                                                }}>
                                                                <TaskCard task={task} onEdit={() => openTaskModal(task)} onDelete={handleDeleteClick} />
                                                            </div>
                                                        );
                                                        // Render into body portal while dragging so it escapes
                                                        // the backdropFilter stacking context of the column
                                                        return snapshot.isDragging
                                                            ? ReactDOM.createPortal(card, document.body)
                                                            : card;
                                                    }}
                                                </Draggable>
                                            ))}
                                            {provided.placeholder}
                                        </div>
                                    )}
                                </Droppable>
                            </div>
                        ))}
                    </div>
                </DragDropContext>
            </div>

            <TaskModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onSave={handleSaveTask} task={selectedTask} users={users} clients={clients} subscriptions={subscriptions} />
            <ConfirmationModal isOpen={isDeleteModalOpen} onClose={() => setIsDeleteModalOpen(false)} onConfirm={handleConfirmDelete} title="Excluir Tarefa" description="Tem certeza que deseja excluir esta tarefa? Esta ação não pode ser desfeita." />
            <ConfirmationModal isOpen={isClearCompletedModalOpen} onClose={() => setIsClearCompletedModalOpen(false)} onConfirm={handleConfirmClearCompleted} title="Limpar Tarefas Concluídas" description="Tem certeza que deseja excluir PERMANENTEMENTE todas as tarefas da coluna 'Concluídos'? Esta ação não pode ser desfeita." confirmText="Sim, limpar tudo" />
            <VoiceAssistantModal isOpen={isVoiceModalOpen} onClose={() => setIsVoiceModalOpen(false)} onConfirm={handleVoiceCommand} clients={clients} users={users} />
        </div>
        </PullToRefresh>
    );
}

export default withAuth(TasksPage);