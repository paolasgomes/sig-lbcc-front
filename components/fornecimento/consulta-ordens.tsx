"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { api } from "@/services/api";
import { useAreas } from "@/hooks/use-areas";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FiltroComBusca } from "./filtro-com-busca";

type Pendencia = { tipo: string; data: string; dias_uteis?: number; id?: string };
type Ordem = {
  id: string; tipo: "OF" | "OT"; numero: string; paciente_nome: string | null;
  paciente_id: string | null; fornecedor_id: string | null;
  fornecedor_nome: string | null; cotacao_id: string | null; status: string;
  cotacao_numero: string | null; cotacao_descricao: string | null;
  data_emissao: string | null; data_envio: string | null; data_previsao_entrega: string | null;
  validade_ate: string | null; status_prazo: string | null; comprovacao: string;
  entregue: boolean; divergencias: { id: string; impeditiva: boolean }[];
  cancelamentos: { id: string }[]; pendencias?: Pendencia[];
};
const nomes: Record<string, string> = {
  normal: "Normal", proxima_expiracao: "Próxima à expiração", atrasada: "Atrasada",
  voucher_vencido: "Voucher vencido e não utilizado", divergencia_impeditiva: "Divergência impeditiva",
  cancelamento_pendente: "Cancelamento pendente", comprovada: "Comprovada",
  nao_comprovada: "Não comprovada", parcial: "Parcialmente comprovada",
};
const nome = (valor: string | null) => valor ? nomes[valor] || valor.replaceAll("_", " ") : "—";
const data = (valor: string | null) => valor ? valor.slice(0, 10).split("-").reverse().join("/") : "—";

