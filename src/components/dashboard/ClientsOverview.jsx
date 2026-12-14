import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Users, Building2, DollarSign, ArrowUpRight, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { createPageUrl } from "@/utils";

export default function ClientsOverview({ clients }) {

  return (
    <Card className="glass-effect border-border h-full">
      <CardHeader>
        <CardTitle className="text-white flex items-center justify-between">
          <span className="mk-section-title"><em>02</em>Clientes</span>
          <Link to={createPageUrl("Clients")}>
            <Button variant="ghost" size="sm" className="text-slate-400 hover:text-white hover:bg-white/10">
              Ver todos
              <ArrowUpRight className="w-4 h-4 ml-1" />
            </Button>
          </Link>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {clients.length === 0 ? (
          <div className="text-center py-12">
            <h3 className="text-lg font-semibold text-white">Nenhum cliente cadastrado</h3>
            <p className="text-slate-500">Adicione seu primeiro cliente para começar.</p>
             <Link to={createPageUrl("Clients")} className="mt-4 inline-block">
              <Button className="bg-white/5 hover:bg-white/10 text-[#E8ECF4] font-semibold border border-white/10">
                <Plus className="w-4 h-4 mr-2" />
                Adicionar Cliente
              </Button>
            </Link>
          </div>
        ) : (
          clients.slice(0, 7).map((client) => (
            <div key={client.id} className="flex items-center justify-between p-3 rounded-lg bg-white/5 hover:bg-white/10 transition-colors group">
              <div className="flex items-center gap-3 flex-1">
                <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#E8ECF4] to-[#8F98AA] text-[#0B0B0D] flex items-center justify-center">
                  <span className="text-[#0B0B0D] font-bold text-sm" style={{ fontFamily: "Montserrat, sans-serif" }}>
                    {client.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1">
                  <p className="font-medium text-white text-sm">{client.name}</p>
                  <p className="text-xs text-slate-400">{client.company}</p>
                </div>
              </div>
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}