import UserAvatar from "@/components/mk/UserAvatar";
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon, Package, Plus } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const priorityLabels = { low: "Baixa", medium: "Média", high: "Alta", urgent: "Urgente" };
import { DEFAULT_CATEGORIES as categoryLabels, normalizeCategory, categoryColor } from "@/lib/taskCategories";
const CatDot = ({ v }) => <span className="inline-block mr-2 align-middle rounded-full" style={{ width: 8, height: 8, background: categoryColor(v) }} />;

export default function TaskModal({ isOpen, onClose, onSave, task, users, clients, subscriptions, customCategories = [] }) {
    const [newCategoryMode, setNewCategoryMode] = useState(false);
    const [newCategoryText, setNewCategoryText] = useState("");
    const [currentTask, setCurrentTask] = useState({
        title: "",
        description: "",
        status: "pending",
        priority: "medium",
        category: "other",
        assigned_to: "",
        client_id: "",
        due_date: new Date(),
        package_service: "",
        create_social_post: false,
        social_post_details: {
            platform: "instagram",
            post_type: "feed_image",
            scheduled_date: new Date()
        }
    });
    const [availableServices, setAvailableServices] = useState([]);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => { if (isOpen) setNewCategoryMode(false); }, [isOpen]);
    useEffect(() => {
        if (isOpen) {
            if (task) {
                // Corrige o problema de fuso horário para due_date
                let taskDate = new Date();
                if (task.due_date) {
                    const dateParts = task.due_date.split('-');
                    taskDate = new Date(parseInt(dateParts[0]), parseInt(dateParts[1]) - 1, parseInt(dateParts[2]));
                }

                // Corrige o problema de fuso horário para scheduled_date e define defaults
                let socialPostDetails = {
                    platform: "instagram",
                    post_type: "feed_image",
                    scheduled_date: new Date()
                };
                if (task.social_post_details) {
                    socialPostDetails = {
                        ...task.social_post_details,
                        scheduled_date: task.social_post_details.scheduled_date ? new Date(task.social_post_details.scheduled_date) : new Date()
                    };
                }

                setCurrentTask({ 
                    ...task, 
                    due_date: taskDate,
                    create_social_post: task.create_social_post || false,
                    social_post_details: socialPostDetails
                });
            } else {
                setCurrentTask({
                    title: "",
                    description: "",
                    status: "pending",
                    priority: "medium",
                    category: "other",
                    assigned_to: "",
                    client_id: "",
                    due_date: new Date(),
                    package_service: "",
                    create_social_post: false,
                    social_post_details: {
                        platform: "instagram",
                        post_type: "feed_image",
                        scheduled_date: new Date()
                    }
                });
            }
        }
        setIsSaving(false);
    }, [task, isOpen]);
    
    useEffect(() => {
        if (currentTask.client_id && subscriptions) {
            const clientSubs = subscriptions.filter(sub => sub.client_id === currentTask.client_id && sub.status === 'active');
            const services = [];
            
            clientSubs.forEach(sub => {
                if (sub.remaining_services) {
                    sub.remaining_services.forEach(service => {
                        if (service.used < service.total) {
                            services.push({
                                name: service.name,
                                remaining: service.total - service.used,
                                subscriptionId: sub.id
                            });
                        }
                    });
                }
            });
            
            setAvailableServices(services);
        } else {
            setAvailableServices([]);
        }
    }, [currentTask.client_id, subscriptions]);

    const handleSave = async () => {
        if (isSaving) return;
        
        if (!currentTask.title || currentTask.title.trim() === "") {
            alert("O campo 'Título' é obrigatório.");
            return;
        }

        setIsSaving(true);

        try {
            // Formata a data corretamente sem problemas de fuso horário
            const dataToSave = { 
                ...currentTask, 
                due_date: currentTask.due_date ? 
                    format(currentTask.due_date, 'yyyy-MM-dd') : null,
                social_post_details: currentTask.create_social_post ? {
                    ...currentTask.social_post_details,
                    scheduled_date: currentTask.social_post_details.scheduled_date ? 
                        currentTask.social_post_details.scheduled_date.toISOString() : null
                } : null
            };
            
            onSave(dataToSave);
            onClose();
            
        } catch (error) {
            console.error('Erro ao salvar tarefa:', error);
            alert('Erro ao salvar tarefa. Tente novamente.');
        } finally {
            setIsSaving(false);
        }
    };

    const handleValueChange = (field, value) => {
        const updatedTask = { ...currentTask, [field]: value };
        if (field === 'client_id') {
            updatedTask.package_service = '';
        }
        setCurrentTask(updatedTask);
    };

    const getClientName = (clientId) => {
        const client = clients.find(c => c.id === clientId);
        return client ? (client.company || client.name) : 'Cliente não encontrado';
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="text-white sm:max-w-[700px] max-h-[90vh] overflow-hidden" style={{ background: 'rgba(17,18,22,0.97)', backdropFilter: 'blur(24px)', border: '1px solid rgba(255,255,255,0.10)', borderRadius: 16 }}>
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white">
                        {task ? "Editar Tarefa" : "Nova Tarefa"}
                    </DialogTitle>
                </DialogHeader>
                
                <div className="grid gap-6 py-4 max-h-[60vh] overflow-y-auto pr-4">
                    <div className="grid gap-2">
                        <Label htmlFor="title" className="text-white font-medium">Título *</Label>
                        <Input 
                            id="title" 
                            value={currentTask.title || ""} 
                            onChange={(e) => handleValueChange("title", e.target.value)} 
                            className="border-white/10 text-white placeholder:text-white/30 focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }} 
                            placeholder="Ex: Criar arte para post" 
                        />
                    </div>
                    
                    <div className="grid gap-2">
                        <Label htmlFor="description" className="text-white font-medium">Descrição</Label>
                        <Textarea 
                            id="description" 
                            value={currentTask.description || ""} 
                            onChange={(e) => handleValueChange("description", e.target.value)} 
                            className="border-white/10 text-white placeholder:text-white/30 focus:border-white/25 h-24" style={{ background: "rgba(255,255,255,0.04)" }} 
                            placeholder="Descreva os detalhes da tarefa" 
                        />
                    </div>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="client_id" className="text-white font-medium">Cliente</Label>
                            <Select value={currentTask.client_id || ""} onValueChange={(v) => handleValueChange("client_id", v)}>
                                <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                    <SelectValue placeholder="Selecione um cliente" />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    <SelectItem value={null} className="text-white hover:bg-white/10">Nenhum</SelectItem>
                                    {clients.map(client => (
                                        <SelectItem key={client.id} value={client.id} className="text-white hover:bg-white/10">
                                            {client.company || client.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div className="grid gap-2">
                            <Label htmlFor="assigned_to" className="text-white font-medium">Atribuído a</Label>
                            <Select value={currentTask.assigned_to || ""} onValueChange={(v) => handleValueChange("assigned_to", v)}>
                                <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                    <SelectValue placeholder="Selecione um usuário" />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    <SelectItem value={null} className="text-white hover:bg-white/10">Ninguém</SelectItem>
                                    {users.map(user => (
                                        <SelectItem key={user.email} value={user.email} className="text-white hover:bg-white/10">
                                            <span className="flex items-center gap-2"><UserAvatar user={user} size={22} radius={11} />{user.full_name}</span>
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>

                    {availableServices.length > 0 && (
                        <div className="grid gap-2">
                            <Label htmlFor="package_service" className="text-white font-medium flex items-center gap-2">
                                <Package className="w-4 h-4 text-white/50" />
                                Serviço do Pacote
                                <span className="text-xs text-slate-400">({getClientName(currentTask.client_id)})</span>
                            </Label>
                            <Select value={currentTask.package_service || ""} onValueChange={(v) => handleValueChange("package_service", v)}>
                                <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                    <SelectValue placeholder="Selecione um serviço para debitar" />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    <SelectItem value={null} className="text-white hover:bg-white/10">Não debitar de pacote</SelectItem>
                                    {availableServices.map((service, index) => (
                                        <SelectItem key={`${service.name}-${index}`} value={service.name} className="text-white hover:bg-white/10">
                                            {service.name} (restam {service.remaining})
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="priority" className="text-white font-medium">Prioridade</Label>
                            <Select value={currentTask.priority || "medium"} onValueChange={(v) => handleValueChange("priority", v)}>
                                <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    {Object.entries(priorityLabels).map(([value, label]) => (
                                        <SelectItem key={value} value={value} className="text-white hover:bg-white/10">
                                            {label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                        
                        <div className="grid gap-2">
                            <Label htmlFor="category" className="text-white font-medium">Categoria</Label>
                            {newCategoryMode ? (
                                <div className="grid gap-2">
                                    <Input
                                        autoFocus
                                        value={newCategoryText}
                                        onChange={(e) => setNewCategoryText(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === "Enter") { e.preventDefault(); const c = normalizeCategory(newCategoryText); if (c) handleValueChange("category", c); setNewCategoryMode(false); }
                                            if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); setNewCategoryMode(false); }
                                        }}
                                        placeholder="Escreva a categoria"
                                        maxLength={40}
                                        className="w-full border-white/10 text-white placeholder:text-white/30 focus:border-white/25"
                                        style={{ background: "rgba(255,255,255,0.04)" }}
                                    />
                                    <div className="flex gap-2">
                                        <Button type="button" size="sm" onClick={() => { const c = normalizeCategory(newCategoryText); if (c) handleValueChange("category", c); setNewCategoryMode(false); }}
                                            disabled={!newCategoryText.trim()} className="flex-1">OK</Button>
                                        <Button type="button" size="sm" variant="ghost" onClick={() => setNewCategoryMode(false)} className="flex-1 text-white/60 hover:text-white">Cancelar</Button>
                                    </div>
                                </div>
                            ) : (
                            <Select value={currentTask.category || "other"} onValueChange={(v) => {
                                if (v === "__nova__") { setNewCategoryText(""); setNewCategoryMode(true); return; }
                                handleValueChange("category", v);
                            }}>
                                <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                    {Object.entries(categoryLabels).map(([value, label]) => (
                                        <SelectItem key={value} value={value} className="text-white hover:bg-white/10">
                                            <CatDot v={value} />{label}
                                        </SelectItem>
                                    ))}
                                    {[...new Set([...customCategories, ...(currentTask.category && !categoryLabels[currentTask.category] ? [currentTask.category] : [])])].map((c) => (
                                        <SelectItem key={"c-" + c} value={c} className="text-white hover:bg-white/10">
                                            <CatDot v={c} />{c}
                                        </SelectItem>
                                    ))}
                                    <div className="my-1 h-px bg-white/10" />
                                    <SelectItem value="__nova__" className="text-white/70 hover:bg-white/10">
                                        + Nova categoria
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                            )}
                        </div>
                        
                        <div className="grid gap-2">
                            <Label htmlFor="due_date" className="text-white font-medium">Data de Vencimento</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button variant="outline" className="border-white/10 text-white hover:bg-white/10 justify-start text-left font-normal" style={{ background: "rgba(255,255,255,0.04)" }}>
                                        <CalendarIcon className="mr-2 h-4 w-4" />
                                        {currentTask.due_date ? format(currentTask.due_date, "dd/MM/yyyy", { locale: ptBR }) : <span>Escolha uma data</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)", padding: 0 }}>
                                    <Calendar
                                        mode="single"
                                        selected={currentTask.due_date}
                                        onSelect={(d) => handleValueChange("due_date", d)}
                                        initialFocus
                                        locale={ptBR}
                                        className="rounded-md border-0"
                                        classNames={{
                                            months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                                            month: "space-y-4",
                                            caption: "flex justify-center pt-1 relative items-center text-white",
                                            caption_label: "text-sm font-medium text-white",
                                            nav: "space-x-1 flex items-center",
                                            nav_button: "inline-flex items-center justify-center rounded-md text-sm font-medium text-white hover:bg-white/10 hover:text-white h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                                            nav_button_previous: "absolute left-1",
                                            nav_button_next: "absolute right-1",
                                            table: "w-full border-collapse space-y-1",
                                            head_row: "flex",
                                            head_cell: "text-slate-400 rounded-md w-9 font-normal text-[0.8rem]",
                                            row: "flex w-full mt-2",
                                            cell: "text-center text-sm p-0 relative [&:has([aria-selected])]:bg-slate-100 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                                            day: "h-9 w-9 p-0 font-normal text-white hover:bg-white/10 hover:text-white rounded-md",
                                            day_selected: "bg-white text-black hover:bg-white/90 hover:text-black focus:bg-white focus:text-black",
                                            day_today: "bg-slate-700 text-white font-semibold",
                                            day_outside: "text-slate-600 opacity-50",
                                            day_disabled: "text-slate-600 opacity-50",
                                            day_range_middle: "aria-selected:bg-slate-100 aria-selected:text-slate-900",
                                            day_hidden: "invisible",
                                        }}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>

                    {/* Nova seção para integração com Calendário Social */}
                    <div className="border-t border-white/10 pt-4">
                        <div className="flex items-center gap-2 mb-4">
                            <input
                                type="checkbox"
                                id="create_social_post"
                                checked={currentTask.create_social_post}
                                onChange={(e) => handleValueChange("create_social_post", e.target.checked)}
                                className="rounded"
                            />
                            <Label htmlFor="create_social_post" className="text-white font-medium flex items-center gap-2">
                                <CalendarIcon className="w-4 h-4 text-white/50" />
                                Criar post automaticamente no Calendário Social
                            </Label>
                        </div>

                        {currentTask.create_social_post && (
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 glass-effect rounded-lg border border-white/15">
                                <div>
                                    <Label className="text-white text-sm">Plataforma</Label>
                                    <Select 
                                        value={currentTask.social_post_details.platform} 
                                        onValueChange={(v) => handleValueChange("social_post_details", {
                                            ...currentTask.social_post_details,
                                            platform: v
                                        })}
                                    >
                                        <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                            <SelectItem value="instagram" className="text-white hover:bg-white/10">Instagram</SelectItem>
                                            <SelectItem value="facebook" className="text-white hover:bg-white/10">Facebook</SelectItem>
                                            <SelectItem value="twitter" className="text-white hover:bg-white/10">Twitter</SelectItem>
                                            <SelectItem value="linkedin" className="text-white hover:bg-white/10">LinkedIn</SelectItem>
                                            <SelectItem value="tiktok" className="text-white hover:bg-white/10">TikTok</SelectItem>
                                            <SelectItem value="youtube" className="text-white hover:bg-white/10">YouTube</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label className="text-white text-sm">Tipo de Post</Label>
                                    <Select 
                                        value={currentTask.social_post_details.post_type} 
                                        onValueChange={(v) => handleValueChange("social_post_details", {
                                            ...currentTask.social_post_details,
                                            post_type: v
                                        })}
                                    >
                                        <SelectTrigger className="border-white/10 text-white focus:border-white/25" style={{ background: "rgba(255,255,255,0.04)" }}>
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)" }}>
                                            <SelectItem value="feed_image" className="text-white hover:bg-white/10">Imagem Feed</SelectItem>
                                            <SelectItem value="feed_video" className="text-white hover:bg-white/10">Vídeo Feed</SelectItem>
                                            <SelectItem value="reels" className="text-white hover:bg-white/10">Reels</SelectItem>
                                            <SelectItem value="stories" className="text-white hover:bg-white/10">Stories</SelectItem>
                                            <SelectItem value="carousel" className="text-white hover:bg-white/10">Carrossel</SelectItem>
                                            <SelectItem value="text" className="text-white hover:bg-white/10">Texto</SelectItem>
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div>
                                    <Label className="text-white text-sm">Data de Publicação</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="border-white/10 text-white hover:bg-white/10 justify-start text-left font-normal w-full" style={{ background: "rgba(255,255,255,0.04)" }}>
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {currentTask.social_post_details.scheduled_date ? 
                                                    format(currentTask.social_post_details.scheduled_date, "dd/MM/yyyy", { locale: ptBR }) : 
                                                    <span>Escolha uma data</span>}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent style={{ background: "rgba(17,18,22,0.97)", backdropFilter: "blur(16px)", border: "1px solid rgba(255,255,255,0.10)", padding: 0 }}>
                                            <Calendar
                                                mode="single"
                                                selected={currentTask.social_post_details.scheduled_date}
                                                onSelect={(d) => handleValueChange("social_post_details", {
                                                    ...currentTask.social_post_details,
                                                    scheduled_date: d
                                                })}
                                                initialFocus
                                                locale={ptBR}
                                                className="rounded-md border-0"
                                                classNames={{
                                                    months: "flex flex-col sm:flex-row space-y-4 sm:space-x-4 sm:space-y-0",
                                                    month: "space-y-4",
                                                    caption: "flex justify-center pt-1 relative items-center text-white",
                                                    caption_label: "text-sm font-medium text-white",
                                                    nav: "space-x-1 flex items-center",
                                                    nav_button: "inline-flex items-center justify-center rounded-md text-sm font-medium text-white hover:bg-white/10 hover:text-white h-7 w-7 bg-transparent p-0 opacity-50 hover:opacity-100",
                                                    nav_button_previous: "absolute left-1",
                                                    nav_button_next: "absolute right-1",
                                                    table: "w-full border-collapse space-y-1",
                                                    head_row: "flex",
                                                    head_cell: "text-slate-400 rounded-md w-9 font-normal text-[0.8rem]",
                                                    row: "flex w-full mt-2",
                                                    cell: "text-center text-sm p-0 relative [&:has([aria-selected])]:bg-slate-100 first:[&:has([aria-selected])]:rounded-l-md last:[&:has([aria-selected])]:rounded-r-md focus-within:relative focus-within:z-20",
                                                    day: "h-9 w-9 p-0 font-normal text-white hover:bg-white/10 hover:text-white rounded-md",
                                                    day_selected: "bg-white text-black hover:bg-white/90 hover:text-black focus:bg-white focus:text-black",
                                                    day_today: "bg-slate-700 text-white font-semibold",
                                                    day_outside: "text-slate-600 opacity-50",
                                                    day_disabled: "text-slate-600 opacity-50",
                                                    day_range_middle: "aria-selected:bg-slate-100 aria-selected:text-slate-900",
                                                    day_hidden: "invisible",
                                                }}
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div className="md:col-span-3">
                                    <p className="text-xs text-white/40 flex items-center gap-1">
                                        <Plus className="w-3 h-3" />
                                        Quando esta tarefa for marcada como "Concluída", um post será criado automaticamente no Calendário Social
                                    </p>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
                
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" className="border-white/10 text-white hover:bg-white/10" style={{ background: "rgba(255,255,255,0.04)" }} disabled={isSaving}>
                            Cancelar
                        </Button>
                    </DialogClose>
                    <Button 
                        onClick={handleSave} 
                        disabled={isSaving}
                        className="bg-white text-black hover:bg-white/90 font-semibold disabled:opacity-50"
                    >
                        {isSaving ? "Salvando..." : "Salvar"}
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}