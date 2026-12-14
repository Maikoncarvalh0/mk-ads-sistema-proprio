import React, { useState } from "react";
import { base44 } from "@/api/base44Client";
import { CheckCircle2, Circle, Clock, ChevronDown, ChevronUp, Sparkles } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const priorityColors = { high: "bg-red-500/20 text-red-300 border-red-500/30", medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30", low: "bg-green-500/20 text-green-300 border-green-500/30" };
const priorityLabel = { high: "Alta", medium: "Média", low: "Baixa" };
const statusIcon = { pending: <Circle className="w-4 h-4 text-slate-500" />, in_progress: <Clock className="w-4 h-4 text-yellow-400" />, done: <CheckCircle2 className="w-4 h-4 text-green-400" /> };
const statusLabel = { pending: "Pendente", in_progress: "Em andamento", done: "Concluído" };

export default function ActionPlanTracker({ reports, clients, onReportsChange }) {
  const [expanded, setExpanded] = useState({});

  const toggle = (id) => setExpanded(p => ({ ...p, [id]: !p[id] }));

  const cycleStatus = async (report, itemIdx) => {
    const order = ["pending", "in_progress", "done"];
    const current = report.action_plan[itemIdx].status || "pending";
    const next = order[(order.indexOf(current) + 1) % order.length];
    const updated = report.action_plan.map((item, i) => i === itemIdx ? { ...item, status: next } : item);
    await base44.entities.MeetingReport.update(report.id, { action_plan: updated });
    onReportsChange();
  };

  const getProgress = (report) => {
    const plan = report.action_plan || [];
    if (!plan.length) return 0;
    return Math.round((plan.filter(i => i.status === "done").length / plan.length) * 100);
  };

  const getClientName = (id) => clients.find(c => c.id === id)?.name || "Cliente";

  if (!reports.length) {
    return (
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <Sparkles className="w-12 h-12 text-[#C5CBD6]/30 mb-4" />
        <p className="text-slate-400">Nenhum relatório de reunião ainda.</p>
        <p className="text-sm text-slate-500 mt-1">Crie um novo relatório para gerar planos de ação com IA.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {reports.map(report => {
        const progress = getProgress(report);
        const isExp = expanded[report.id];
        const plan = report.action_plan || [];
        const done = plan.filter(i => i.status === "done").length;

        return (
          <div key={report.id} className="bg-white/5 border border-white/10 rounded-xl overflow-hidden">
            <div className="p-4 cursor-pointer hover:bg-white/5 transition-colors" onClick={() => toggle(report.id)}>
              <div className="flex items-start justify-between gap-3">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold text-[#C5CBD6] bg-[#C5CBD6]/10 px-2 py-0.5 rounded">{getClientName(report.client_id)}</span>
                    <span className="text-xs text-slate-400">{format(new Date(report.meeting_date + "T12:00:00"), "dd 'de' MMMM, yyyy", { locale: ptBR })}</span>
                  </div>
                  <p className="text-sm font-semibold text-white mt-1">{report.title}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <div className="flex-1 bg-white/10 rounded-full h-1.5">
                      <div className="bg-[#4E5D7A] h-1.5 rounded-full transition-all" style={{ width: `${progress}%` }} />
                    </div>
                    <span className="text-xs text-slate-400 whitespace-nowrap">{done}/{plan.length} concluídos</span>
                  </div>
                </div>
                {isExp ? <ChevronUp className="w-4 h-4 text-slate-400 mt-1" /> : <ChevronDown className="w-4 h-4 text-slate-400 mt-1" />}
              </div>
            </div>

            {isExp && (
              <div className="px-4 pb-4 space-y-2 border-t border-white/10 pt-3">
                {report.summary && (
                  <div className="bg-white/5 rounded-lg p-3 mb-3">
                    <p className="text-xs text-slate-400 mb-1 font-semibold uppercase tracking-wider">Resumo</p>
                    <p className="text-xs text-slate-300 leading-relaxed">{report.summary}</p>
                  </div>
                )}
                {plan.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-[#16181D] rounded-lg p-3 border border-white/10 cursor-pointer hover:border-white/20 transition-colors" onClick={() => cycleStatus(report, idx)}>
                    <div className="mt-0.5 flex-shrink-0">{statusIcon[item.status || "pending"]}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm ${item.status === "done" ? "line-through text-slate-500" : "text-white"}`}>{item.action}</p>
                      <div className="flex items-center gap-2 mt-1 flex-wrap">
                        {item.responsible && <span className="text-xs text-slate-400">{item.responsible}</span>}
                        {item.deadline && <span className="text-xs text-slate-500">• {item.deadline}</span>}
                        <span className="text-xs text-slate-500">• {statusLabel[item.status || "pending"]}</span>
                      </div>
                    </div>
                    <Badge className={`text-xs border flex-shrink-0 ${priorityColors[item.priority] || priorityColors.medium}`}>{priorityLabel[item.priority] || "Média"}</Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}