"use client";

import { useEffect, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Check, ChevronsUpDown } from "lucide-react";
import { api } from "@/services/api";
import { Button } from "@/components/ui/button";
import { Command, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

type Opcao = { id: string; label: string };
type PaginaOpcoes = { opcoes: Opcao[]; pagina: number; temProxima: boolean };

export function FiltroComBusca({ titulo, tipo, valor, onChange }: {
  titulo: string;
  tipo: "pacientes" | "fornecedores";
  valor: string;
  onChange: (valor: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [busca, setBusca] = useState("");
  const [buscaAplicada, setBuscaAplicada] = useState("");
  const [pagina, setPagina] = useState(1);
  const [selecionada, setSelecionada] = useState<Opcao | null>(null);
  useEffect(() => {
    const timeout = setTimeout(() => setBuscaAplicada(busca), 300);
    return () => clearTimeout(timeout);
  }, [busca]);
  const query = useQuery({
    queryKey: ["opcoes-ordens", tipo, buscaAplicada, pagina],
    queryFn: async () => (await api.get<PaginaOpcoes>(`/fornecimento/consulta/opcoes/${tipo}`, {
      params: { ...(buscaAplicada.trim() ? { busca: buscaAplicada.trim() } : {}), pagina },
    })).data,
    enabled: aberto && busca === buscaAplicada,
  });
  const carregando = busca !== buscaAplicada || query.isLoading;
  return <div className="space-y-1 text-sm">
    <span>{titulo}</span>
    <Popover open={aberto} onOpenChange={setAberto}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" role="combobox" aria-label={titulo} aria-expanded={aberto} className="w-full justify-between font-normal">
          <span className="truncate">{valor && selecionada?.id === valor ? selecionada.label : "Todos"}</span>
          <ChevronsUpDown className="ml-2 size-4 shrink-0 opacity-50" />
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-[--radix-popover-trigger-width] p-0" align="start">
        <Command shouldFilter={false}>
          <CommandInput placeholder={`Buscar ${titulo.toLowerCase()}`} aria-label={`Buscar ${titulo.toLowerCase()}`} value={busca} onValueChange={(value) => { setBusca(value); setPagina(1); }} />
          <CommandList>
            {carregando ? <p className="p-3 text-sm">Carregando opções...</p> : query.isError ? <p className="p-3 text-sm" role="alert">Não foi possível carregar as opções. <Button type="button" variant="link" onClick={() => void query.refetch()}>Tentar novamente</Button></p> : <>
              {query.data?.opcoes.length === 0 && <p className="p-3 text-sm">Nenhum resultado encontrado.</p>}
              <CommandGroup>
                <CommandItem value="todos" onSelect={() => { setSelecionada(null); onChange(""); setAberto(false); }}><Check className={`mr-2 size-4 ${valor ? "opacity-0" : "opacity-100"}`} />Todos</CommandItem>
                {query.data?.opcoes.map((opcao) => <CommandItem key={opcao.id} value={opcao.id} onSelect={() => { setSelecionada(opcao); onChange(opcao.id); setAberto(false); }}><Check className={`mr-2 size-4 ${valor === opcao.id ? "opacity-100" : "opacity-0"}`} /><span>{opcao.label}</span><span className="ml-auto text-xs text-muted-foreground">{opcao.id}</span></CommandItem>)}
              </CommandGroup>
            </>}
          </CommandList>
          <div className="flex items-center justify-between border-t p-2">
            <Button type="button" variant="outline" size="sm" disabled={pagina === 1 || carregando} onClick={() => setPagina((atual) => atual - 1)}>Anterior</Button>
            <span>Página {pagina}</span>
            <Button type="button" variant="outline" size="sm" disabled={!query.data?.temProxima || carregando} onClick={() => setPagina((atual) => atual + 1)}>Próxima</Button>
          </div>
        </Command>
      </PopoverContent>
    </Popover>
  </div>;
}
