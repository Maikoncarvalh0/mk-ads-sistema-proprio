import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon, RotateCcw } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function ResetPackageModal({ isOpen, onClose, onReset, subscription, packageName, clientName }) {
    const [resetDate, setResetDate] = useState(startOfMonth(new Date()));
    const [confirmText, setConfirmText] = useState("");

    useEffect(() => {
        if (isOpen) {
            setResetDate(startOfMonth(new Date()));
            setConfirmText("");
        }
    }, [isOpen]);

    const handleReset = () => {
        if (confirmText.toLowerCase() !== 'resetar') {
            alert('Digite "resetar" para confirmar a ação');
            return;
        }

        const resetData = {
            start_date: format(resetDate, 'yyyy-MM-dd'),
            remaining_services: subscription.remaining_services.map(service => ({
                name: service.name,
                total: service.total,
                used: 0
            }))
        };

        onReset(resetData);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-effect border-white/10 text-white sm:max-w-lg backdrop-blur-xl bg-black/30">
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white flex items-center gap-2">
                        <RotateCcw className="w-5 h-5 text-white/50" />
                        Resetar Pacote Mensal
                    </DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-4">
                        <h4 className="font-semibold text-yellow-400 mb-2">⚠️ Atenção</h4>
                        <p className="text-sm text-yellow-300">
                            Esta ação irá zerar todos os contadores de serviços utilizados para o pacote <strong>{packageName}</strong> do cliente <strong>{clientName}</strong>.
                        </p>
                    </div>

                    <div className="grid gap-2">
                        <Label>Novo Período (Mês/Ano)</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(resetDate, "MMMM 'de' yyyy", { locale: ptBR })}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                <Calendar 
                                    mode="single" 
                                    selected={resetDate} 
                                    onSelect={setResetDate} 
                                    initialFocus 
                                    className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-slate-600"
                                />
                            </PopoverContent>
                        </Popover>
                    </div>

                    <div className="grid gap-2">
                        <Label>Serviços que serão resetados:</Label>
                        <div className="bg-slate-800/50 rounded-lg p-3 space-y-2">
                            {subscription?.remaining_services.map((service, index) => (
                                <div key={index} className="flex justify-between items-center text-sm">
                                    <span className="text-slate-300">{service.name}</span>
                                    <span className="text-white/60">
                                        {service.used}/{service.total} → 0/{service.total}
                                    </span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="grid gap-2">
                        <Label className="text-red-400">Digite "resetar" para confirmar:</Label>
                        <input
                            type="text"
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-red-500 bg-black/20 rounded-md px-3 py-2"
                            placeholder="Digite 'resetar' aqui"
                        />
                    </div>
                </div>
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild>
                        <Button type="button" variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">
                            Cancelar
                        </Button>
                    </DialogClose>
                    <Button 
                        onClick={handleReset} 
                        disabled={confirmText.toLowerCase() !== 'resetar'}
                        className="bg-gradient-to-r from-red-500 to-red-600 hover:from-red-600 hover:to-red-700 text-white font-bold disabled:opacity-50"
                    >
                        <RotateCcw className="w-4 h-4 mr-2" />
                        Resetar Pacote
                    </Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}