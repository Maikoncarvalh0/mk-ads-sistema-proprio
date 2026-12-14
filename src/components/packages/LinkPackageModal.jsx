
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar as CalendarIcon } from "lucide-react";
import { Calendar } from "@/components/ui/calendar";
import { format, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";

export default function LinkPackageModal({ isOpen, onClose, onSave, pkg, clients, packages }) {
    const [clientId, setClientId] = useState("");
    const [packageId, setPackageId] = useState("");
    const [startDate, setStartDate] = useState(startOfMonth(new Date()));

    useEffect(() => {
        if (isOpen) {
            setClientId("");
            setPackageId(pkg ? pkg.id : "");
            setStartDate(startOfMonth(new Date()));
        }
    }, [isOpen, pkg]);

    const handleSave = () => {
        if (!clientId || !packageId) {
            alert("Por favor, selecione um cliente e um pacote.");
            return;
        }
        
        const selectedPkg = packages.find(p => p.id === packageId);
        if (!selectedPkg) {
             alert("Pacote selecionado não encontrado.");
            return;
        }

        const subscriptionData = {
            client_id: clientId,
            package_id: packageId,
            start_date: format(startDate, 'yyyy-MM-dd'),
            status: 'active',
            remaining_services: selectedPkg.included_services.map(service => ({
                name: service.name,
                total: service.quantity,
                used: 0,
            })),
        };

        onSave(subscriptionData);
    };
    
    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-effect border-white/10 text-white sm:max-w-lg backdrop-blur-xl bg-black/30">
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white">Vincular Pacote a Cliente</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4">
                    <div className="grid gap-2">
                        <Label htmlFor="client-select">Cliente *</Label>
                        <Select value={clientId} onValueChange={setClientId}>
                            <SelectTrigger id="client-select" className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20"><SelectValue placeholder="Selecione um cliente" /></SelectTrigger>
                            <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">{clients.map(c => <SelectItem key={c.id} value={c.id} className="text-white hover:bg-white/10">{c.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="package-select">Modelo de Pacote *</Label>
                        <Select value={packageId} onValueChange={setPackageId}>
                            <SelectTrigger id="package-select" className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20"><SelectValue placeholder="Selecione um pacote" /></SelectTrigger>
                            <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">{packages.map(p => <SelectItem key={p.id} value={p.id} className="text-white hover:bg-white/10">{p.name}</SelectItem>)}</SelectContent>
                        </Select>
                    </div>
                    <div className="grid gap-2">
                        <Label>Mês/Ano de Início *</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20">
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {format(startDate, "MMMM 'de' yyyy", { locale: ptBR })}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                                <Calendar 
                                    mode="single" 
                                    selected={startDate} 
                                    onSelect={setStartDate} 
                                    initialFocus 
                                    className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-slate-600"
                                />
                            </PopoverContent>
                        </Popover>
                    </div>
                </div>
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild><Button type="button" variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">Cancelar</Button></DialogClose>
                    <Button onClick={handleSave} className="bg-white text-black hover:bg-white/90 font-semibold">Vincular Pacote</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
