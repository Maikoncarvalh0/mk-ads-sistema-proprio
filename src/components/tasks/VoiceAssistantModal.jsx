
import React, { useState, useEffect, useCallback } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Mic, Loader2, BrainCircuit, Check, X } from 'lucide-react';
import { InvokeLLM } from '@/integrations/Core';
import { SendEmail } from '@/integrations/Core';

const llmResponseSchema = {
    type: "object",
    properties: {
        action: { 
            type: "string", 
            enum: ["create", "update", "delete", "clarify"],
            description: "A ação que o usuário deseja executar."
        },
        task_details: {
            type: "object",
            properties: {
                title: { type: "string", description: "O título da tarefa." },
                client_name: { type: "string", description: "O nome do cliente mencionado." },
                due_date: { type: "string", format: "date-time", description: "A data de entrega no formato ISO (YYYY-MM-DDTHH:mm:ss)." },
                assigned_to_name: { type: "string", description: "O nome do responsável pela tarefa." },
                status: { type: "string", enum: ["pending", "in_progress", "completed"], description: "O novo status da tarefa." }
            },
            description: "Detalhes da tarefa para ações de 'create' ou 'update'."
        },
        task_identifier: {
            type: "string",
            description: "Para 'update' ou 'delete', um identificador único da tarefa mencionada (ex: 'tarefa de copy da Janete')."
        },
        clarification_question: {
            type: "string",
            description: "Se a ação for 'clarify', uma pergunta para o usuário para resolver ambiguidades."
        }
    },
    required: ["action"]
};


