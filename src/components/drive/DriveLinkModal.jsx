import React, { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function DriveLinkModal({ isOpen, onClose, onSave, client }) {
    const [url, setUrl] = useState("");

    useEffect(() => {
        if (isOpen && client) {
            setUrl(client.drive_url || "");
        }
    }, [isOpen, client]);

    const handleSave = () => {
        onSave(client.id, url);
        onClose();
    };

    if (!client) return null;

    return (
        <Dialog open={isOpen} onOpenChange={onClose}>
            <DialogContent className="glass-effect border-white/10 text-white sm:max-w-lg backdrop-blur-xl bg-black/30">
                <DialogHeader className="border-b border-white/10 pb-4">
                    <DialogTitle className="text-xl font-bold text-white">Vincular Google Drive</DialogTitle>
                </DialogHeader>
                <div className="py-4">
                    <p className="text-slate-400 mb-4">
                        Cole o link da pasta do Google Drive para o cliente <strong className="text-white">{client.name}</strong>.
                    </p>
                    <div className="grid gap-2">
                        <Label htmlFor="drive-url">URL da Pasta</Label>
                        <Input 
                            id="drive-url" 
                            value={url} 
                            onChange={(e) => setUrl(e.target.value)} 
                            className="glass-effect border-white/20 text-white placeholder:text-slate-400 focus:border-white/30 bg-black/20" 
                            placeholder="https://drive.google.com/..."
                        />
                    </div>
                </div>
                <DialogFooter className="border-t border-white/10 pt-4">
                    <DialogClose asChild><Button type="button" variant="outline" className="glass-effect border-white/20 text-white hover:bg-white/10 bg-black/20">Cancelar</Button></DialogClose>
                    <Button onClick={handleSave} className="bg-white text-black hover:bg-white/90 font-semibold">Salvar Link</Button>
                </DialogFooter>
            </DialogContent>
        </Dialog>
    );
}