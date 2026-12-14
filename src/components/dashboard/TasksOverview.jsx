import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CheckSquare, Clock, Plus, ArrowUpRight } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";
import { Badge } from "@/components/ui/badge";

export default function TasksOverview({ tasks }) {
  const upcomingTasks = tasks
    .filter(t => t.status === 'pending' || t.status === 'in_progress')
    .sort((a,b) => new Date(a.due_date) - new Date(b.due_date))
    .slice(0, 5);

  return (
    <Card className="glass-effect border-border h-full">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span className="mk-section-title"><em>01</em>Próximas tarefas</span>
          <Link to={createPageUrl("Tasks")}>
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white hover:bg-white/10">
              Ver quadro
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {upcomingTasks.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold text-white">Tudo em ordem!</h3>
            <p className="text-slate-500">Nenhuma tarefa pendente no momento.</p>
             <Link to={createPageUrl("Tasks")} className="mt-4 inline-block">
              <Button className="bg-white/10 hover:bg-white/15 text-white/70 font-semibold border border-white/20">
                <Plus className="w-4 h-4 mr-2" />
                Criar Tarefa
              </Button>
            </Link>
          </div>
        ) : (
          upcomingTasks.map((task) => (
            <div key={task.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors">
              <div className="flex-1">
                <p className="font-medium text-white text-sm">{task.title}</p>
                <p className="text-xs text-slate-400">{task.description || "Sem descrição"}</p>
              </div>
              <div className="flex items-center gap-3">
                {task.priority && <Badge className="capitalize bg-surface text-slate-300 border-border">{task.priority}</Badge>}
                {task.due_date && <span className="text-xs text-slate-500">{new Date(task.due_date).toLocaleDateString('pt-BR', {day: '2-digit', month: 'short'})}</span>}
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}