import React, { useState, useEffect, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar as CalendarIcon, Clock, Trash2, MapPin, Users, Mic, StopCircle, Play, Copy, Repeat, RefreshCw } from "lucide-react";
import { format, addDays, addWeeks, addMonths, addYears } from "date-fns";
import { ptBR } from "date-fns/locale";
import { base44 } from "@/api/base44Client";

const eventTypeLabels = {
  meeting: 'Reunião',
  deadline: 'Prazo',
  call: 'Ligação',
  presentation: 'Apresentação',
  recording: 'Gravação',
  internal: 'Interno',
  other: 'Outro'
};

const colorOptions = [
  { value: 'blue', label: 'Azul', class: 'bg-blue-500' },
  { value: 'green', label: 'Verde', class: 'bg-green-500' },
  { value: 'red', label: 'Vermelho', class: 'bg-red-500' },
  { value: 'yellow', label: 'Amarelo', class: 'bg-yellow-500' },
  { value: 'purple', label: 'Roxo', class: 'bg-purple-500' },
  { value: 'pink', label: 'Rosa', class: 'bg-pink-500' },
  { value: 'orange', label: 'Laranja', class: 'bg-orange-500' }
];

const recurrenceOptions = [
  { value: 'none', label: 'Não repetir' },
  { value: 'daily', label: 'Diariamente' },
  { value: 'weekly', label: 'Semanalmente' },
  { value: 'biweekly', label: 'Quinzenalmente' },
  { value: 'monthly', label: 'Mensalmente' },
  { value: 'yearly', label: 'Anualmente' }
];

