import React, { useState } from "react";
import { DragDropContext, Droppable, Draggable } from "@hello-pangea/dnd";
import { base44 } from "@/api/base44Client";
import { Plus, X, Calendar, Flag, Sparkles, CheckCircle2, GripVertical } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

const COLUMNS = [
  { id: "todo",        label: "A Fazer",      color: "#64748b", dot: "bg-slate-400",  bg: "bg-slate-500/10" },
  { id: "in_progress", label: "Em Andamento", color: "#3b82f6", dot: "bg-[#4E5D7A]",   bg: "bg-[#C5CBD6]/10"  },
  { id: "review",      label: "Em Revisão",   color: "#f59e0b", dot: "bg-yellow-400", bg: "bg-yellow-500/10"},
  { id: "done",        label: "Concluído",    color: "#22c55e", dot: "bg-green-400",  bg: "bg-green-500/10" },
];

const PRIORITY = {
  high:   { label: "Alta",  cls: "bg-red-500/15 text-red-400 border-red-500/25" },
  medium: { label: "Média", cls: "bg-amber-500/15 text-amber-400 border-amber-500/25" },
  low:    { label: "Baixa", cls: "bg-emerald-500/15 text-emerald-400 border-emerald-500/25" },
};

function TaskCard({ task, index, onDelete, onMarkDone }) {
  const isOverdue = task.due_date && task.status !== "done" && new Date(task.due_date) < new Date();
  const isDone    = task.status === "done";
  const prio      = PRIORITY[task.priority] || PRIORITY.medium;

  return (
    <Draggable draggableId={task.id} index={index}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          className={`group relative bg-[#1D1F24] rounded-xl border transition-colors ${
            snapshot.isDragging
              ? "border-[#C5CBD6]/60 shadow-2xl shadow-[#C5CBD6]/10 rotate-1"
              : isOverdue
              ? "border-red-500/30 hover:border-red-500/50"
              : isDone
              ? "border-white/5"
              : "border-white/8 hover:border-white/18"
          }`}
        >
          {/* Left accent bar */}
          <div className={`absolute left-0 top-0 bottom-0 w-[3px] rounded-l-xl ${
            task.priority === "high" ? "bg-red-500" :
            task.priority === "low"  ? "bg-emerald-500" : "bg-amber-500"
          }`} />

          <div className="pl-4 pr-3 py-3">
            {/* Drag handle + delete */}
            <div className="flex items-start justify-between gap-1 mb-2">
              <div {...provided.dragHandleProps} className="mt-0.5 text-slate-700 hover:text-slate-400 cursor-grab active:cursor-grabbing">
                <GripVertical className="w-3.5 h-3.5" />
              </div>
              <button
                onClick={() => onDelete(task.id)}
                className="opacity-0 group-hover:opacity-100 text-slate-600 hover:text-red-400 transition-all ml-auto"
              >
                <X className="w-3 h-3" />
              </button>
            </div>

            {/* Title */}
            <p className={`text-sm leading-snug font-medium ${isDone ? "line-through text-slate-500" : "text-slate-100"}`}>
              {task.title}
            </p>

            {/* Badges */}
            <div className="flex flex-wrap items-center gap-1.5 mt-2">
              <span className={`inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded-md border ${prio.cls}`}>
                <Flag className="w-2.5 h-2.5" />{prio.label}
              </span>

              {task.due_date && (
                <span className={`inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md border ${
                  isOverdue ? "bg-red-500/15 text-red-400 border-red-500/25" : "bg-white/5 text-slate-500 border-white/10"
                }`}>
                  <Calendar className="w-2.5 h-2.5" />
                  {new Date(task.due_date + "T12:00:00").toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })}
                  {isOverdue && " ⚠"}
                </span>
              )}

              {task.source === "meeting_report" && (
                <span className="inline-flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-[#C5CBD6]/10 text-[#C5CBD6] border border-[#C5CBD6]/20">
                  <Sparkles className="w-2.5 h-2.5" />IA
                </span>
              )}
            </div>

            {/* Quick done button */}
            {!isDone && (
              <button
                onClick={() => onMarkDone(task)}
                className="mt-2 flex items-center gap-1 text-[10px] text-slate-600 hover:text-emerald-400 transition-colors"
              >
                <CheckCircle2 className="w-3 h-3" /> Marcar como concluído
              </button>
            )}
          </div>
        </div>
      )}
    </Draggable>
  );
}