export function ConsultaOrdens({ atencao = false }: { atencao?: boolean }) {
  const [filtros, setFiltros] = useState<Record<string, string>>({});
  const [aplicados, setAplicados] = useState<Record<string, string>>({});
  const { areas } = useAreas();
  const query = useQuery({
    queryKey: ["consulta-ordens", atencao, aplicados],
    queryFn: async () => (await api.get<Ordem[]>("/fornecimento/consulta/ordens", { params: { ...aplicados, visao: atencao ? "atencao" : "consulta" } })).data,
  });
  function campo(chave: string, valor: string) { setFiltros((atual) => ({ ...atual, [chave]: valor })); }
  const selectClass = "h-9 w-full rounded-md border bg-background px-3 text-sm";
  return <div className="space-y-4">
    <form className="grid gap-3 rounded-md border p-4 sm:grid-cols-2 lg:grid-cols-4" onSubmit={(event) => { event.preventDefault(); setAplicados(filtros); }}>
      {!atencao && <>
        <label className="text-sm">Tipo de ordem<select className={selectClass} value={filtros.tipo || ""} onChange={(e) => campo("tipo", e.target.value)}><option value="">Todos</option><option value="OF">Fornecimento</option><option value="OT">Transporte</option></select></label>
        <FiltroComBusca titulo="Paciente" tipo="pacientes" valor={filtros.paciente_id || ""} onChange={(valor) => campo("paciente_id", valor)} />
        <FiltroComBusca titulo="Fornecedor" tipo="fornecedores" valor={filtros.fornecedor_id || ""} onChange={(valor) => campo("fornecedor_id", valor)} />
        <label className="text-sm">Área<select className={selectClass} value={filtros.area || ""} onChange={(e) => campo("area", e.target.value)}><option value="">Todas</option>{areas.map((area) => <option key={area.id} value={area.id}>{area.nome}</option>)}</select></label>
        <label className="text-sm">Status operacional<select className={selectClass} value={filtros.status || ""} onChange={(e) => campo("status", e.target.value)}><option value="">Todos</option><option value="rascunho">Rascunho</option><option value="pendente">Pendente</option><option value="emitida">Emitida</option><option value="enviada">Enviada</option><option value="em_entrega">Em entrega</option><option value="entregue">Entregue</option><option value="utilizacao_comprovada">Utilização comprovada</option><option value="finalizada">Finalizada</option><option value="vencida">Vencida</option><option value="cancelada">Cancelada</option></select></label>
        <label className="text-sm">Divergências pendentes<select className={selectClass} value={filtros.divergencia || ""} onChange={(e) => campo("divergencia", e.target.value)}><option value="">Todas</option><option value="sim">Com divergências</option><option value="nao">Sem divergências</option></select></label>
        <label className="text-sm">Cancelamento<select className={selectClass} value={filtros.cancelamento || ""} onChange={(e) => campo("cancelamento", e.target.value)}><option value="">Todos</option><option value="sem_pendente">Sem solicitação pendente</option><option value="pendente">Pendente</option><option value="cancelada">Cancelada</option></select></label>
      </>}
      <label className="text-sm">Status do prazo<select className={selectClass} value={filtros.status_prazo || ""} onChange={(e) => campo("status_prazo", e.target.value)}><option value="">Todos</option>{!atencao && <option value="normal">Normal</option>}<option value="proxima_expiracao">Próxima à expiração</option><option value="atrasada">Atrasada</option></select></label>
      <label className="text-sm">{atencao ? "Pendência a partir de" : "Emissão a partir de"}<Input type="date" value={filtros.inicio || ""} onChange={(e) => campo("inicio", e.target.value)} /></label>
      <label className="text-sm">Até<Input type="date" min={filtros.inicio || undefined} value={filtros.fim || ""} onChange={(e) => campo("fim", e.target.value)} /></label>
      <div className="flex items-end gap-2"><Button type="submit">Filtrar</Button><Button type="button" variant="outline" onClick={() => { setFiltros({}); setAplicados({}); }}>Limpar</Button></div>
    </form>
    {query.isLoading && <p>Carregando ordens...</p>}
    {query.isError && <p role="alert">Não foi possível consultar as ordens. <Button variant="link" onClick={() => void query.refetch()}>Tentar novamente</Button></p>}
    {query.data?.length === 0 && <p>Nenhuma ordem encontrada para os filtros selecionados.</p>}
    <div className="space-y-3">{query.data?.map((ordem) => <article key={`${ordem.tipo}-${ordem.id}`} className="space-y-2 rounded-md border p-4 text-sm">
      <p className="font-semibold">{ordem.tipo} {ordem.numero} · {nome(ordem.status)}</p>
      <p>Paciente: {ordem.paciente_nome || "—"} · Fornecedor: {ordem.fornecedor_nome || "—"}</p>
      {ordem.tipo === "OF" ? <p>Cotação: {ordem.cotacao_id || "—"} · Envio: {data(ordem.data_envio)} · Limite: {data(ordem.data_previsao_entrega)} · Prazo: {nome(ordem.status_prazo)} · Comprovação: {nome(ordem.comprovacao)}</p> : <p>Emissão: {data(ordem.data_emissao)} · Validade: {data(ordem.validade_ate)} · Entrega: {ordem.entregue ? "Entregue" : "Pendente"} · Utilização: {nome(ordem.comprovacao)}</p>}
      {!atencao && <p>{ordem.divergencias.length ? `${ordem.divergencias.length} divergência(s) pendente(s)${ordem.divergencias.some((d) => d.impeditiva) ? ", com impedimento" : ""}` : "Sem divergências pendentes"} · {ordem.cancelamentos.length ? "Cancelamento pendente" : "Sem cancelamento pendente"}</p>}
      {ordem.pendencias?.map((p, i) => <p key={`${p.tipo}-${p.id || i}`}><strong>{nome(p.tipo)}</strong> · {data(p.data)}{p.dias_uteis !== undefined && ` · ${Math.abs(p.dias_uteis)} dia(s) úteis ${p.dias_uteis < 0 ? "em atraso" : "restantes"}`}{p.tipo === "divergencia_impeditiva" && p.id && <> · <Link className="underline" href={`/divergencias/${p.id}`}>Tratar divergência</Link></>}{p.tipo === "cancelamento_pendente" && <> · <Link className="underline" href="/divergencias">Tratar cancelamento</Link></>}</p>)}
      {ordem.tipo === "OF" && <Link className="underline" href={`/fornecimento/${ordem.id}`}>Abrir ordem</Link>}
    </article>)}</div>
  </div>;
}
