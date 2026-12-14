import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect, useCallback } from "react";
import MkStat, { MkStatGrid } from '@/components/mk/MkStat';
import { base44 } from "@/api/base44Client";
import {
  Plus, FolderKanban, Sparkles, Users, AlertTriangle,
  ArrowLeft, ChevronRight, Target, TrendingUp
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import ProjectKanban from "@/components/gestao/ProjectKanban";
import MeetingReportModal from "@/components/gestao/MeetingReportModal";
import ActionPlanTracker from "@/components/gestao/ActionPlanTracker";
import withAuth from "@/components/auth/withAuth";

// ── Client Card ───────────────────────────────────────────────────────────────
function ClientCard({ client, projects, tasks, reports, onSelect }) {
  const cp = projects.filter(p => p.client_id === client.id).length;
  const ct = tasks.filter(t => t.client_id === client.id && t.status !== "done").length;
  const overdue = tasks.filter(t => t.client_id === client.id && t.due_date && t.status !== "done" && new Date(t.due_date) < new Date()).length;
  const pendingAI = reports
    .filter(r => r.client_id === client.id)
    .reduce((acc, r) => acc + (r.action_plan || []).filter(i => i.status !== "done").length, 0);

  const initials = client.name.split(" ").slice(0, 2).map(w => w[0]).join("").toUpperCase();
  const colors = ["from-[#5B6B8C] to-[#3F4C66]", "from-[#5B6B8C] to-pink-600", "from-amber-500 to-orange-600", "from-emerald-500 to-teal-600", "from-rose-500 to-red-600"];
  const colorIdx = client.name.charCodeAt(0) % colors.length;


  return (
    <button
      onClick={() => onSelect(client)}
      className="group text-left w-full bg-[#16181D] hover:bg-[#1D1F24] border border-white/8 hover:border-[#C5CBD6]/30 rounded-2xl p-4 transition-all duration-200 hover:shadow-xl hover:shadow-[#C5CBD6]/5 overflow-hidden"
    >
      <div className="flex items-center gap-3">
        {/* Avatar */}
        <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${colors[colorIdx]} flex items-center justify-center flex-shrink-0 shadow-lg`}>
          <span className="text-white font-bold text-sm">{initials}</span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-white text-sm leading-tight truncate">{client.name}</p>
          {client.company && <p className="text-xs text-slate-500 mt-0.5 truncate">{client.company}</p>}
        </div>

        {overdue > 0 && (
          <span className="flex-shrink-0 text-[10px] bg-red-500/15 text-red-400 border border-red-500/25 px-1.5 py-0.5 rounded-full font-semibold whitespace-nowrap">
            ⚠ {overdue}
          </span>
        )}

        <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-[#C5CBD6] transition-colors flex-shrink-0" />
      </div>

      {/* Stats row */}
      <div className="flex items-center gap-4 mt-3 pt-3 border-t border-white/5">
        <div className="flex items-center gap-1.5">
          <FolderKanban className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-xs text-slate-400"><span className="font-semibold text-slate-300">{cp}</span> {cp === 1 ? "projeto" : "projetos"}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Target className="w-3.5 h-3.5 text-slate-600" />
          <span className="text-xs text-slate-400"><span className="font-semibold text-slate-300">{ct}</span> tarefas</span>
        </div>
        {pendingAI > 0 && (
          <div className="flex items-center gap-1.5 ml-auto">
            <Sparkles className="w-3.5 h-3.5 text-[#8A97B3]" />
            <span className="text-xs text-[#C5CBD6] font-semibold">{pendingAI} IA</span>
          </div>
        )}
      </div>
    </button>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
function GestaoClientesPage() {
  const [clients, setClients]   = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasks, setTasks]       = useState([]);
  const [reports, setReports]   = useState([]);
  const [users, setUsers]       = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const [selectedClient,  setSelectedClient]  = useState(null);
  const [selectedProject, setSelectedProject] = useState(null);
  const [activeTab, setActiveTab] = useState("projects");

  const [isNewProjectOpen,  setIsNewProjectOpen]  = useState(false);
  const [isMeetingModalOpen, setIsMeetingModalOpen] = useState(false);
  const [newProject, setNewProject] = useState({ name: "", description: "" });

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    const [c, p, t, r, u] = await Promise.all([
      base44.entities.Client.list(),
      base44.entities.Project.list(),
      base44.entities.ProjectTask.list(),
      base44.entities.MeetingReport.list("-meeting_date"),
      base44.entities.User.list().catch(() => []),
    ]);
    setClients(c); setProjects(p); setTasks(t); setReports(r); setUsers(u);
    setIsLoading(false);
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo

  useLiveRefresh(["clients", "projects", "project_tasks", "meeting_reports"], () => loadAll(true));

  const handleCreateProject = async () => {
    if (!newProject.name.trim() || !selectedClient) return;
    await base44.entities.Project.create({ ...newProject, client_id: selectedClient.id });
    setNewProject({ name: "", description: "" });
    setIsNewProjectOpen(false);
    loadAll();
  };

  const handleSaveReport = async (reportData) => {
    const saved = await base44.entities.MeetingReport.create(reportData);
    for (const item of reportData.action_plan || []) {
      await base44.entities.ProjectTask.create({
        title: item.action,
        project_id: reportData.project_id || projects.find(p => p.client_id === reportData.client_id)?.id || "",
        client_id: reportData.client_id,
        status: "todo",
        priority: item.priority || "medium",
        assigned_to: item.responsible || "",
        due_date: item.deadline?.match(/\d{4}-\d{2}-\d{2}/) ? item.deadline : undefined,
        source: "meeting_report",
        meeting_report_id: saved.id,
      });
    }
    setIsMeetingModalOpen(false);
    loadAll();
  };

  const clientProjects  = selectedClient ? projects.filter(p => p.client_id === selectedClient.id) : [];
  const projectTasks    = selectedProject ? tasks.filter(t => t.project_id === selectedProject.id) : [];
  const clientReports   = selectedClient ? reports.filter(r => r.client_id === selectedClient.id) : reports;
  const overdueTasks    = tasks.filter(t => t.due_date && t.status !== "done" && new Date(t.due_date) < new Date());

  if (isLoading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-[#C5CBD6] border-t-transparent rounded-full animate-spin" />
    </div>
  );

  // ── Detail view ─────────────────────────────────────────────────────────────
  if (selectedClient) {
    return (
      <div className="text-white">
        {/* Breadcrumb */}
        <div className="flex items-center gap-2 mb-6">
          <button
            onClick={() => { setSelectedClient(null); setSelectedProject(null); }}
            className="flex items-center gap-1.5 text-slate-500 hover:text-white text-sm transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Clientes
          </button>
          <span className="text-slate-700">/</span>
          <span className="text-slate-300 text-sm font-medium">{selectedClient.name}</span>
        </div>

        {/* Client hero */}
        <div className="bg-[#16181D] border border-white/8 rounded-2xl p-6 mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#5B6B8C] to-[#3F4C66] flex items-center justify-center shadow-lg">
                <span className="text-white font-bold text-xl">
                  {selectedClient.name.split(" ").slice(0,2).map(w=>w[0]).join("").toUpperCase()}
                </span>
              </div>
              <div>
                <h2 className="text-xl font-bold text-white">{selectedClient.name}</h2>
                {selectedClient.company && <p className="text-sm text-slate-400 mt-0.5">{selectedClient.company}</p>}
                <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-500">
                  <span>{clientProjects.length} projetos</span>
                  <span>·</span>
                  <span>{clientReports.length} reuniões</span>
                  <span>·</span>
                  <span>{tasks.filter(t=>t.client_id===selectedClient.id&&t.status!=="done").length} tarefas abertas</span>
                </div>
              </div>
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => setIsMeetingModalOpen(true)}
                className="border-[#C5CBD6]/30 text-[#C5CBD6] hover:bg-[#C5CBD6]/10 gap-2 h-9 text-xs"
              >
                <Sparkles className="w-3.5 h-3.5" /> Relatório IA
              </Button>
              <Button
                size="sm"
                onClick={() => setIsNewProjectOpen(true)}
                className="bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold gap-2 h-9 text-xs"
              >
                <Plus className="w-3.5 h-3.5" /> Novo Projeto
              </Button>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={v => { setActiveTab(v); setSelectedProject(null); }}>
          <TabsList className="bg-[#16181D] border border-white/8 rounded-xl h-10 p-1 mb-6">
            <TabsTrigger
              value="projects"
              className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-slate-500 rounded-lg text-xs font-medium gap-1.5 px-4"
            >
              <FolderKanban className="w-3.5 h-3.5" /> Projetos & Kanban
            </TabsTrigger>
            <TabsTrigger
              value="reports"
              className="data-[state=active]:bg-white/10 data-[state=active]:text-white text-slate-500 rounded-lg text-xs font-medium gap-1.5 px-4"
            >
              <Sparkles className="w-3.5 h-3.5" /> Planos de Ação IA
            </TabsTrigger>
          </TabsList>

          <TabsContent value="projects">
            {clientProjects.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 bg-[#16181D] border border-dashed border-white/10 rounded-2xl text-center">
                <FolderKanban className="w-10 h-10 text-slate-700 mb-3" />
                <p className="text-slate-300 font-semibold">Nenhum projeto criado</p>
                <p className="text-slate-600 text-sm mt-1">Crie o primeiro projeto para organizar as tarefas</p>
                <Button size="sm" onClick={() => setIsNewProjectOpen(true)} className="mt-4 bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold text-xs">
                  <Plus className="w-3.5 h-3.5 mr-1" /> Criar Projeto
                </Button>
              </div>
            ) : (
              <div className="space-y-5">
                {/* Project tabs */}
                <div className="flex gap-2 flex-wrap">
                  {clientProjects.map(p => {
                    const active = tasks.filter(t => t.project_id === p.id && t.status !== "done").length;
                    const done   = tasks.filter(t => t.project_id === p.id && t.status === "done").length;
                    const total  = active + done;
                    const pct    = total > 0 ? Math.round((done / total) * 100) : 0;
                    const isSel  = selectedProject?.id === p.id;
                    return (
                      <button
                        key={p.id}
                        onClick={() => setSelectedProject(p)}
                        className={`flex items-center gap-3 px-4 py-2.5 rounded-xl border text-left transition-all ${
                          isSel
                            ? "bg-[#C5CBD6]/15 border-[#C5CBD6]/40 text-white"
                            : "bg-[#16181D] border-white/8 text-slate-400 hover:text-white hover:border-white/15"
                        }`}
                      >
                        <div className={`w-2 h-2 rounded-full flex-shrink-0 ${isSel ? "bg-[#4E5D7A]" : "bg-slate-600"}`} />
                        <div>
                          <p className="text-sm font-semibold leading-none">{p.name}</p>
                          <p className="text-[10px] text-slate-500 mt-1">{pct}% concluído · {active} pendentes</p>
                        </div>
                      </button>
                    );
                  })}
                </div>

                {/* Progress bar for selected project */}
                {selectedProject && (() => {
                  const done  = tasks.filter(t => t.project_id === selectedProject.id && t.status === "done").length;
                  const total = tasks.filter(t => t.project_id === selectedProject.id).length;
                  const pct   = total > 0 ? Math.round((done / total) * 100) : 0;
                  return (
                    <div className="flex items-center gap-3 bg-[#16181D] border border-white/8 rounded-xl px-4 py-3">
                      <span className="text-xs text-slate-400 flex-shrink-0">{selectedProject.name}</span>
                      <div className="flex-1 h-1.5 bg-white/10 rounded-full overflow-hidden">
                        <div className="h-full bg-[#4E5D7A] rounded-full transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="text-xs text-[#C5CBD6] flex-shrink-0 font-semibold">{pct}%</span>
                    </div>
                  );
                })()}

                {selectedProject ? (
                  <ProjectKanban tasks={projectTasks} projectId={selectedProject.id} users={users} onTasksChange={loadAll} />
                ) : (
                  <div className="flex items-center justify-center py-12 bg-[#16181D] border border-dashed border-white/8 rounded-xl">
                    <p className="text-slate-600 text-sm">← Selecione um projeto para ver o Kanban</p>
                  </div>
                )}
              </div>
            )}
          </TabsContent>

          <TabsContent value="reports">
            <ActionPlanTracker reports={clientReports} clients={clients} onReportsChange={loadAll} />
          </TabsContent>
        </Tabs>

        {/* New Project Modal */}
        <Dialog open={isNewProjectOpen} onOpenChange={setIsNewProjectOpen}>
          <DialogContent className="bg-[#16181D] border-white/10 text-white max-w-md">
            <DialogHeader>
              <DialogTitle className="text-base">Novo Projeto — <span className="text-[#C5CBD6]">{selectedClient.name}</span></DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-2">
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block font-medium">Nome *</label>
                <Input
                  value={newProject.name}
                  onChange={e => setNewProject(p => ({ ...p, name: e.target.value }))}
                  onKeyDown={e => e.key === "Enter" && handleCreateProject()}
                  placeholder="Ex: Tráfego Pago, Redes Sociais..."
                  className="bg-white/5 border-white/10 text-white placeholder:text-slate-600 rounded-lg"
                />
              </div>
              <div>
                <label className="text-xs text-slate-400 mb-1.5 block font-medium">Descrição (opcional)</label>
                <Textarea
                  value={newProject.description}
                  onChange={e => setNewProject(p => ({ ...p, description: e.target.value }))}
                  placeholder="Objetivo do projeto..."
                  className="bg-white/5 border-white/10 text-white placeholder:text-slate-600 rounded-lg min-h-[80px]"
                />
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <Button variant="ghost" onClick={() => setIsNewProjectOpen(false)} className="text-slate-500 text-sm">Cancelar</Button>
                <Button onClick={handleCreateProject} disabled={!newProject.name} className="bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-bold text-sm">Criar Projeto</Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        <MeetingReportModal
          isOpen={isMeetingModalOpen}
          onClose={() => setIsMeetingModalOpen(false)}
          onSave={handleSaveReport}
          clients={clients} projects={projects} users={users}
        />
      </div>
    );
  }

  // ── Grid view (home) ─────────────────────────────────────────────────────────
  return (
    <div className="text-white">
      {/* Header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Gestão de Projetos</h1>
          <p className="text-slate-500 text-sm mt-0.5">Clique em um cliente para gerenciar projetos e reuniões</p>
        </div>
      </div>

      {/* Alert */}
      {overdueTasks.length > 0 && (
        <div className="flex items-center gap-3 bg-red-500/8 border border-red-500/20 rounded-xl p-4 mb-5">
          <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
          <p className="text-sm text-red-300">
            <strong>{overdueTasks.length} tarefa(s) em atraso</strong>
            <span className="text-red-400/70"> — {overdueTasks.slice(0,3).map(t=>t.title).join(", ")}{overdueTasks.length>3?" e mais...":""}</span>
          </p>
        </div>
      )}

      {/* Summary stats */}
      <div className="mb-6">
        <MkStatGrid cols={4}>
          <MkStat index={1} total={4} label="Clientes" value={clients.filter(c=>c.status!=="inactive").length} size="md" />
          <MkStat index={2} total={4} label="Projetos ativos" value={projects.filter(p=>p.status==="active").length} size="md" delay={60} />
          <MkStat index={3} total={4} label="Tarefas abertas" value={tasks.filter(t=>t.status!=="done").length} size="md" delay={120} />
          <MkStat index={4} total={4} label="Ações IA abertas" value={reports.reduce((a,r)=>a+(r.action_plan||[]).filter(i=>i.status!=="done").length,0)} size="md" delay={180} />
        </MkStatGrid>
      </div>

      {/* Client grid */}
      {clients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-24 bg-[#16181D] border border-dashed border-white/8 rounded-2xl text-center">
          <p className="text-slate-400 font-semibold">Nenhum cliente cadastrado</p>
          <p className="text-slate-600 text-sm mt-1">Vá em "Clientes" para cadastrar</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {clients.map(client => (
            <ClientCard
              key={client.id}
              client={client}
              projects={projects}
              tasks={tasks}
              reports={reports}
              onSelect={c => { setSelectedClient(c); setSelectedProject(null); setActiveTab("projects"); }}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export default withAuth(GestaoClientesPage);