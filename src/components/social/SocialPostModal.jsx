import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import NativeSelect from "@/components/ui/native-select";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar as CalendarIcon, Clock, Plus, Trash2, Hash } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const platformLabels = {
    instagram: "Instagram",
    facebook: "Facebook", 
    twitter: "Twitter",
    linkedin: "LinkedIn",
    tiktok: "TikTok",
    youtube: "YouTube"
};

const postTypeLabels = {
    feed_image: "Post com Imagem",
    feed_video: "Post com Vídeo", 
    reels: "Reels",
    stories: "Stories",
    carousel: "Carrossel",
    text: "Só Texto"
};

const statusLabels = {
    to_do: "A Fazer",
    in_production: "Em Produção",
    for_approval: "Para Aprovação", 
    scheduled: "Agendado",
    published: "Publicado",
    cancelled: "Cancelado"
};

const priorityLabels = {
    low: "Baixa",
    medium: "Média",
    high: "Alta", 
    urgent: "Urgente"
};

const defaultChecklist = [
    { item: "Briefing", completed: false },
    { item: "Copy/Texto", completed: false },
    { item: "Design/Arte", completed: false },
    { item: "Aprovação Cliente", completed: false },
    { item: "Agendamento", completed: false }
];

export default function SocialPostModal({ isOpen, onClose, onSave, onDelete, post, clients, day }) {
    const [currentPost, setCurrentPost] = useState({
        title: "",
        client_id: "",
        platform: "instagram",
        post_type: "feed_image",
        caption: "",
        scheduled_date: day || new Date(),
        status: "to_do",
        checklist: defaultChecklist,
        media_url: "",
        internal_notes: "",
        hashtags: [],
        priority: "medium"
    });
    const [newHashtag, setNewHashtag] = useState("");
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (isOpen) {
            if (post) {
                setCurrentPost({
                    ...post,
                    scheduled_date: new Date(post.scheduled_date),
                    checklist: post.checklist || defaultChecklist,
                    hashtags: post.hashtags || []
                });
            } else {
                setCurrentPost({
                    title: "",
                    client_id: "",
                    platform: "instagram",
                    post_type: "feed_image", 
                    caption: "",
                    scheduled_date: day || new Date(),
                    status: "to_do",
                    checklist: defaultChecklist,
                    media_url: "",
                    internal_notes: "",
                    hashtags: [],
                    priority: "medium"
                });
            }
        }
        setIsSaving(false);
    }, [post, isOpen, day]);

    const handleSave = async () => {
        if (isSaving) return;
        
        if (!currentPost.title.trim()) {
            alert("O título é obrigatório!");
            return;
        }

        setIsSaving(true);
        
        try {
            const dataToSave = {
                ...currentPost,
                scheduled_date: currentPost.scheduled_date.toISOString()
            };
            
            await onSave(dataToSave);
            onClose();
        } catch (error) {
            console.error('Erro ao salvar post:', error);
        } finally {
            setIsSaving(false);
        }
    };

    const handleChecklistChange = (index, completed) => {
        const updatedChecklist = [...currentPost.checklist];
        updatedChecklist[index].completed = completed;
        setCurrentPost(prev => ({ ...prev, checklist: updatedChecklist }));
    };

    const addHashtag = () => {
        if (newHashtag.trim() && !currentPost.hashtags.includes(newHashtag.trim())) {
            setCurrentPost(prev => ({
                ...prev,
                hashtags: [...prev.hashtags, newHashtag.trim()]
            }));
            setNewHashtag("");
        }
    };

    const removeHashtag = (tag) => {
        setCurrentPost(prev => ({
            ...prev,
            hashtags: prev.hashtags.filter(h => h !== tag)
        }));
    };

    const getClientName = (clientId) => {
        const client = clients.find(c => c.id === clientId);
        return client ? (client.company || client.name) : '';
    };

    if (!isOpen) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-effect border-white/10 text-white sm:max-w-[700px] max-h-[90vh] overflow-hidden backdrop-blur-xl bg-black/30">
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                        {post ? "Editar Post" : "Novo Post"}
                        {currentPost.client_id && (
                            <Badge variant="outline" className="text-xs">
                                {getClientName(currentPost.client_id)}
                            </Badge>
                        )}
                    </DialogTitle>
                </DialogHeader>

                <Tabs defaultValue="details" className="py-4 max-h-[60vh] overflow-y-auto">
                    <TabsList className="grid w-full grid-cols-3 glass-effect">
                        <TabsTrigger value="details" className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-white/10">Detalhes</TabsTrigger>
                        <TabsTrigger value="content" className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-white/10">Conteúdo</TabsTrigger>
                        <TabsTrigger value="checklist" className="text-slate-400 data-[state=active]:text-white data-[state=active]:bg-white/10">Checklist</TabsTrigger>
                    </TabsList>

                    <TabsContent value="details" className="space-y-4 mt-4">
                        <div className="grid gap-4">
                            <div className="grid gap-2">
                                <Label className="text-white font-medium">Título *</Label>
                                <Input
                                    value={currentPost.title}
                                    onChange={(e) => setCurrentPost(prev => ({ ...prev, title: e.target.value }))}
                                    className="glass-effect border-white/20 text-white placeholder:text-slate-400 bg-black/20"
                                    placeholder="Ex: Post sobre novo produto"
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Cliente</Label>
                                    <Select value={currentPost.client_id} onValueChange={(v) => setCurrentPost(prev => ({ ...prev, client_id: v }))}>
                                        <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                                            <SelectValue placeholder="Selecionar cliente" />
                                        </SelectTrigger>
                                        <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            {clients.map(client => (
                                                <SelectItem key={client.id} value={client.id} className="text-white hover:bg-white/10">
                                                    {client.company || client.name}
                                                </SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Prioridade</Label>
                                    <Select value={currentPost.priority} onValueChange={(v) => setCurrentPost(prev => ({ ...prev, priority: v }))}>
                                        <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            {Object.entries(priorityLabels).map(([value, label]) => (
                                                <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Plataforma</Label>
                                    <Select value={currentPost.platform} onValueChange={(v) => setCurrentPost(prev => ({ ...prev, platform: v }))}>
                                        <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            {Object.entries(platformLabels).map(([value, label]) => (
                                                <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>

                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Tipo de Post</Label>
                                    <Select value={currentPost.post_type} onValueChange={(v) => setCurrentPost(prev => ({ ...prev, post_type: v }))}>
                                        <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            {Object.entries(postTypeLabels).map(([value, label]) => (
                                                <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Data e Hora</Label>
                                    <Popover>
                                        <PopoverTrigger asChild>
                                            <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start bg-black/20">
                                                <CalendarIcon className="mr-2 h-4 w-4" />
                                                {format(currentPost.scheduled_date, "dd/MM/yyyy", { locale: ptBR })}
                                            </Button>
                                        </PopoverTrigger>
                                        <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            <Calendar
                                                mode="single"
                                                selected={currentPost.scheduled_date}
                                                onSelect={(date) => {
                                                    if (date) {
                                                        const newDate = new Date(date);
                                                        newDate.setHours(currentPost.scheduled_date.getHours());
                                                        newDate.setMinutes(currentPost.scheduled_date.getMinutes());
                                                        setCurrentPost(prev => ({ ...prev, scheduled_date: newDate }));
                                                    }
                                                }}
                                                className="text-white"
                                            />
                                        </PopoverContent>
                                    </Popover>
                                </div>

                                <div className="grid gap-2">
                                    <Label className="text-white font-medium">Status</Label>
                                    <Select value={currentPost.status} onValueChange={(v) => setCurrentPost(prev => ({ ...prev, status: v }))}>
                                        <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                                            <SelectValue />
                                        </SelectTrigger>
                                        <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                            {Object.entries(statusLabels).map(([value, label]) => (
                                                <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label className="text-white font-medium">Hora</Label>
                                <div className="flex gap-2">
                                    <Input
                                        type="number"
                                        value={currentPost.scheduled_date.getHours()}
                                        onChange={(e) => {
                                            const newDate = new Date(currentPost.scheduled_date);
                                            newDate.setHours(parseInt(e.target.value) || 0);
                                            setCurrentPost(prev => ({ ...prev, scheduled_date: newDate }));
                                        }}
                                        min="0"
                                        max="23"
                                        className="glass-effect border-white/20 text-white bg-black/20 w-20"
                                    />
                                    <span className="text-white self-center">:</span>
                                    <Input
                                        type="number"
                                        value={currentPost.scheduled_date.getMinutes()}
                                        onChange={(e) => {
                                            const newDate = new Date(currentPost.scheduled_date);
                                            newDate.setMinutes(parseInt(e.target.value) || 0);
                                            setCurrentPost(prev => ({ ...prev, scheduled_date: newDate }));
                                        }}
                                        min="0"
                                        max="59"
                                        className="glass-effect border-white/20 text-white bg-black/20 w-20"
                                    />
                                </div>
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="content" className="space-y-4 mt-4">
                        <div className="grid gap-4">
                            <div className="grid gap-2">
                                <Label className="text-white font-medium">Legenda/Caption</Label>
                                <Textarea
                                    value={currentPost.caption}
                                    onChange={(e) => setCurrentPost(prev => ({ ...prev, caption: e.target.value }))}
                                    className="glass-effect border-white/20 text-white placeholder:text-slate-400 bg-black/20 h-32"
                                    placeholder="Escreva a legenda do post..."
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label className="text-white font-medium">Hashtags</Label>
                                <div className="flex gap-2">
                                    <Input
                                        value={newHashtag}
                                        onChange={(e) => setNewHashtag(e.target.value)}
                                        onKeyPress={(e) => e.key === 'Enter' && addHashtag()}
                                        className="glass-effect border-white/20 text-white placeholder:text-slate-400 bg-black/20"
                                        placeholder="Digite uma hashtag..."
                                    />
                                    <Button onClick={addHashtag} size="icon" className="bg-white/10 hover:bg-white/15 text-white/70 border border-white/20">
                                        <Plus className="w-4 h-4" />
                                    </Button>
                                </div>
                                <div className="flex flex-wrap gap-2 mt-2">
                                    {currentPost.hashtags.map((tag, index) => (
                                        <Badge key={index} variant="outline" className="bg-white/10 text-white/70 border-white/20">
                                            <Hash className="w-3 h-3 mr-1" />
                                            {tag}
                                            <Button
                                                onClick={() => removeHashtag(tag)}
                                                size="icon"
                                                className="w-4 h-4 ml-1 p-0 bg-transparent hover:bg-red-500/20"
                                            >
                                                <Trash2 className="w-2 h-2" />
                                            </Button>
                                        </Badge>
                                    ))}
                                </div>
                            </div>

                            <div className="grid gap-2">
                                <Label className="text-white font-medium">URL da Mídia</Label>
                                <Input
                                    value={currentPost.media_url}
                                    onChange={(e) => setCurrentPost(prev => ({ ...prev, media_url: e.target.value }))}
                                    className="glass-effect border-white/20 text-white placeholder:text-slate-400 bg-black/20"
                                    placeholder="https://..."
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label className="text-white font-medium">Observações Internas</Label>
                                <Textarea
                                    value={currentPost.internal_notes}
                                    onChange={(e) => setCurrentPost(prev => ({ ...prev, internal_notes: e.target.value }))}
                                    className="glass-effect border-white/20 text-white placeholder:text-slate-400 bg-black/20 h-24"
                                    placeholder="Anotações para a equipe..."
                                />
                            </div>
                        </div>
                    </TabsContent>

                    <TabsContent value="checklist" className="space-y-4 mt-4">
                        <div className="space-y-3">
                            <Label className="text-white font-medium">Progresso do Post</Label>
                            {currentPost.checklist.map((item, index) => (
                                <div key={index} className="flex items-center space-x-3 p-3 rounded-lg bg-white/5">
                                    <Checkbox
                                        id={`checklist-${index}`}
                                        checked={item.completed}
                                        onCheckedChange={(checked) => handleChecklistChange(index, checked)}
                                        className="border-white/30 data-[state=checked]:bg-white data-[state=checked]:border-white"
                                    />
                                    <Label
                                        htmlFor={`checklist-${index}`}
                                        className={`flex-1 cursor-pointer ${item.completed ? 'line-through text-slate-400' : 'text-white'}`}
                                    >
                                        {item.item}
                                    </Label>
                                </div>
                            ))}
                            
                            <div className="mt-4 p-3 rounded-lg bg-white/5 border border-white/10">
                                <div className="flex items-center justify-between text-sm mb-2">
                                    <span className="text-white/60 font-medium">Progresso Total</span>
                                    <span className="text-white">
                                        {currentPost.checklist.filter(item => item.completed).length}/{currentPost.checklist.length}
                                    </span>
                                </div>
                                <div className="w-full bg-slate-700 rounded-full h-2">
                                    <div 
                                        className="bg-white/70 h-2 rounded-full transition-all duration-300" 
                                        style={{ 
                                            width: `${(currentPost.checklist.filter(item => item.completed).length / currentPost.checklist.length) * 100}%` 
                                        }}
                                    />
                                </div>
                            </div>
                        </div>
                    </TabsContent>
                </Tabs>

                <DialogFooter className="border-t border-white/10 pt-4">
                    {post && onDelete && (
                        <Button 
                            onClick={() => onDelete(post.id)} 
                            variant="outline" 
                            className="bg-red-500/20 hover:bg-red-500/40 text-red-400 border-red-500/30"
                        >
                            <Trash2 className="w-4 h-4 mr-2" />
                            Excluir
                        </Button>
                    )}
                    <DialogClose asChild>
                        <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20" disabled={isSaving}>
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