export default function ProjectKanban({ tasks, projectId, onTasksChange }) {
  const [addingCol, setAddingCol] = useState(null);
  const [newTitle,  setNewTitle]  = useState("");

  const tasksByCol = (colId) => tasks.filter(t => t.status === colId);

  const handleDragEnd = async (result) => {
    const { source, destination, draggableId } = result;
    if (!destination || (source.droppableId === destination.droppableId && source.index === destination.index)) return;

    const newStatus = destination.droppableId;
    const update = { status: newStatus };
    if (newStatus === "done") update.completed_date = new Date().toISOString().split("T")[0];
    await base44.entities.ProjectTask.update(draggableId, update);
    onTasksChange();
  };

  const handleMarkDone = async (task) => {
    await base44.entities.ProjectTask.update(task.id, {
      status: "done",
      completed_date: new Date().toISOString().split("T")[0],
    });
    onTasksChange();
  };

  const handleDelete = async (id) => {
    await base44.entities.ProjectTask.delete(id);
    onTasksChange();
  };

  const handleAddTask = async (colId) => {
    if (!newTitle.trim()) return;
    await base44.entities.ProjectTask.create({ title: newTitle, project_id: projectId, status: colId, priority: "medium" });
    setNewTitle("");
    setAddingCol(null);
    onTasksChange();
  };

  return (
    <DragDropContext onDragEnd={handleDragEnd}>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        {COLUMNS.map(col => {
          const colTasks = tasksByCol(col.id);
          return (
            <div key={col.id} className="flex flex-col">
              {/* Column header */}
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${col.dot}`} />
                  <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">{col.label}</span>
                </div>
                <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${col.bg} text-slate-400`}>
                  {colTasks.length}
                </span>
              </div>

              {/* Top color bar */}
              <div className="h-0.5 rounded-full mb-3" style={{ backgroundColor: col.color, opacity: 0.5 }} />

              {/* Droppable zone */}
              <Droppable droppableId={col.id}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.droppableProps}
                    className={`flex-1 space-y-2 rounded-xl min-h-[120px] p-2 transition-colors ${
                      snapshot.isDraggingOver ? "bg-white/5 ring-1 ring-white/10" : ""
                    }`}
                  >
                    {colTasks.map((task, index) => (
                      <TaskCard
                        key={task.id}
                        task={task}
                        index={index}
                        onDelete={handleDelete}
                        onMarkDone={handleMarkDone}
                      />
                    ))}
                    {provided.placeholder}
                  </div>
                )}
              </Droppable>

              {/* Add task */}
              <div className="mt-2">
                {addingCol === col.id ? (
                  <div className="space-y-2 p-2 bg-white/5 rounded-xl border border-white/10">
                    <Input
                      autoFocus
                      value={newTitle}
                      onChange={e => setNewTitle(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === "Enter") handleAddTask(col.id);
                        if (e.key === "Escape") { setAddingCol(null); setNewTitle(""); }
                      }}
                      placeholder="Nome da tarefa..."
                      className="bg-white/5 border-white/10 text-white text-sm h-8 placeholder:text-slate-600"
                    />
                    <div className="flex gap-1">
                      <Button size="sm" onClick={() => handleAddTask(col.id)} className="h-7 text-xs bg-[#C5CBD6] hover:bg-[#E8ECF4] text-[#0B0B0D] font-semibold flex-1">
                        Adicionar
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => { setAddingCol(null); setNewTitle(""); }} className="h-7 text-xs text-slate-500 px-2">
                        ✕
                      </Button>
                    </div>
                  </div>
                ) : (
                  <button
                    onClick={() => setAddingCol(col.id)}
                    className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-600 hover:text-slate-300 border border-dashed border-white/8 hover:border-white/20 rounded-xl py-2.5 transition-all"
                  >
                    <Plus className="w-3 h-3" /> Adicionar tarefa
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </DragDropContext>
  );
}