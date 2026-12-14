import React, { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { base44 } from "@/api/base44Client";
import { Loader2, Sparkles, CheckCircle2, Circle, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const priorityColors = { high: "bg-red-500/20 text-red-300 border-red-500/30", medium: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30", low: "bg-green-500/20 text-green-300 border-green-500/30" };
const priorityLabel = { high: "Alta", medium: "Média", low: "Baixa" };

export default function MeetingReportModal({ isOpen, onClose, onSave, clients, projects, users }) {
  const [step, setStep] = useState("form"); // form | generating | review
  const [form, setForm] = useState({ client_id: "", project_id: "", meeting_date: new Date().toISOString().split("T")[0], title: "", raw_notes: "", participants: "" });
  const [actionPlan, setActionPlan] = useState([]);
  const [summary, setSummary] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const clientProjects = projects.filter(p => p.client_id === form.client_id && p.status === "active");

  const handleGeneratePlan = async () => {
    if (!form.raw_notes.trim()) return;
    setIsLoading(true);
    setStep("generating");
    try {
      const clientName = clients.find(c => c.id === form.client_id)?.name || "Cliente";
      const result = await base44.integrations.Core.InvokeLLM({
        prompt: `Você é um assistente especializado em agências de marketing digital.
        
Com base nas notas da reunião abaixo, crie:
1. Um RESUMO executivo da reunião (2-4 parágrafos)
2. Um PLANO DE AÇÃO detalhado com todas as ações identificadas

DADOS DA REUNIÃO:
- Cliente: ${clientName}
- Data: ${form.meeting_date}
- Título: ${form.title}
- Notas: ${form.raw_notes}

Retorne um JSON com:
{
  "summary": "resumo executivo...",
  "action_plan": [
    {
      "action": "descrição clara da ação",
      "responsible": "nome ou cargo responsável",
      "deadline": "YYYY-MM-DD ou descrição do prazo",
      "priority": "high|medium|low"
    }
  ]
}

Seja específico e prático. Extraia TODAS as ações mencionadas, implícitas ou explícitas.`,
        response_json_schema: {
          type: "object",
          properties: {
            summary: { type: "string" },
            action_plan: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  action: { type: "string" },
                  responsible: { type: "string" },
                  deadline: { type: "string" },
                  priority: { type: "string" }
                }
              }
            }
          }
        }
      });
      setSummary(result.summary || "");
      setActionPlan((result.action_plan || []).map(item => ({ ...item, status: "pending" })));
      setStep("review");
    } catch (e) {
      console.error(e);
      setStep("form");
    } finally {
      setIsLoading(false);
    }
  };

  const toggleItemStatus = (idx) => {
    setActionPlan(prev => prev.map((item, i) => {
      if (i !== idx) return item;
      const next = item.status === "pending" ? "in_progress" : item.status === "in_progress" ? "done" : "pending";
      return { ...item, status: next };
    }));
  };

  const handleSave = async () => {
    await onSave({ ...form, action_plan: actionPlan, summary, participants: form.participants.split(",").map(s => s.trim()).filter(Boolean) });
    setStep("form");
    setForm({ client_id: "", project_id: "", meeting_date: new Date().toISOString().split("T")[0], title: "", raw_notes: "", participants: "" });
    setActionPlan([]);
    setSummary("");
  };

  const statusIcon = (s) => s === "done" ? <CheckCircle2 className="w-4 h-4 text-green-400" /> : s === "in_progress" ? <Clock className="w-4 h-4 text-yellow-400" /> : <Circle className="w-4 h-4 text-slate-500" />;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#16181D] border-white/10 text-white max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#C5CBD6]" />
            {step === "review" ? "Plano de Ação Gerado" : "Novo Relatório de Reunião"}
          </DialogTitle>
        </DialogHeader>

        {step === "generating" && (
          <div className="flex flex-col items-center gap-4 py-12">
            <Loader2 className="w-10 h-10 text-[#C5CBD6] animate-spin" />
            <p className="text-slate-300">Analisando reunião e gerando plano de ação...</p>
          </div>
        )}

        {step === "form" && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Cliente *</label>
                <select value={form.client_id} onChange={e => setForm(p => ({ ...p, client_id: e.target.value, project_id: "" }))} className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm text-white">
                  <option value="">Selecione...</option>
                  {clients.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Projeto (opcional)</label>
                <select value={form.project_id} onChange={e => setForm(p => ({ ...p, project_id: e.target.value }))} className="w-full bg-white/5 border border-white/10 rounded-md px-3 py-2 text-sm text-white" disabled={!form.client_id}>
                  <option value="">Geral</option>
                  {clientProjects.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Data da Reunião</label>
                <Input type="date" value={form.meeting_date} onChange={e => setForm(p => ({ ...p, meeting_date: e.target.value }))} className="bg-white/5 border-white/10 text-white" />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1 block">Participantes</label>
                <Input placeholder="João, Maria, Pedro..." value={form.participants} onChange={e => setForm(p => ({ ...p, participants: e.target.value }))} className="bg-white/5 border-white/10 text-white placeholder:text-slate-500" />
              </div>
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Título da Reunião *</label>
              <Input placeholder="Ex: Reunião de alinhamento mensal" value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} className="bg-white/5 border-white/10 text-white placeholder:text-slate-500" />
            </div>
            <div>
              <label className="text-xs text-slate-400 mb-1 block">Notas da Reunião *</label>
              <Textarea placeholder="Cole ou digite aqui tudo o que foi discutido na reunião. A IA vai extrair o plano de ação automaticamente..." value={form.raw_notes} onChange={e => setForm(p => ({ ...p, raw_notes: e.target.value }))} className="bg-white/5 border-white/10 text-white placeholder:text-slate-500 min-h-[180px]" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button variant="ghost" onClick={onClose} className="text-slate-400 hover:text-white">Cancelar</Button>
              <Button onClick={handleGeneratePlan} disabled={!form.client_id || !form.title || !form.raw_notes} className="bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold gap-2">
                <Sparkles className="w-4 h-4" /> Gerar Plano de Ação
              </Button>
            </div>
          </div>
        )}

        {step === "review" && (
          <div className="space-y-5">
            <div className="bg-white/5 rounded-lg p-4 border border-white/10">
              <p className="text-xs text-slate-400 mb-2 font-semibold uppercase tracking-wider">Resumo da Reunião</p>
              <p className="text-sm text-slate-200 leading-relaxed">{summary}</p>
            </div>

            <div>
              <p className="text-xs text-slate-400 mb-3 font-semibold uppercase tracking-wider">Plano de Ação ({actionPlan.length} itens)</p>
              <div className="space-y-2">
                {actionPlan.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3 bg-white/5 rounded-lg p-3 border border-white/10 hover:border-white/20 transition-colors cursor-pointer" onClick={() => toggleItemStatus(idx)}>
                    <div className="mt-0.5">{statusIcon(item.status)}</div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm font-medium ${item.status === "done" ? "line-through text-slate-500" : "text-white"}`}>{item.action}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {item.responsible && <span className="text-xs text-slate-400">{item.responsible}</span>}
                        {item.deadline && <span className="text-xs text-slate-500">• {item.deadline}</span>}
                      </div>
                    </div>
                    <Badge className={`text-xs border ${priorityColors[item.priority] || priorityColors.medium}`}>{priorityLabel[item.priority] || item.priority}</Badge>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex justify-between gap-2 pt-2">
              <Button variant="ghost" onClick={() => setStep("form")} className="text-slate-400 hover:text-white">← Voltar</Button>
              <Button onClick={handleSave} className="bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold">Salvar Relatório</Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}