export default function VoiceAssistantModal({ isOpen, onClose, onConfirm, clients, users }) {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [status, setStatus] = useState('idle'); // idle, listening, processing, confirming, error
    const [llmResult, setLlmResult] = useState(null);
    const [recognition, setRecognition] = useState(null);

    useEffect(() => {
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if (SpeechRecognition) {
            const recognitionInstance = new SpeechRecognition();
            recognitionInstance.continuous = false;
            recognitionInstance.lang = 'pt-BR';
            recognitionInstance.interimResults = true;

            recognitionInstance.onresult = (event) => {
                const finalTranscript = Array.from(event.results)
                    .map(result => result[0])
                    .map(result => result.transcript)
                    .join('');
                setTranscript(finalTranscript);
            };

            recognitionInstance.onend = () => {
                setIsListening(false);
                if (transcript.trim()) {
                    processTranscript(transcript);
                } else {
                    setStatus('idle');
                }
            };
            
            setRecognition(recognitionInstance);
        }
    }, [transcript]);

    const startListening = () => {
        if (recognition && !isListening) {
            setTranscript('');
            setLlmResult(null);
            setStatus('listening');
            setIsListening(true);
            recognition.start();
        }
    };

    const processTranscript = async (text) => {
        setStatus('processing');
        try {
            const clientList = clients.map(c => c.name).join(', ');
            const userList = users.map(u => u.full_name).join(', ');
            const prompt = `
                Você é um assistente inteligente para um sistema de gestão de tarefas de uma agência.
                Sua função é interpretar comandos de voz e estruturá-los em JSON.
                A data e hora atual é: ${new Date().toISOString()}.
                Clientes disponíveis: ${clientList}.
                Usuários disponíveis: ${userList}.

                Analise o comando a seguir: "${text}"

                - Determine a ação: 'create', 'update' (inclui marcar como concluída), ou 'delete'.
                - Se a ação for 'update' e o comando for "concluir", mude o status para 'completed'.
                - Extraia os detalhes da tarefa. Interprete datas relativas como 'amanhã' ou 'sexta-feira'.
                - Para 'update' ou 'delete', identifique a tarefa da forma mais clara possível no campo 'task_identifier'.
                - Se a informação for ambígua, use a ação 'clarify' e formule uma pergunta em 'clarification_question'.
                - Retorne APENAS o JSON, sem nenhum texto adicional.
            `;
            const result = await InvokeLLM({ prompt, response_json_schema: llmResponseSchema });
            setLlmResult(result);
            setStatus('confirming');
        } catch (error) {
            console.error("Error processing transcript:", error);
            setStatus('error');
        }
    };
    
    const sendVoiceTaskNotification = async (taskDetails) => {
        if (!taskDetails.assigned_to_name) return;

        const assignedUser = users.find(u => u.full_name.toLowerCase().includes(taskDetails.assigned_to_name.toLowerCase()));
        if (!assignedUser || !assignedUser.email) {
            console.warn(`User with name ${taskDetails.assigned_to_name} not found or has no email for notification.`);
            return;
        }

        const clientName = taskDetails.client_name || 'Cliente não especificado';
        
        const emailSubject = `Nova tarefa criada por comando de voz: ${taskDetails.title}`;
        const emailBody = `
Olá ${assignedUser.full_name},

Uma tarefa foi criada para você através do assistente de voz no sistema MK ADS:

📋 **Tarefa:** ${taskDetails.title}
👤 **Cliente:** ${clientName}
📅 **Prazo:** ${taskDetails.due_date ? new Date(taskDetails.due_date).toLocaleDateString('pt-BR') : 'Não definido'}

Acesse o sistema para mais detalhes.

Atenciosamente,
Equipe MK ADS
        `;

        try {
            await SendEmail({
                to: assignedUser.email,
                subject: emailSubject,
                body: emailBody,
                from_name: "MK ADS Assistente de Voz"
            });
            console.log(`Notification email sent to ${assignedUser.email} for task: ${taskDetails.title}`);
        } catch (error) {
            console.error('Erro ao enviar notificação por voz:', error);
        }
    };

    const handleConfirm = async () => {
        // Envia notificação se for criação de tarefa com responsável
        if (llmResult.action === 'create' && llmResult.task_details?.assigned_to_name) {
            await sendVoiceTaskNotification(llmResult.task_details);
        }
        
        onConfirm(llmResult);
        handleClose();
    };

    const handleClose = () => {
        if (isListening) recognition.stop();
        setStatus('idle');
        setTranscript('');
        setLlmResult(null);
        onClose();
    };

    const renderContent = () => {
        switch (status) {
            case 'listening':
                return (
                    <div className="text-center">
                        <Mic className="w-16 h-16 text-white/70 mx-auto animate-pulse mb-4" />
                        <p className="text-lg font-semibold text-white">Ouvindo...</p>
                        <p className="text-slate-400 min-h-[2.5em]">{transcript || 'Fale agora...'}</p>
                    </div>
                );
            case 'processing':
                return (
                    <div className="text-center">
                        <Loader2 className="w-16 h-16 text-purple-400 mx-auto animate-spin mb-4" />
                        <p className="text-lg font-semibold text-white">Analisando comando...</p>
                        <p className="text-slate-400 italic">"{transcript}"</p>
                    </div>
                );
            case 'confirming':
                return (
                    <div>
                        <div className="flex items-center gap-3 mb-4">
                            <BrainCircuit className="w-8 h-8 text-white/60"/>
                            <h3 className="text-xl font-bold text-white">Confirme a Ação</h3>
                        </div>
                        <div className="glass-effect p-4 rounded-lg space-y-2 text-white">
                            <p><strong className="text-white/60">Ação:</strong> <span className="capitalize">{llmResult.action}</span></p>
                            {llmResult.task_details?.title && <p><strong className="text-white/60">Tarefa:</strong> {llmResult.task_details.title}</p>}
                            {llmResult.task_identifier && <p><strong className="text-white/60">Tarefa Alvo:</strong> {llmResult.task_identifier}</p>}
                            {llmResult.task_details?.client_name && <p><strong className="text-white/60">Cliente:</strong> {llmResult.task_details.client_name}</p>}
                            {llmResult.task_details?.due_date && <p><strong className="text-white/60">Prazo:</strong> {new Date(llmResult.task_details.due_date).toLocaleString('pt-BR')}</p>}
                            {llmResult.task_details?.assigned_to_name && <p><strong className="text-white/60">Responsável:</strong> {llmResult.task_details.assigned_to_name}</p>}
                            {llmResult.task_details?.status && <p><strong className="text-white/60">Status:</strong> {llmResult.task_details.status}</p>}
                            {llmResult.clarification_question && <p className="text-yellow-400">{llmResult.clarification_question}</p>}
                        </div>
                    </div>
                );
             case 'error':
                return (
                     <div className="text-center text-red-400">
                        <p>Desculpe, não consegui processar seu comando. Tente novamente.</p>
                    </div>
                );
            default:
                return (
                    <div className="text-center">
                        <p className="text-lg font-semibold text-white mb-4">Pronto para receber seu comando de voz.</p>
                        <Button onClick={startListening} size="lg" className="rounded-full w-24 h-24 bg-white/10 hover:bg-white/20 border border-white/25">
                            <Mic className="w-12 h-12" />
                        </Button>
                         <p className="text-slate-400 mt-4 text-sm">Clique no microfone para começar.</p>
                    </div>
                );
        }
    };

    return (
        <Dialog open={isOpen} onOpenChange={handleClose}>
            <DialogContent className="glass-effect border-white/20 text-white sm:max-w-lg">
                <DialogHeader>
                    <DialogTitle>Assistente de Voz</DialogTitle>
                </DialogHeader>
                <div className="py-8 min-h-[250px] flex items-center justify-center">
                    {renderContent()}
                </div>
                {status === 'confirming' && (
                    <DialogFooter>
                        <Button onClick={handleClose} variant="outline" className="text-white hover:bg-white/10">
                            <X className="w-4 h-4 mr-2" /> Cancelar
                        </Button>
                        <Button onClick={handleConfirm} className="bg-green-600 hover:bg-green-700">
                            <Check className="w-4 h-4 mr-2" /> Confirmar
                        </Button>
                    </DialogFooter>
                )}
            </DialogContent>
        </Dialog>
    );
}
