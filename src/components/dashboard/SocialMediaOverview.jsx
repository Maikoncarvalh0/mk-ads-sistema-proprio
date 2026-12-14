import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Calendar, Share2, Clock, ArrowUpRight, Instagram, Facebook, Twitter, Linkedin } from "lucide-react";
import { format, isToday, isTomorrow } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

const platformIcons = {
  instagram: Instagram,
  facebook: Facebook,
  twitter: Twitter,
  linkedin: Linkedin
};

const platformColors = {
  instagram: "text-pink-400",
  facebook: "text-blue-400",
  twitter: "text-white/50",
  linkedin: "text-blue-500"
};

export default function SocialMediaOverview({ posts }) {
  const upcomingPosts = posts
    .filter(post => 
      post.status === 'scheduled' && 
      post.scheduled_date && 
      new Date(post.scheduled_date) > new Date()
    )
    .sort((a, b) => new Date(a.scheduled_date) - new Date(b.scheduled_date))
    .slice(0, 5);

  return (
    <Card className="glass-effect border-border">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span className="mk-section-title"><em>03</em>Cronograma social</span>
          <Link to={createPageUrl("SocialCalendar")}>
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white hover:bg-white/10">
              Ver calendário
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcomingPosts.length > 0 ? (
          upcomingPosts.map((post) => {
            const PlatformIcon = platformIcons[post.platform] || Share2;
            const scheduledDate = new Date(post.scheduled_date);
            
            return (
              <div key={post.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
                <div className="flex items-center gap-3 flex-1">
                  <div className="w-9 h-9 rounded-lg bg-white/10 flex items-center justify-center">
                    <PlatformIcon className={`w-4 h-4 ${platformColors[post.platform] || 'text-slate-400'}`} />
                  </div>
                  <div className="flex-1">
                    <p className="font-medium text-white text-sm truncate">
                      {post.title}
                    </p>
                    <div className="flex items-center gap-3 text-xs text-slate-400 mt-1">
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3 h-3" />
                        {format(scheduledDate, "dd/MM 'às' HH:mm", { locale: ptBR })}
                      </span>
                    </div>
                  </div>
                </div>
                 <Badge className="capitalize bg-surface text-slate-300 border-border">{post.platform}</Badge>
              </div>
            );
          })
        ) : (
          <div className="text-center py-8">
            <h3 className="text-lg font-semibold text-white">Nenhum post agendado</h3>
            <p className="text-slate-500 text-sm">Planeje seu próximo conteúdo.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}