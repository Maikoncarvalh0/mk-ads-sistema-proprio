import React from 'react';
import { Badge } from '@/components/ui/badge';
import { 
    Instagram, 
    Facebook, 
    Twitter, 
    Linkedin, 
    Music, 
    Youtube,
    Image as ImageIcon,
    Video,
    Film,
    FileText,
    MoreHorizontal,
    Clock,
    CheckCircle2,
    AlertCircle,
    Pause,
    Play
} from 'lucide-react';

const platformIcons = {
    instagram: Instagram,
    facebook: Facebook,
    twitter: Twitter,
    linkedin: Linkedin,
    tiktok: Music,
    youtube: Youtube
};

const platformColors = {
    instagram: "bg-gradient-to-r from-pink-500 to-orange-500",
    facebook: "bg-blue-600",
    twitter: "bg-sky-500",
    linkedin: "bg-blue-700",
    tiktok: "bg-black",
    youtube: "bg-red-600"
};

const typeIcons = {
    feed_image: ImageIcon,
    feed_video: Video,
    reels: Film,
    stories: FileText,
    carousel: MoreHorizontal,
    text: FileText
};

const statusConfig = {
    to_do: { color: "bg-gray-500/20 text-gray-400 border-gray-500/30", icon: Clock, label: "A Fazer" },
    in_production: { color: "bg-blue-500/20 text-blue-400 border-blue-500/30", icon: Play, label: "Produção" },
    for_approval: { color: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30", icon: AlertCircle, label: "Aprovação" },
    scheduled: { color: "bg-purple-500/20 text-purple-400 border-purple-500/30", icon: Clock, label: "Agendado" },
    published: { color: "bg-green-500/20 text-green-400 border-green-500/30", icon: CheckCircle2, label: "Publicado" },
    cancelled: { color: "bg-red-500/20 text-red-400 border-red-500/30", icon: Pause, label: "Cancelado" }
};

const priorityColors = {
    low: "border-l-blue-400",
    medium: "border-l-yellow-400",
    high: "border-l-orange-400",
    urgent: "border-l-red-400"
};

export default function SocialPostCard({ post, onClick, client }) {
    const PlatformIcon = platformIcons[post.platform];
    const TypeIcon = typeIcons[post.post_type];
    const statusInfo = statusConfig[post.status];
    const StatusIcon = statusInfo.icon;
    
    const completedItems = post.checklist ? post.checklist.filter(item => item.completed).length : 0;
    const totalItems = post.checklist ? post.checklist.length : 0;
    const progress = totalItems > 0 ? (completedItems / totalItems) * 100 : 0;
    
    const clientName = client ? (client.company || client.name) : 'Cliente';

    return (
        <div 
            onClick={onClick}
            className={`p-2 rounded-lg bg-gradient-to-r from-slate-800/90 to-slate-700/90 border-l-4 ${priorityColors[post.priority || 'medium']} hover:from-slate-700/90 hover:to-slate-600/90 cursor-pointer transition-all duration-200 backdrop-blur-sm`}
        >
            {/* Header com plataforma e tipo */}
            <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1">
                    <div className={`w-5 h-5 rounded-full ${platformColors[post.platform]} flex items-center justify-center p-1`}>
                        <PlatformIcon className="w-3 h-3 text-white" />
                    </div>
                    <TypeIcon className="w-3 h-3 text-slate-400" />
                </div>
                <Badge className={`text-xs px-1 py-0 ${statusInfo.color}`}>
                    <StatusIcon className="w-2 h-2 mr-1" />
                    {statusInfo.label}
                </Badge>
            </div>

            {/* Título do post */}
            <h4 className="text-xs font-medium text-white mb-1 line-clamp-2 leading-tight">
                {post.title}
            </h4>

            {/* Cliente */}
            <p className="text-xs text-slate-400 mb-2 truncate">
                {clientName}
            </p>

            {/* Progress do checklist */}
            {totalItems > 0 && (
                <div className="mb-2">
                    <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-slate-400">Progresso</span>
                        <span className="text-slate-300">{completedItems}/{totalItems}</span>
                    </div>
                    <div className="w-full bg-slate-700 rounded-full h-1">
                        <div 
                            className="bg-white/70 h-1 rounded-full transition-all duration-300" 
                            style={{ width: `${progress}%` }}
                        />
                    </div>
                </div>
            )}

            {/* Hora */}
            <div className="text-xs text-slate-500">
                {new Date(post.scheduled_date).toLocaleTimeString('pt-BR', { 
                    hour: '2-digit', 
                    minute: '2-digit' 
                })}
            </div>
        </div>
    );
}