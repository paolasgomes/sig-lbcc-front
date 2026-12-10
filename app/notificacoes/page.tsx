
"use client";

import Link from "next/link";
import { useState } from "react";
import { Archive, Bell, Check, ExternalLink } from "lucide-react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Empty } from "@/components/ui/empty";
import {
  useArquivarNotificacao,
  useMarcarNotificacaoComoLida,
  useNotificacoes,
} from "@/hooks/use-notificacoes";
import {
  formatDateOnly,
  getStatusPrazoLabel,
} from "@/lib/prazo-utils";

function formatCreatedAt(value: string) {
  return new Intl.DateTimeFormat("pt-BR", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

export default function NotificacoesPage() {
  const [dataInicio, setDataInicio] = useState("");
  const [dataFim, setDataFim] = useState("");
  const [tipo, setTipo] = useState("");
  const [situacao, setSituacao] = useState<
    "todas" | "lida" | "nao_lida"
  >("todas");

  const { notificacoes, isLoading, error } = useNotificacoes({
    dataInicio,
    dataFim,
    tipo,
    situacao,
  });

  const {
    marcarComoLida,
    isUpdating: marcandoComoLida,
  } = useMarcarNotificacaoComoLida();

  const {
    arquivar,
    isUpdating: arquivando,
  } = useArquivarNotificacao();

  function limparFiltros() {
    setDataInicio("");
    setDataFim("");
    setTipo("");
    setSituacao("todas");
  }

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold">
            Central de notificações
          </h1>
          <p className="text-sm text-muted-foreground">
            Acompanhe alertas direcionados a você e mantenha o histórico sem
            excluir registros.
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Filtros</CardTitle>
          </CardHeader>

          <CardContent>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <label
                  htmlFor="dataInicio"
                  className="text-sm font-medium"
                >
                  Data inicial
                </label>
                <input
                  id="dataInicio"
                  type="date"
                  value={dataInicio}
                  max={dataFim || undefined}
                  onChange={(event) => setDataInicio(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="dataFim"
                  className="text-sm font-medium"
                >
                  Data final
                </label>
                <input
                  id="dataFim"
                  type="date"
                  value={dataFim}
                  min={dataInicio || undefined}
                  onChange={(event) => setDataFim(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                />
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="tipo"
                  className="text-sm font-medium"
                >
                  Tipo de notificação
                </label>
                <select
                  id="tipo"
                  value={tipo}
                  onChange={(event) => setTipo(event.target.value)}
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="">Todos os tipos</option>
                  <option value="OF_PROXIMA_EXPIRACAO">
                    Próximo do vencimento
                  </option>
                  <option value="CANCELAMENTO_ORDEM_SOLICITADO">
                    Solicitação de cancelamento
                  </option>
                  <option value="CANCELAMENTO_ORDEM_DECIDIDO">
                    Decisão de cancelamento
                  </option>
                </select>
              </div>

              <div className="space-y-2">
                <label
                  htmlFor="situacao"
                  className="text-sm font-medium"
                >
                  Situação
                </label>
                <select
                  id="situacao"
                  value={situacao}
                  onChange={(event) =>
                    setSituacao(
                      event.target.value as
                        | "todas"
                        | "lida"
                        | "nao_lida",
                    )
                  }
                  className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  <option value="todas">Todas</option>
                  <option value="nao_lida">Não lidas</option>
                  <option value="lida">Lidas</option>
                </select>
              </div>
            </div>

            <div className="mt-4">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={limparFiltros}
              >
                Limpar filtros
              </Button>
            </div>
          </CardContent>
        </Card>

        {error && (
          <Card>
            <CardContent className="pt-6">
              <p className="text-sm text-destructive">{error}</p>
            </CardContent>
          </Card>
        )}

        {isLoading ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-muted-foreground">
              Carregando notificações...
            </CardContent>
          </Card>
        ) : notificacoes.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <Empty
                title="Nenhuma notificação"
                description="Não foram encontradas notificações para os filtros selecionados."
              />
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {notificacoes.map((notificacao) => {
              const tipoOrdem = (
  notificacao.dados.tipo_ordem ?? ""
).toLowerCase();

const ehOrdemTransporte =
  tipoOrdem.includes("transporte") ||
  tipoOrdem.includes("ot");

const ordemId =
  notificacao.dados.ordem_id ??
  notificacao.dados.ordem?.id;

const ordemNumero =
  notificacao.dados.ordem?.numero ??
  (ehOrdemTransporte
    ? "Ordem de transporte"
    : "Ordem de fornecimento");

const linkOrdem =
  notificacao.link ??
  (ehOrdemTransporte && ordemId
    ? `/fornecimento?aba=transporte&ordem=${encodeURIComponent(ordemId)}`
    : notificacao.ordemFornecimentoId
      ? `/fornecimento/${notificacao.ordemFornecimentoId}`
      : null);

              const paciente =
                notificacao.dados.paciente?.nome ?? "-";

              const fornecedor =
                notificacao.dados.fornecedor?.nome ?? "-";

              const cotacao =
                notificacao.dados.cotacao?.numero ?? "-";

              return (
                <Card
                  key={notificacao.id}
                  className={
                    notificacao.lidaEm
                      ? ""
                      : "border-primary/40 bg-primary/5"
                  }
                >
                  <CardHeader className="pb-3">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex items-start gap-3">
                        <div className="rounded-full bg-primary/10 p-2 text-primary">
                          <Bell className="h-4 w-4" />
                        </div>

                        <div>
                          <CardTitle className="text-base">
                            {notificacao.titulo}
                          </CardTitle>

                          <p className="mt-1 text-xs text-muted-foreground">
                            {formatCreatedAt(notificacao.criadoEm)}
                          </p>
                        </div>
                      </div>

                      {!notificacao.lidaEm && (
                        <Badge>Não lida</Badge>
                      )}
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <p className="text-sm">
                      {notificacao.mensagem}
                    </p>

                    <div className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-4">
                      <div>
                        <p className="text-muted-foreground">Ordem</p>
                        <p className="font-medium">{ordemNumero}</p>
                      </div>

                      <div>
                        <p className="text-muted-foreground">Paciente</p>
                        <p className="font-medium">{paciente}</p>
                      </div>

                      <div>
                        <p className="text-muted-foreground">Fornecedor</p>
                        <p className="font-medium">{fornecedor}</p>
                      </div>

                      <div>
                        <p className="text-muted-foreground">Cotação</p>
                        <p className="font-medium">{cotacao}</p>
                      </div>

                      <div>
                        <p className="text-muted-foreground">Data limite</p>
                        <p className="font-medium">
                          {formatDateOnly(notificacao.dataLimite)}
                        </p>
                      </div>

                      <div>
                        <p className="text-muted-foreground">Status</p>
                        <p className="font-medium">
                          {getStatusPrazoLabel(notificacao.statusPrazo)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {linkOrdem && (
  <Button asChild variant="outline" size="sm">
    <Link href={linkOrdem}>
      <ExternalLink className="mr-2 h-4 w-4" />
      Abrir ordem
    </Link>
  </Button>
)}

                      {!notificacao.lidaEm && (
                        <Button
                          variant="ghost"
                          size="sm"
                          disabled={marcandoComoLida}
                          onClick={() =>
                            void marcarComoLida(notificacao.id)
                          }
                        >
                          <Check className="mr-2 h-4 w-4" />
                          Marcar como lida
                        </Button>
                      )}

                      <Button
                        variant="ghost"
                        size="sm"
                        disabled={arquivando}
                        onClick={() => void arquivar(notificacao.id)}
                      >
                        <Archive className="mr-2 h-4 w-4" />
                        Arquivar
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
