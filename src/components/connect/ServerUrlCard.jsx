import React, { useState } from "react";
import { Copy, Check, Server } from "lucide-react";
import { Button } from "@/components/ui/button";
import PublishedConnectionNotice from "@/components/connect/PublishedConnectionNotice";

export default function ServerUrlCard({ url }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (e) {
      setCopied(false);
    }
  };

  if (!url) return <PublishedConnectionNotice />;

  return (
    <div className="rounded-2xl border border-[#C5CBD6]/20 bg-white/5 backdrop-blur-sm p-5">
      <div className="flex items-center gap-2 mb-3">
        <Server className="w-4 h-4 text-[#C5CBD6]" />
        <span className="text-xs uppercase tracking-wide font-semibold text-slate-400">
          Endereço do servidor MCP
        </span>
      </div>
      <div className="flex flex-col sm:flex-row gap-3">
        <code className="flex-1 min-w-0 rounded-lg border border-white/10 bg-black/40 px-3 py-2.5 text-sm text-[#E8ECF4] break-all">
          {url}
        </code>
        <Button
          onClick={copy}
          className="bg-gradient-to-r from-[#5B6B8C] to-[#3F4C66] hover:from-[#4E5D7A] hover:to-[#323C52] text-white font-semibold shrink-0"
        >
          {copied ? <Check className="w-4 h-4 mr-2" /> : <Copy className="w-4 h-4 mr-2" />}
          {copied ? "Copiado" : "Copiar"}
        </Button>
      </div>
      <p className="text-xs text-slate-500 mt-3">
        Adicione este endereço ao assistente como servidor MCP, não como uma página comum.
        A conexão exige login e aprovação de acesso.
      </p>
    </div>
  );
}