export default function EventModal({ isOpen, onClose, onSave, onDelete, event, clients, users, day, googleConnected, onSyncToGoogle }) {
  const [currentEvent, setCurrentEvent] = useState({
    title: '',
    description: '',
    event_type: 'meeting',
    start_date: day || new Date(),
    end_date: day || new Date(),
    all_day: false,
    client_id: '',
    location: '',
    participants: [],
    color: 'blue',
    reminder_minutes: 15,
    status: 'confirmed',
    audio_notes: [],
    is_recurring: false,
    recurrence_pattern: 'none',
    recurrence_end_date: null
  });

  const [isRecording, setIsRecording] = useState(false);
  const [audioChunks, setAudioChunks] = useState([]);
  const [recordedAudios, setRecordedAudios] = useState([]);
  const mediaRecorderRef = useRef(null);
  const [syncOnSave, setSyncOnSave] = useState(false);

  useEffect(() => {
    if (isOpen) {
      if (event) {
        setCurrentEvent({
          ...event,
          start_date: new Date(event.start_date),
          end_date: new Date(event.end_date),
          participants: event.participants || [],
          audio_notes: event.audio_notes || [],
          recurrence_end_date: event.recurrence_end_date ? new Date(event.recurrence_end_date) : null
        });
        setRecordedAudios(event.audio_notes || []);
      } else {
        const startDate = day || new Date();
        const endDate = new Date(startDate);
        endDate.setHours(startDate.getHours() + 1);
        
        setCurrentEvent({
          title: '',
          description: '',
          event_type: 'meeting',
          start_date: startDate,
          end_date: endDate,
          all_day: false,
          client_id: '',
          location: '',
          participants: [],
          color: 'blue',
          reminder_minutes: 15,
          status: 'confirmed',
          audio_notes: [],
          is_recurring: false,
          recurrence_pattern: 'none',
          recurrence_end_date: null
        });
        setRecordedAudios([]);
      }
    }
  }, [event, isOpen, day]);

  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mediaRecorder = new MediaRecorder(stream);
      mediaRecorderRef.current = mediaRecorder;
      
      const chunks = [];
      mediaRecorder.ondataavailable = (e) => {
        chunks.push(e.data);
      };
      
      mediaRecorder.onstop = async () => {
        const blob = new Blob(chunks, { type: 'audio/webm' });
        const file = new File([blob], `audio_${Date.now()}.webm`, { type: 'audio/webm' });
        
        // Upload do áudio
        const { file_url } = await base44.integrations.Core.UploadFile({ file });
        setRecordedAudios(prev => [...prev, file_url]);
        setCurrentEvent(prev => ({
          ...prev,
          audio_notes: [...(prev.audio_notes || []), file_url]
        }));
        
        stream.getTracks().forEach(track => track.stop());
      };
      
      mediaRecorder.start();
      setIsRecording(true);
    } catch (error) {
      console.error('Erro ao iniciar gravação:', error);
      alert('Erro ao acessar o microfone. Verifique as permissões.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const deleteAudio = (audioUrl) => {
    setRecordedAudios(prev => prev.filter(url => url !== audioUrl));
    setCurrentEvent(prev => ({
      ...prev,
      audio_notes: prev.audio_notes.filter(url => url !== audioUrl)
    }));
  };

  const handleDuplicate = () => {
    const duplicatedEvent = {
      ...currentEvent,
      title: `${currentEvent.title} (Cópia)`,
      id: undefined
    };
    onSave(duplicatedEvent);
  };

  const createRecurringEvents = (baseEvent) => {
    if (!baseEvent.is_recurring || baseEvent.recurrence_pattern === 'none') {
      return [baseEvent];
    }

    const events = [];
    let currentDate = new Date(baseEvent.start_date);
    const endDate = baseEvent.recurrence_end_date ? new Date(baseEvent.recurrence_end_date) : addMonths(currentDate, 12);
    const duration = new Date(baseEvent.end_date).getTime() - new Date(baseEvent.start_date).getTime();

    while (currentDate <= endDate) {
      const eventCopy = {
        ...baseEvent,
        start_date: new Date(currentDate).toISOString(),
        end_date: new Date(currentDate.getTime() + duration).toISOString(),
        parent_event_id: baseEvent.id || 'parent'
      };
      events.push(eventCopy);

      // Avança para a próxima ocorrência
      switch (baseEvent.recurrence_pattern) {
        case 'daily':
          currentDate = addDays(currentDate, 1);
          break;
        case 'weekly':
          currentDate = addWeeks(currentDate, 1);
          break;
        case 'biweekly':
          currentDate = addWeeks(currentDate, 2);
          break;
        case 'monthly':
          currentDate = addMonths(currentDate, 1);
          break;
        case 'yearly':
          currentDate = addYears(currentDate, 1);
          break;
        default:
          return events;
      }
    }

    return events;
  };

  const handleSave = async () => {
    if (!currentEvent.title.trim()) {
      alert('O título é obrigatório!');
      return;
    }

    try {
      if (currentEvent.is_recurring && currentEvent.recurrence_pattern !== 'none') {
        if (!currentEvent.recurrence_end_date) {
          alert('Selecione uma data final para a recorrência!');
          return;
        }
        
        const events = createRecurringEvents({
          ...currentEvent,
          start_date: currentEvent.start_date.toISOString(),
          end_date: currentEvent.end_date.toISOString()
        });
        
        // Salva todos os eventos recorrentes
        await Promise.all(events.map(evt => onSave(evt, syncOnSave)));
      } else {
        const dataToSave = {
          ...currentEvent,
          start_date: currentEvent.start_date.toISOString(),
          end_date: currentEvent.end_date.toISOString()
        };
        await onSave(dataToSave, syncOnSave);
      }
      
      onClose();
    } catch (error) {
      console.error('Erro ao salvar evento:', error);
      alert('Erro ao salvar evento. Por favor, tente novamente.');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-effect border-white/10 text-white sm:max-w-[600px] max-h-[90vh] overflow-hidden">
        <DialogHeader className="border-b border-white/10 pb-4">
          <DialogTitle className="text-xl font-bold text-white flex items-center justify-between">
            <span>{event ? 'Editar Evento' : 'Novo Evento'}</span>
            {event && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleDuplicate}
                className="glass-effect border-white/20 text-white/60 hover:bg-white/10"
              >
                <Copy className="w-4 h-4 mr-2" />
                Duplicar
              </Button>
            )}
          </DialogTitle>
        </DialogHeader>

        <Tabs defaultValue="details" className="py-4 max-h-[60vh] overflow-y-auto">
          <TabsList className="grid w-full grid-cols-2 glass-effect bg-white/5">
            <TabsTrigger 
              value="details" 
              className="text-white data-[state=active]:bg-white/15 data-[state=active]:text-white data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
            >
              Detalhes
            </TabsTrigger>
            <TabsTrigger 
              value="extra"
              className="text-white data-[state=active]:bg-white/15 data-[state=active]:text-white data-[state=inactive]:text-slate-400 data-[state=inactive]:hover:text-white"
            >
              Extras
            </TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-4 mt-4">
            <div className="grid gap-2">
              <Label className="text-white font-medium">Título *</Label>
              <Input
                value={currentEvent.title}
                onChange={(e) => setCurrentEvent(prev => ({ ...prev, title: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20"
                placeholder="Ex: Reunião com Cliente X"
              />
            </div>

            <div className="grid gap-2">
              <Label className="text-white font-medium">Descrição</Label>
              <Textarea
                value={currentEvent.description}
                onChange={(e) => setCurrentEvent(prev => ({ ...prev, description: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20 h-24"
                placeholder="Detalhes do evento..."
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-white font-medium">Tipo de Evento</Label>
                <Select value={currentEvent.event_type} onValueChange={(v) => setCurrentEvent(prev => ({ ...prev, event_type: v }))}>
                  <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80">
                    {Object.entries(eventTypeLabels).map(([value, label]) => (
                      <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid gap-2">
                <Label className="text-white font-medium">Cliente (Opcional)</Label>
                <Select value={currentEvent.client_id} onValueChange={(v) => setCurrentEvent(prev => ({ ...prev, client_id: v }))}>
                  <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                    <SelectValue placeholder="Selecionar" />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80">
                    <SelectItem value={null} className="text-white hover:bg-white/10">Nenhum</SelectItem>
                    {clients.map(client => (
                      <SelectItem key={client.id} value={client.id} className="text-white hover:bg-white/10">
                        {client.company || client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="flex items-center space-x-2">
              <Checkbox
                id="all_day"
                checked={currentEvent.all_day}
                onCheckedChange={(checked) => setCurrentEvent(prev => ({ ...prev, all_day: checked }))}
              />
              <Label htmlFor="all_day" className="text-white cursor-pointer">Dia inteiro</Label>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-white font-medium">Data de Início</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start bg-black/20">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(currentEvent.start_date, "dd/MM/yyyy", { locale: ptBR })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80">
                    <Calendar
                      mode="single"
                      selected={currentEvent.start_date}
                      onSelect={(date) => {
                        if (date) {
                          const newDate = new Date(date);
                          newDate.setHours(currentEvent.start_date.getHours());
                          newDate.setMinutes(currentEvent.start_date.getMinutes());
                          setCurrentEvent(prev => ({ ...prev, start_date: newDate }));
                        }
                      }}
                      className="text-white [&_.rdp-day]:text-white [&_.rdp-head_cell]:text-slate-400 [&_.rdp-caption_label]:text-white [&_.rdp-nav_button]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border [&_.rdp-day_today]:border-white/40 [&_.rdp-day_today]:font-bold [&_.rdp-button:hover:not(.rdp-day_selected)]:bg-white/10"
                    />
                  </PopoverContent>
                </Popover>
              </div>

              <div className="grid gap-2">
                <Label className="text-white font-medium">Data de Término</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start bg-black/20">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {format(currentEvent.end_date, "dd/MM/yyyy", { locale: ptBR })}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80">
                    <Calendar
                      mode="single"
                      selected={currentEvent.end_date}
                      onSelect={(date) => {
                        if (date) {
                          const newDate = new Date(date);
                          newDate.setHours(currentEvent.end_date.getHours());
                          newDate.setMinutes(currentEvent.end_date.getMinutes());
                          setCurrentEvent(prev => ({ ...prev, end_date: newDate }));
                        }
                      }}
                      className="text-white [&_.rdp-day]:text-white [&_.rdp-head_cell]:text-slate-400 [&_.rdp-caption_label]:text-white [&_.rdp-nav_button]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border [&_.rdp-day_today]:border-white/40 [&_.rdp-day_today]:font-bold [&_.rdp-button:hover:not(.rdp-day_selected)]:bg-white/10"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            </div>

            {!currentEvent.all_day && (
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label className="text-white font-medium">Hora de Início</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={currentEvent.start_date.getHours()}
                      onChange={(e) => {
                        const newDate = new Date(currentEvent.start_date);
                        newDate.setHours(parseInt(e.target.value) || 0);
                        setCurrentEvent(prev => ({ ...prev, start_date: newDate }));
                      }}
                      min="0"
                      max="23"
                      className="glass-effect border-white/20 text-white bg-black/20 w-20"
                    />
                    <span className="text-white self-center">:</span>
                    <Input
                      type="number"
                      value={currentEvent.start_date.getMinutes()}
                      onChange={(e) => {
                        const newDate = new Date(currentEvent.start_date);
                        newDate.setMinutes(parseInt(e.target.value) || 0);
                        setCurrentEvent(prev => ({ ...prev, start_date: newDate }));
                      }}
                      min="0"
                      max="59"
                      className="glass-effect border-white/20 text-white bg-black/20 w-20"
                    />
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label className="text-white font-medium">Hora de Término</Label>
                  <div className="flex gap-2">
                    <Input
                      type="number"
                      value={currentEvent.end_date.getHours()}
                      onChange={(e) => {
                        const newDate = new Date(currentEvent.end_date);
                        newDate.setHours(parseInt(e.target.value) || 0);
                        setCurrentEvent(prev => ({ ...prev, end_date: newDate }));
                      }}
                      min="0"
                      max="23"
                      className="glass-effect border-white/20 text-white bg-black/20 w-20"
                    />
                    <span className="text-white self-center">:</span>
                    <Input
                      type="number"
                      value={currentEvent.end_date.getMinutes()}
                      onChange={(e) => {
                        const newDate = new Date(currentEvent.end_date);
                        newDate.setMinutes(parseInt(e.target.value) || 0);
                        setCurrentEvent(prev => ({ ...prev, end_date: newDate }));
                      }}
                      min="0"
                      max="59"
                      className="glass-effect border-white/20 text-white bg-black/20 w-20"
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Recorrência */}
            <div className="grid gap-2">
              <div className="flex items-center gap-2">
                <Repeat className="w-4 h-4 text-white/50" />
                <Label className="text-white font-medium">Repetir</Label>
              </div>
              <Select 
                value={currentEvent.recurrence_pattern || 'none'} 
                onValueChange={(v) => setCurrentEvent(prev => ({ 
                  ...prev, 
                  recurrence_pattern: v,
                  is_recurring: v !== 'none'
                }))}
              >
                <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-effect border-white/20 bg-black/80">
                  {recurrenceOptions.map(option => (
                    <SelectItem key={option.value} value={option.value} className="text-white hover:bg-white/10">
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {currentEvent.is_recurring && currentEvent.recurrence_pattern !== 'none' && (
              <div className="grid gap-2">
                <Label className="text-white font-medium">Repetir até</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start bg-black/20">
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {currentEvent.recurrence_end_date ? format(currentEvent.recurrence_end_date, "dd/MM/yyyy", { locale: ptBR }) : 'Selecionar data'}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80">
                    <Calendar
                      mode="single"
                      selected={currentEvent.recurrence_end_date}
                      onSelect={(date) => setCurrentEvent(prev => ({ ...prev, recurrence_end_date: date }))}
                      className="text-white [&_.rdp-day]:text-white [&_.rdp-head_cell]:text-slate-400 [&_.rdp-caption_label]:text-white [&_.rdp-nav_button]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border [&_.rdp-day_today]:border-white/40 [&_.rdp-day_today]:font-bold [&_.rdp-button:hover:not(.rdp-day_selected)]:bg-white/10 [&_.rdp-day_outside]:text-slate-600"
                    />
                  </PopoverContent>
                </Popover>
              </div>
            )}
          </TabsContent>

          <TabsContent value="extra" className="space-y-4 mt-4">
            <div className="grid gap-2">
              <Label className="text-white font-medium flex items-center gap-2">
                <MapPin className="w-4 h-4" />
                Local / Link da Reunião
              </Label>
              <Input
                value={currentEvent.location}
                onChange={(e) => setCurrentEvent(prev => ({ ...prev, location: e.target.value }))}
                className="glass-effect border-white/20 text-white bg-black/20"
                placeholder="Ex: Escritório ou https://meet.google.com/..."
              />
            </div>

            <div className="grid gap-2">
              <Label className="text-white font-medium">Cor de Identificação</Label>
              <div className="flex gap-2 flex-wrap">
                {colorOptions.map(({ value, label, class: colorClass }) => (
                  <button
                    key={value}
                    onClick={() => setCurrentEvent(prev => ({ ...prev, color: value }))}
                    className={`w-10 h-10 rounded-lg ${colorClass} ${
                      currentEvent.color === value ? 'ring-2 ring-white' : 'opacity-50 hover:opacity-100'
                    } transition-all`}
                    title={label}
                  />
                ))}
              </div>
            </div>

            <div className="grid gap-2">
              <Label className="text-white font-medium">Lembrete (minutos antes)</Label>
              <Select value={String(currentEvent.reminder_minutes)} onValueChange={(v) => setCurrentEvent(prev => ({ ...prev, reminder_minutes: parseInt(v) }))}>
                <SelectTrigger className="glass-effect border-white/20 text-white bg-black/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-effect border-white/20 bg-black/80">
                  <SelectItem value="0" className="text-white hover:bg-white/10">Sem lembrete</SelectItem>
                  <SelectItem value="15" className="text-white hover:bg-white/10">15 minutos</SelectItem>
                  <SelectItem value="30" className="text-white hover:bg-white/10">30 minutos</SelectItem>
                  <SelectItem value="60" className="text-white hover:bg-white/10">1 hora</SelectItem>
                  <SelectItem value="1440" className="text-white hover:bg-white/10">1 dia</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Gravação de Áudio */}
            <div className="grid gap-2">
              <Label className="text-white font-medium flex items-center gap-2">
                <Mic className="w-4 h-4" />
                Notas de Voz
              </Label>
              <div className="flex gap-2">
                {!isRecording ? (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={startRecording}
                    className="glass-effect border-white/20 text-white/60 hover:bg-white/10 flex-1"
                  >
                    <Mic className="w-4 h-4 mr-2" />
                    Gravar Áudio
                  </Button>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={stopRecording}
                    className="glass-effect border-red-500/20 text-red-400 hover:bg-red-500/20 flex-1 animate-pulse"
                  >
                    <StopCircle className="w-4 h-4 mr-2" />
                    Parar Gravação
                  </Button>
                )}
              </div>

              {/* Lista de áudios gravados */}
              {recordedAudios.length > 0 && (
                <div className="space-y-2 mt-2">
                  {recordedAudios.map((audioUrl, index) => (
                    <div key={index} className="flex items-center gap-2 glass-effect p-2 rounded-lg">
                      <Play className="w-4 h-4 text-white/50" />
                      <audio src={audioUrl} controls className="flex-1 h-8" />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => deleteAudio(audioUrl)}
                        className="text-red-400 hover:bg-red-500/20"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>

        <DialogFooter className="border-t border-white/10 pt-4">
          <div className="flex items-center justify-between w-full">
            <div className="flex items-center gap-4">
              {event && onDelete && (
                <Button 
                  onClick={() => onDelete(event.id)} 
                  variant="outline" 
                  className="bg-red-500/20 hover:bg-red-500/40 text-red-400 border-red-500/30"
                >
                  <Trash2 className="w-4 h-4 mr-2" />
                  Excluir
                </Button>
              )}
              
              {googleConnected && (
                <div className="flex items-center gap-2">
                  <Checkbox
                    id="sync_google"
                    checked={syncOnSave}
                    onCheckedChange={(checked) => setSyncOnSave(checked)}
                  />
                  <Label htmlFor="sync_google" className="text-white cursor-pointer flex items-center gap-2 text-sm">
                    <RefreshCw className="w-4 h-4 text-white/50" />
                    Sincronizar com Google
                  </Label>
                </div>
              )}
            </div>
            
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose} className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">
                Cancelar
              </Button>
              <Button onClick={handleSave} className="bg-white hover:bg-white/90 text-black font-semibold">
                Salvar
              </Button>
            </div>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}