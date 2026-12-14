
import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Trash2 } from "lucide-react";

export default function PackageModal({ isOpen, onClose, onSave, packageData }) {
    const [name, setName] = useState("");
    const [price, setPrice] = useState("");
    const [services, setServices] = useState([{ name: "", quantity: "" }]);

    useEffect(() => {
        if (isOpen) {
            if (packageData) {
                setName(packageData.name);
                setPrice(packageData.price);
                setServices(packageData.included_services);
            } else {
                setName("");
                setPrice("");
                setServices([{ name: "", quantity: 1 }]);
            }
        }
    }, [packageData, isOpen]);

    const handleServiceChange = (index, field, value) => {
        const newServices = [...services];
        newServices[index][field] = value;
        setServices(newServices);
    };

    const addService = () => setServices([...services, { name: "", quantity: 1 }]);
    const removeService = (index) => setServices(services.filter((_, i) => i !== index));

    const handleSave = () => {
        const packageToSave = {
            name,
            price: parseFloat(price) || 0,
            included_services: services.map(s => ({ ...s, quantity: parseInt(s.quantity, 10) || 0 })).filter(s => s.name),
        };
        onSave(packageToSave);
    };

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-effect border-white/10 text-white sm:max-w-lg backdrop-blur-xl bg-black/30">
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white">{packageData ? "Editar Modelo de Pacote" : "Novo Modelo de Pacote"}</DialogTitle>
                </DialogHeader>
                <div className="grid gap-6 py-4 max-h-[65vh] overflow-y-auto pr-4">
                    <div className="grid gap-2">
                        <Label htmlFor="name">Nome do Pacote *</Label>
                        <Input id="name" value={name} onChange={e => setName(e.target.value)} className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" placeholder="Ex: Pacote Social Media Básico" />
                    </div>
                    <div className="grid gap-2">
                        <Label htmlFor="price">Preço (R$) *</Label>
                        <Input id="price" type="number" value={price} onChange={e => setPrice(e.target.value)} className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" placeholder="0,00" />
                    </div>
                    <div>
                        <Label>Serviços Incluídos</Label>
                        <div className="space-y-3 mt-2">
                            {services.map((service, index) => (
                                <div key={index} className="flex items-center gap-2">
                                    <Input value={service.name} onChange={e => handleServiceChange(index, 'name', e.target.value)} className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" placeholder="Nome do serviço (ex: Artes)" />
                                    <Input type="number" value={service.quantity} onChange={e => handleServiceChange(index, 'quantity', e.target.value)} className="w-24 glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" placeholder="Qtd" />
                                    <Button variant="ghost" size="icon" onClick={() => removeService(index)} className="text-red-400 hover:bg-red-500/20"><Trash2 className="w-4 h-4" /></Button>
                                </div>
                            ))}
                        </div>
                        <Button onClick={addService} variant="outline" className="mt-4 w-full border-dashed bg-transparent border-slate-500 hover:bg-slate-700 text-slate-300"><Plus className="w-4 h-4 mr-2" />Adicionar Serviço</Button>
                    </div>
                </div>
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild><Button type="button" variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">Cancelar</Button></DialogClose>
                    <Button onClick={handleSave} className="bg-white text-black hover:bg-white/90 font-semibold">Salvar</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}
