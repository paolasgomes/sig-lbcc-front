"use client";

import { useMemo, useState } from "react";
import { format, startOfMonth } from "date-fns";
import { ptBR } from "date-fns/locale";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { PageHeader } from "@/components/layout/page-header";
import { useRelatorioDeOrdens } from "@/hooks/use-relatorios";
import { useFornecedores } from "@/hooks/use-fornecedores";
import { useAreas } from "@/hooks/use-areas";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Package,
  Truck,
  ClipboardList,
  FileDown,
  Printer,
  Search,
  RefreshCw,
  AlertTriangle,
  Ban,
  CheckCircle2,
  CalendarDays,
} from "lucide-react";
import type { FiltrosRelatorioOrdens } from "@/services/relatorios-service";
import { RelatorioPDF } from "@/lib/relatorios/pdf-utils";

const STATUS: { value: string; label: string }[] = [
  { value: "rascunho", label: "Rascunho (OF)" },
  { value: "enviada", label: "Enviada (OF)" },
  { value: "em_entrega", label: "Em entrega (OF)" },
  { value: "entregue", label: "Entregue (OF)" },
  { value: "finalizada", label: "Finalizada (OF)" },
  { value: "cancelada", label: "Cancelada" },
  { value: "pendente", label: "Pendente (OT)" },
  { value: "emitida", label: "Emitida (OT)" },
];

const STATUS_LABELS: Record<string, string> = {
  rascunho: "Rascunho",
  enviada: "Enviada",
  em_entrega: "Em entrega",
  entregue: "Entregue",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
  pendente: "Pendente",
  emitida: "Emitida",
};

function dataFormatada(data?: string | null) {
  if (!data) return "—";
  const valor = new Date(data);
  if (Number.isNaN(valor.getTime())) return "—";
  return valor.toLocaleDateString("pt-BR", { timeZone: "UTC" });
}

