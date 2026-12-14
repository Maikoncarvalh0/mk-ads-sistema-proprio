import React from "react";
import { ExternalLink, Server } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function PublishedConnectionNotice() {
  return (
    <div className="rounded-2xl mk-surface p-5">
      <div className="flex items-center gap-2 mk-accent-text">
        <Server className="h-4 w-4" />
        <h2 className="text-sm font-semibold">Conexão disponível no app publicado</h2>
      </div>
      <p className="mt-3 text-sm leading-relaxed mk-text-muted">
        A prévia do editor não hospeda o servidor MCP. Por isso, copiar o endereço
        daqui ou enviá-lo ao Claude não funciona. Abra o app publicado para obter o endereço de conexão.
      </p>
      <Button asChild variant="outline" className="mt-4 bg-transparent mk-accent-text border-current hover:bg-transparent">
        <a href="https://mk-ads-sistema-02fd8566.base44.app/connect" target="_blank" rel="noopener noreferrer">
          <ExternalLink className="h-4 w-4" />
          Abrir app publicado
        </a>
      </Button>
    </div>
  );
}