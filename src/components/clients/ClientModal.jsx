
import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { Calendar as CalendarIcon } from "lucide-react";
import { format } from "date-fns";
import { ptBR } from "date-fns/locale";

const industryLabels = {
  retail: "Varejo",
  food: "Alimentação",
  tech: "Tecnologia",
  healthcare: "Saúde",
  education: "Educação",
  real_estate: "Imóveis",
  automotive: "Automotivo",
  other: "Outros"
};

const statusLabels = {
  active: "Ativo",
  inactive: "Inativo",
  prospect: "Prospect",
  churned: "Perdido"
};

export default function ClientModal({ isOpen, onClose, onSave, client }) {
  const [currentClient, setCurrentClient] = useState({});

  useEffect(() => {
    if (client) {
      setCurrentClient({
        ...client,
        contract_start_date: client.contract_start_date ? new Date(client.contract_start_date) : null,
        contract_end_date: client.contract_end_date ? new Date(client.contract_end_date) : null
      });
    } else {
      setCurrentClient({
        name: "",
        email: "",
        phone: "",
        company: "",
        industry: "other",
        status: "prospect",
        address: "",
        notes: "",
        monthly_budget: "",
        payment_day: null, // Added payment_day
        contract_start_date: null,
        contract_end_date: null
      });
    }
  }, [client, isOpen]);

  const handleSave = () => {
    const dataToSave = {
      ...currentClient,
      monthly_budget: currentClient.monthly_budget ? parseFloat(currentClient.monthly_budget) : null,
      payment_day: currentClient.payment_day ? parseInt(currentClient.payment_day, 10) : null, // Convert to int or null
      contract_start_date: currentClient.contract_start_date ? currentClient.contract_start_date.toISOString().split('T')[0] : null,
      contract_end_date: currentClient.contract_end_date ? currentClient.contract_end_date.toISOString().split('T')[0] : null
    };
    onSave(dataToSave);
  };

  const handleValueChange = (field, value) => {
    setCurrentClient(prev => ({ ...prev, [field]: value }));
  };

  if (!isOpen) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="glass-effect border-white/10 text-white sm:max-w-[600px] max-h-[90vh] overflow-hidden backdrop-blur-xl bg-black/30">
        <DialogHeader className="border-b border-white/10 pb-4">
          <DialogTitle className="text-xl font-bold text-white">
            {client ? "Editar Cliente" : "Novo Cliente"}
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-6 py-4 max-h-[60vh] overflow-y-auto pr-4">
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="name" className="text-white font-medium">Nome *</Label>
              <Input 
                id="name" 
                value={currentClient.name || ""} 
                onChange={(e) => handleValueChange("name", e.target.value)} 
                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" 
                placeholder="Nome do cliente"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="email" className="text-white font-medium">Email *</Label>
              <Input 
                id="email" 
                type="email"
                value={currentClient.email || ""} 
                onChange={(e) => handleValueChange("email", e.target.value)} 
                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20"
                placeholder="email@exemplo.com"
              />
            </div>
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="phone" className="text-white font-medium">Telefone</Label>
              <Input 
                id="phone" 
                value={currentClient.phone || ""} 
                onChange={(e) => handleValueChange("phone", e.target.value)} 
                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20"
                placeholder="(11) 99999-9999"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="company" className="text-white font-medium">Empresa</Label>
              <Input 
                id="company" 
                value={currentClient.company || ""} 
                onChange={(e) => handleValueChange("company", e.target.value)} 
                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20"
                placeholder="Nome da empresa"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label htmlFor="industry" className="text-white font-medium">Setor</Label>
              <Select value={currentClient.industry || "other"} onValueChange={(v) => handleValueChange("industry", v)}>
                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                  {Object.entries(industryLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="status" className="text-white font-medium">Status</Label>
              <Select value={currentClient.status || "prospect"} onValueChange={(v) => handleValueChange("status", v)}>
                <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                  {Object.entries(statusLabels).map(([value, label]) => (
                    <SelectItem key={value} value={value} className="text-white hover:bg-white/10">{label}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="address" className="text-white font-medium">Endereço</Label>
            <Input 
              id="address" 
              value={currentClient.address || ""} 
              onChange={(e) => handleValueChange("address", e.target.value)} 
              className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20"
              placeholder="Endereço completo"
            />
          </div>

          <div className="grid grid-cols-2 gap-4"> {/* This div was moved and modified */}
            <div className="grid gap-2">
              <Label htmlFor="monthly_budget" className="text-white font-medium">Orçamento Mensal (R$)</Label>
              <Input 
                id="monthly_budget" 
                type="number"
                value={currentClient.monthly_budget || ""} 
                onChange={(e) => handleValueChange("monthly_budget", e.target.value)} 
                className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20"
                placeholder="0,00"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="payment_day" className="text-white font-medium">Dia do Pagamento</Label>
              <Select 
                value={currentClient.payment_day ? String(currentClient.payment_day) : ""} 
                onValueChange={(v) => handleValueChange("payment_day", v ? parseInt(v, 10) : null)}
              >
                  <SelectTrigger className="glass-effect border-white/20 text-white focus:border-white/30 bg-black/20">
                      <SelectValue placeholder="Selecione o dia" />
                  </SelectTrigger>
                  <SelectContent className="glass-effect border-white/20 bg-black/80 backdrop-blur-xl max-h-48 overflow-y-auto">
                      <SelectItem value={null} className="text-white hover:bg-white/10">Não definido</SelectItem> {/* Use empty string for null */}
                      {Array.from({ length: 31 }, (_, i) => i + 1).map(day => (
                          <SelectItem key={day} value={String(day)} className="text-white hover:bg-white/10">{day}</SelectItem>
                      ))}
                  </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="grid gap-2">
              <Label className="text-white font-medium">Data Início Contrato</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {currentClient.contract_start_date ? 
                      format(currentClient.contract_start_date, "PPP", { locale: ptBR }) : 
                      <span>Escolha uma data</span>
                    }
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                  <Calendar
                    mode="single"
                    selected={currentClient.contract_start_date}
                    onSelect={(d) => handleValueChange("contract_start_date", d)}
                    initialFocus
                    className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-white/10"
                  />
                </PopoverContent>
              </Popover>
            </div>
            <div className="grid gap-2">
              <Label className="text-white font-medium">Data Fim Contrato</Label>
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 justify-start text-left font-normal bg-black/20">
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    {currentClient.contract_end_date ?
                      format(currentClient.contract_end_date, "PPP", { locale: ptBR }) :
                      <span>Escolha uma data</span>
                    }
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 glass-effect border-white/20 bg-black/80 backdrop-blur-xl">
                  <Calendar
                    mode="single"
                    selected={currentClient.contract_end_date}
                    onSelect={(d) => handleValueChange("contract_end_date", d)}
                    initialFocus
                    className="text-white [&_td]:text-white [&_th]:text-white [&_button]:text-white [&_.rdp-caption_button]:text-white [&_.rdp-button_span]:text-white [&_.rdp-day_selected]:bg-white [&_.rdp-day_selected]:text-black [&_.rdp-day_today]:border-white/40 [&_.rdp-day_hover]:bg-white/10"
                  />
                </PopoverContent>
              </Popover>
            </div>
          </div>

          <div className="grid gap-2">
            <Label htmlFor="notes" className="text-white font-medium">Observações</Label>
            <Textarea 
              id="notes" 
              value={currentClient.notes || ""} 
              onChange={(e) => handleValueChange("notes", e.target.value)} 
              className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 h-24 bg-black/20"
              placeholder="Anotações sobre o cliente"
            />
          </div>
        </div>
        <DialogFooter className="border-t border-white/10 pt-4">
          <DialogClose asChild>
            <Button type="button" variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">
              Cancelar
            </Button>
          </DialogClose>
          <Button onClick={handleSave} className="bg-white text-black hover:bg-white/90 font-semibold">
            Salvar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