function moeda(valor?: number | string | null) {
  if (valor === null || valor === undefined || valor === "") return "Não informado";
  const numero = Number(valor);
  if (!Number.isFinite(numero)) return "Não informado";
  return numero.toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function nomeFornecedor(ordem: any) {
  return (
    ordem.fornecedores?.nome_fantasia ||
    ordem.fornecedores?.razao_social ||
    "—"
  );
}

function nomePaciente(ordem: any) {
  return ordem.pacientes?.nome || "—";
}

function detalhesOrdem(ordem: any, tipo: "OF" | "OT") {
  const ocorrencias = [
    ...(ordem.divergencias || []).map((item: any) => ({
      tipo: "Divergência",
      descricao: item.descricao || item.motivo || item.status || "Registro de divergência",
      data: item.created_at || item.data_abertura,
    })),
    ...(ordem.cancelamentos || []).map((item: any) => ({
      tipo: "Cancelamento",
      descricao: item.motivo || item.status || "Solicitação de cancelamento",
      data: item.created_at || item.data_solicitacao,
    })),
  ];

  const comprovacoes =
    tipo === "OF"
      ? (ordem.comprovacoes || []).map((item: any) => ({
          tipo: "Comprovação",
          descricao: `${item.status || "Registrada"} — ${(item.itens || []).length} item(ns)`,
          data: item.created_at,
        }))
      : (ordem.utilizacoes || []).map((item: any) => ({
          tipo: "Utilização de voucher",
          descricao:
            item.voucher?.codigo ||
            item.voucher?.numero_via ||
            "Voucher utilizado",
          data: item.data_utilizacao,
        }));

  return [...comprovacoes, ...ocorrencias];
}

export default function RelatorioOrdensPage() {
  const hoje = new Date();
  const [dataInicio, setDataInicio] = useState(
    format(startOfMonth(hoje), "yyyy-MM-dd"),
  );
  const [dataFim, setDataFim] = useState(format(hoje, "yyyy-MM-dd"));
  const [fornecedorId, setFornecedorId] = useState("todos");
  const [areaId, setAreaId] = useState("todas");
  const [status, setStatus] = useState("todos");
  const [filtrosAplicados, setFiltrosAplicados] =
    useState<FiltrosRelatorioOrdens | null>(null);

  const { fornecedores } = useFornecedores();
  const { areas } = useAreas();

  const filtrosConsulta = filtrosAplicados || {
    data_inicio: "",
    data_fim: "",
  };

  const relatorio = useRelatorioDeOrdens(filtrosConsulta);

  const ordensOF = relatorio.data?.ordens_fornecimento || [];
  const ordensOT = relatorio.data?.ordens_transporte || [];

  const totais = relatorio.data?.resumo || {
    total_of: 0,
    total_ot: 0,
    total_ordens: 0,
  };

  const filtrosValidos = Boolean(
    dataInicio &&
      dataFim &&
      dataInicio <= dataFim,
  );

  function gerarRelatorio() {
    if (!filtrosValidos) return;

    setFiltrosAplicados({
      data_inicio: dataInicio,
      data_fim: dataFim,
      ...(fornecedorId !== "todos" ? { fornecedor_id: fornecedorId } : {}),
      ...(areaId !== "todas" ? { area_id: areaId } : {}),
      ...(status !== "todos" ? { status } : {}),
    });
  }

  const totalComprovacoes = useMemo(
    () => ordensOF.reduce((total: number, ordem: any) => total + (ordem.comprovacoes?.length || 0), 0),
    [ordensOF],
  );

  const totalUtilizacoes = useMemo(
    () => ordensOT.reduce((total: number, ordem: any) => total + (ordem.utilizacoes?.length || 0), 0),
    [ordensOT],
  );

  const totalDivergencias =
    ordensOF.reduce((total: number, ordem: any) => total + (ordem.divergencias?.length || 0), 0) +
    ordensOT.reduce((total: number, ordem: any) => total + (ordem.divergencias?.length || 0), 0);

  const totalCancelamentos =
    ordensOF.reduce((total: number, ordem: any) => total + (ordem.cancelamentos?.length || 0), 0) +
    ordensOT.reduce((total: number, ordem: any) => total + (ordem.cancelamentos?.length || 0), 0);

  function criarRelatorioPDF() {
    if (!relatorio.data) return null;

    const periodo = `${dataFormatada(relatorio.data.periodo.data_inicio)} até ${dataFormatada(relatorio.data.periodo.data_fim)}`;

    const pdf = new RelatorioPDF({
      titulo: "Relatório de Ordens",
      periodo,
      orientacao: "landscape",
    });

    pdf.adicionarSecao(
      "1. Resumo das ordens",
      ["Indicador", "Quantidade"],
      [
        ["Total de ordens", String(totais.total_ordens)],
        ["Ordens de fornecimento (OF)", String(totais.total_of)],
        ["Ordens de transporte (OT)", String(totais.total_ot)],
      ],
    );

    const linhasOrdens = [
      ...ordensOF.map((ordem) => [
        "OF",
        String(ordem.numero || "—"),
        String(nomePaciente(ordem)),
        String(nomeFornecedor(ordem)),
        dataFormatada(ordem.data_emissao),
        String(STATUS_LABELS[ordem.status] || ordem.status || "—"),
        String(moeda(ordem.valor_total)),
      ]),
      ...ordensOT.map((ordem) => [
        "OT",
        String(ordem.numero || "—"),
        String(nomePaciente(ordem)),
        String(nomeFornecedor(ordem)),
        dataFormatada(ordem.data_emissao),
        String(STATUS_LABELS[ordem.status] || ordem.status || "—"),
        "Não informado",
      ]),
    ];

    const linhasTabela = linhasOrdens.length > 0
      ? linhasOrdens
      : [["—", "Nenhuma ordem encontrada.", "—", "—", "—", "—", "—"]];

    pdf.adicionarSecao(
      "2. Ordens de fornecimento e transporte",
      ["Tipo", "Número", "Paciente", "Fornecedor", "Emissão", "Status", "Valor"],
      linhasTabela,
    );

    pdf.adicionarSecao(
      "3. Indicadores operacionais",
      ["Indicador", "Quantidade"],
      [
        ["Comprovações de OF", String(totalComprovacoes)],
        ["Utilizações de voucher", String(totalUtilizacoes)],
        ["Divergências", String(totalDivergencias)],
        ["Cancelamentos", String(totalCancelamentos)],
      ],
    );

    return pdf;
  }

  function exportarPDF() {
    const pdf = criarRelatorioPDF();
    if (!pdf) return;

    pdf.salvar(`Relatorio_Ordens_${dataInicio}_${dataFim}.pdf`);
  }

  function imprimir() {
    const pdf = criarRelatorioPDF();
    if (!pdf) return;

    pdf.imprimir();
  }

  return (
    <ProtectedRoute allowedRoles={["admin", "gestor"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="nao-imprimir">
            <PageHeader
              title="Relatório de Ordens"
              description="Relatório consolidado de ordens de fornecimento e transporte"
              backHref="/relatorios"
              actions={
                <>
                  <Button
                    variant="outline"
                    onClick={imprimir}
                    disabled={!relatorio.data}
                  >
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir
                  </Button>
                  <Button
                    onClick={exportarPDF}
                    disabled={!relatorio.data}
                  >
                    <FileDown className="mr-2 h-4 w-4" />
                    Exportar PDF
                  </Button>
                </>
              }
            />
          </div>

          <Card className="nao-imprimir">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                Filtros do relatório
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
                <div className="space-y-2">
                  <label className="text-sm font-medium">Data inicial</label>
                  <Input
                    type="date"
                    value={dataInicio}
                    onChange={(event) => setDataInicio(event.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Data final</label>
                  <Input
                    type="date"
                    value={dataFim}
                    onChange={(event) => setDataFim(event.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Fornecedor</label>
                  <Select value={fornecedorId} onValueChange={setFornecedorId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos os fornecedores" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos os fornecedores</SelectItem>
                      {fornecedores
                        .filter((item) => item.ativo)
                        .map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.nomeFantasia || item.razaoSocial}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Área</label>
                  <Select value={areaId} onValueChange={setAreaId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todas as áreas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todas">Todas as áreas</SelectItem>
                      {areas
                        .filter((item) => item.ativa)
                        .map((item) => (
                          <SelectItem key={item.id} value={item.id}>
                            {item.nome}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium">Status</label>
                  <Select value={status} onValueChange={setStatus}>
                    <SelectTrigger>
                      <SelectValue placeholder="Todos os status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="todos">Todos os status</SelectItem>
                      {STATUS.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                          {item.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button
                  onClick={gerarRelatorio}
                  disabled={!filtrosValidos || relatorio.isFetching}
                >
                  {relatorio.isFetching ? (
                    <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <Search className="mr-2 h-4 w-4" />
                  )}
                  Gerar relatório
                </Button>
                {!filtrosValidos && (
                  <p className="text-sm text-destructive">
                    A data inicial deve ser menor ou igual à data final.
                  </p>
                )}
              </div>
            </CardContent>
          </Card>

          {relatorio.isError && (
            <Card className="border-destructive">
              <CardContent className="pt-6 text-sm text-destructive">
                Não foi possível gerar o relatório:{" "}
                {relatorio.error instanceof Error
                  ? relatorio.error.message
                  : "Erro inesperado."}
              </CardContent>
            </Card>
          )}

          {!filtrosAplicados && (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-12 text-center">
                <CalendarDays className="h-10 w-10 text-muted-foreground" />
                <p className="font-medium">Informe os filtros e gere o relatório</p>
                <p className="text-sm text-muted-foreground">
                  Selecione o período desejado para consultar as ordens.
                </p>
              </CardContent>
            </Card>
          )}

          {relatorio.isFetching && filtrosAplicados && (
            <div className="py-8 text-center text-sm text-muted-foreground">
              Consultando ordens...
            </div>
          )}

          {relatorio.data && !relatorio.isFetching && (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-sm text-muted-foreground">Total de ordens</p>
                      <p className="text-2xl font-bold">{totais.total_ordens}</p>
                    </div>
                    <ClipboardList className="h-8 w-8 text-primary" />
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-sm text-muted-foreground">Ordens de fornecimento</p>
                      <p className="text-2xl font-bold">{totais.total_of}</p>
                    </div>
                    <Package className="h-8 w-8 text-primary" />
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-sm text-muted-foreground">Ordens de transporte</p>
                      <p className="text-2xl font-bold">{totais.total_ot}</p>
                    </div>
                    <Truck className="h-8 w-8 text-primary" />
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center justify-between p-5">
                    <div>
                      <p className="text-sm text-muted-foreground">Divergências / cancelamentos</p>
                      <p className="text-2xl font-bold">
                        {totalDivergencias} / {totalCancelamentos}
                      </p>
                    </div>
                    <AlertTriangle className="h-8 w-8 text-amber-500" />
                  </CardContent>
                </Card>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Comprovações de OF</p>
                      <p className="text-lg font-semibold">{totalComprovacoes}</p>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="flex items-center gap-3 p-4">
                    <Truck className="h-5 w-5 text-blue-600" />
                    <div>
                      <p className="text-sm text-muted-foreground">Utilizações de voucher</p>
                      <p className="text-lg font-semibold">{totalUtilizacoes}</p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <div className="hidden print:block mb-4">
                <h1 className="text-xl font-bold">LIGA DE BATAGUASSU CONTRA O CÂNCER</h1>
                <p>RELATÓRIO DE ORDENS</p>
                <p>
                  Período: {dataFormatada(relatorio.data.periodo.data_inicio)} a{" "}
                  {dataFormatada(relatorio.data.periodo.data_fim)}
                </p>
              </div>

              <Tabs defaultValue="of" className="space-y-4">
                <div className="nao-imprimir">
                  <TabsList>
                    <TabsTrigger value="of">
                      <Package className="mr-2 h-4 w-4" />
                      Fornecimento ({ordensOF.length})
                    </TabsTrigger>
                    <TabsTrigger value="ot">
                      <Truck className="mr-2 h-4 w-4" />
                      Transporte ({ordensOT.length})
                    </TabsTrigger>
                  </TabsList>
                </div>

                <TabsContent value="of">
                  <Card>
                    <CardHeader>
                      <CardTitle>Ordens de fornecimento</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Número</TableHead>
                              <TableHead>Paciente</TableHead>
                              <TableHead>Fornecedor</TableHead>
                              <TableHead>Emissão</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead className="text-right">Valor</TableHead>
                              <TableHead>Registros</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {ordensOF.length ? (
                              ordensOF.map((ordem) => {
                                const detalhes = detalhesOrdem(ordem, "OF");
                                return (
                                  <TableRow key={ordem.id}>
                                    <TableCell className="font-medium">{ordem.numero || "—"}</TableCell>
                                    <TableCell>{nomePaciente(ordem)}</TableCell>
                                    <TableCell>{nomeFornecedor(ordem)}</TableCell>
                                    <TableCell>{dataFormatada(ordem.data_emissao)}</TableCell>
                                    <TableCell>{STATUS_LABELS[ordem.status] || ordem.status || "—"}</TableCell>
                                    <TableCell className="text-right">{moeda(ordem.valor_total)}</TableCell>
                                    <TableCell>
                                      <div className="flex flex-col gap-1 text-xs">
                                        <span>{ordem.comprovacoes?.length || 0} comprovação(ões)</span>
                                        <span>{ordem.divergencias?.length || 0} divergência(s)</span>
                                        <span>{ordem.cancelamentos?.length || 0} cancelamento(s)</span>
                                      </div>
                                      {detalhes.length > 0 && (
                                        <details className="mt-2">
                                          <summary className="cursor-pointer text-xs text-primary">
                                            Ver detalhes
                                          </summary>
                                          <div className="mt-2 space-y-2 text-xs">
                                            {detalhes.map((item: any, index: number) => (
                                              <div key={index} className="border-l-2 pl-2">
                                                <p className="font-medium">{item.tipo}</p>
                                                <p>{item.descricao}</p>
                                                <p className="text-muted-foreground">{dataFormatada(item.data)}</p>
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                );
                              })
                            ) : (
                              <TableRow>
                                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                  Nenhuma ordem de fornecimento encontrada no período.
                                </TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="ot">
                  <Card>
                    <CardHeader>
                      <CardTitle>Ordens de transporte</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="overflow-x-auto">
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Número</TableHead>
                              <TableHead>Paciente</TableHead>
                              <TableHead>Fornecedor</TableHead>
                              <TableHead>Emissão</TableHead>
                              <TableHead>Validade</TableHead>
                              <TableHead>Status</TableHead>
                              <TableHead>Registros</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {ordensOT.length ? (
                              ordensOT.map((ordem) => {
                                const detalhes = detalhesOrdem(ordem, "OT");
                                return (
                                  <TableRow key={ordem.id}>
                                    <TableCell className="font-medium">{ordem.numero || "—"}</TableCell>
                                    <TableCell>{nomePaciente(ordem)}</TableCell>
                                    <TableCell>{nomeFornecedor(ordem)}</TableCell>
                                    <TableCell>{dataFormatada(ordem.data_emissao)}</TableCell>
                                    <TableCell>{dataFormatada(ordem.validade_ate)}</TableCell>
                                    <TableCell>{STATUS_LABELS[ordem.status] || ordem.status || "—"}</TableCell>
                                    <TableCell>
                                      <div className="flex flex-col gap-1 text-xs">
                                        <span>{ordem.utilizacoes?.length || 0} utilização(ões)</span>
                                        <span>{ordem.divergencias?.length || 0} divergência(s)</span>
                                        <span>{ordem.cancelamentos?.length || 0} cancelamento(s)</span>
                                      </div>
                                      {detalhes.length > 0 && (
                                        <details className="mt-2">
                                          <summary className="cursor-pointer text-xs text-primary">
                                            Ver detalhes
                                          </summary>
                                          <div className="mt-2 space-y-2 text-xs">
                                            {detalhes.map((item: any, index: number) => (
                                              <div key={index} className="border-l-2 pl-2">
                                                <p className="font-medium">{item.tipo}</p>
                                                <p>{item.descricao}</p>
                                                <p className="text-muted-foreground">{dataFormatada(item.data)}</p>
                                              </div>
                                            ))}
                                          </div>
                                        </details>
                                      )}
                                    </TableCell>
                                  </TableRow>
                                );
                              })
                            ) : (
                              <TableRow>
                                <TableCell colSpan={7} className="py-8 text-center text-muted-foreground">
                                  Nenhuma ordem de transporte encontrada no período.
                                </TableCell>
                              </TableRow>
                            )}
                          </TableBody>
                        </Table>
                      </div>
                    </CardContent>
                  </Card>
                </TabsContent>
              </Tabs>
            </>
          )}
        </div>
      </DashboardLayout>

      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .nao-imprimir {
            display: none !important;
          }
          main,
          main * {
            visibility: visible;
          }
          main {
            position: absolute;
            inset: 0;
            width: 100%;
            padding: 0 !important;
          }
          details > summary {
            display: none;
          }
          details > div {
            display: block !important;
          }
          button {
            display: none !important;
          }
          @page {
            size: landscape;
            margin: 12mm;
          }
        }
      `}</style>
    </ProtectedRoute>
  );
}
