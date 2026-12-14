import { useLiveRefresh } from '@/lib/live';
import React, { useState, useEffect } from "react";
import { Client } from "@/entities/Client";
import withAuth from "../components/auth/withAuth";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { FolderKanban, Link as LinkIcon, Edit, ExternalLink, User } from "lucide-react";
import DriveLinkModal from "../components/drive/DriveLinkModal";

function DrivePage() {
    const [clients, setClients] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [selectedClient, setSelectedClient] = useState(null);

    useEffect(() => {
        loadClients();
    }, []);
    // Tempo real: recarrega em silêncio quando outra pessoa (ou o Claude) muda algo
    useLiveRefresh(["clients"], () => loadClients(true));

    const loadClients = async (silent = false) => {
        if (!silent) setIsLoading(true);
        try {
            const clientsData = await Client.list('-created_date');
            setClients(clientsData);
        } catch (error) {
            console.error("Erro ao carregar clientes:", error);
        } finally {
            setIsLoading(false);
        }
    };

    const handleOpenModal = (client) => {
        setSelectedClient(client);
        setIsModalOpen(true);
    };

    const handleCloseModal = () => {
        setIsModalOpen(false);
        setSelectedClient(null);
    };

    const handleSaveLink = async (clientId, url) => {
        try {
            await Client.update(clientId, { drive_url: url });
            await loadClients();
        } catch (error) {
            console.error("Erro ao salvar o link do Drive:", error);
            alert("Não foi possível salvar o link. Tente novamente.");
        }
    };

    if (isLoading) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div style={{ height: 60, borderRadius: 14 }} className="shimmer-loading" />
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
                    {[...Array(6)].map((_, i) => <div key={i} style={{ height: 180, borderRadius: 18 }} className="shimmer-loading" />)}
                </div>
            </div>
        );
    }


    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'blurReveal 0.55s cubic-bezier(0.22,1,0.36,1) both' }}>
            <div style={{ marginBottom: 8 }}>
                <h1 style={{ fontSize: 'clamp(1.25rem,2.5vw,1.625rem)', fontWeight: 800, letterSpacing: '-0.04em', color: '#fff', marginBottom: 4 }}>Pastas do Google Drive</h1>
                <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.35)' }}>Acesse facilmente as pastas de todos os seus clientes em um só lugar.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 16 }}>
                {clients.map(client => (
                    <div key={client.id} style={{ background: 'rgba(22,24,29,0.72)', backdropFilter: 'blur(22px) saturate(180%)', WebkitBackdropFilter: 'blur(22px) saturate(180%)', border: '1px solid rgba(255,255,255,0.09)', borderRadius: 18, overflow: 'hidden', display: 'flex', flexDirection: 'column', position: 'relative' }}>
                        <div style={{ position: 'absolute', top: 0, left: '10%', right: '10%', height: 1, background: 'linear-gradient(90deg, transparent, rgba(255,255,255,0.10), transparent)', pointerEvents: 'none' }} />
                        <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
                            <div style={{ width: 44, height: 44, borderRadius: 11, background: 'rgba(255,255,255,0.08)', border: '1px solid rgba(255,255,255,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                <User size={20} style={{ color: 'rgba(255,255,255,0.60)' }} />
                            </div>
                            <div>
                                <p style={{ fontWeight: 700, color: 'rgba(255,255,255,0.90)', fontSize: '0.9375rem', letterSpacing: '-0.02em' }}>{client.name}</p>
                                <p style={{ fontSize: '0.75rem', color: 'rgba(255,255,255,0.35)', marginTop: 2 }}>{client.company || client.email}</p>
                            </div>
                        </div>
                        <div style={{ padding: '0 20px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12 }}>
                            {client.drive_url ? (
                                <>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                                        <span className="status-dot status-dot-green" />
                                        <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.55)', fontWeight: 500 }}>Link vinculado</p>
                                    </div>
                                    <div style={{ display: 'flex', gap: 8 }}>
                                        <a href={client.drive_url} target="_blank" rel="noopener noreferrer">
                                            <button className="glass-btn" style={{ gap: 7 }}>
                                                <ExternalLink size={13} />
                                                Abrir no Drive
                                            </button>
                                        </a>
                                        <button onClick={() => handleOpenModal(client)} className="glass-btn" style={{ gap: 7 }}>
                                            <Edit size={13} />
                                            Editar
                                        </button>
                                    </div>
                                </>
                            ) : (
                                <>
                                    <p style={{ fontSize: '0.8125rem', color: 'rgba(255,255,255,0.28)' }}>Nenhum link do Drive.</p>
                                    <button onClick={() => handleOpenModal(client)} className="glass-btn-primary" style={{ gap: 7 }}>
                                        <LinkIcon size={13} />
                                        Vincular Link
                                    </button>
                                </>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            <DriveLinkModal
                isOpen={isModalOpen}
                onClose={handleCloseModal}
                onSave={handleSaveLink}
                client={selectedClient}
            />
        </div>
    );
}


export default withAuth(DrivePage);