"use client";

import { useState } from "react";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { usePacientes } from "@/hooks/use-pacientes";
import { StatusPaciente, TIPOS_ATENDIMENTO } from "@/types";
import { useCotacoes } from "@/hooks/use-cotacoes";
import { useAtendimentos } from "@/hooks/use-atendimentos";
import { getTipoAtendimentoLabel } from "@/lib/atendimentos-utils";
import { isCotacaoVencida } from "@/lib/cotacoes-utils";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { FieldGroup, Field, FieldLabel } from "@/components/ui/field";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  BarChart3,
  Users,
  ClipboardList,
  FileText,
  Download,
  TrendingUp,
  Calendar,
} from "lucide-react";
import {
  format,
  parseISO,
  isWithinInterval,
  startOfMonth,
  endOfMonth,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";

const COLORS = [
  "#EAB308",
  "#3B82F6",
  "#22C55E",
  "#F59E0B",
  "#2563EB",
];

export default function RelatoriosPage() {
  const { pacientes } = usePacientes();
  const { atendimentos } = useAtendimentos();
  const { cotacoes } = useCotacoes();

  const [periodoInicio, setPeriodoInicio] = useState(
    format(startOfMonth(new Date()), "yyyy-MM-dd"),
  );

  const [periodoFim, setPeriodoFim] = useState(
    format(endOfMonth(new Date()), "yyyy-MM-dd"),
  );

  const filtrarPorPeriodo = <
    T extends {
      data?: string;
      dataHora?: string;
      dataCriacao?: string;
      dataSolicitacao?: string;
      criadoEm?: string;
    },
  >(
    items: T[],
  ) => {
    return items.filter((item) => {
      const data =
        item.dataHora ||
        item.dataCriacao ||
        item.dataSolicitacao ||
        item.criadoEm ||
        item.data;

      if (!data) return false;

      try {
        return isWithinInterval(parseISO(data), {
          start: parseISO(periodoInicio),
          end: parseISO(periodoFim),
        });
      } catch {
        return false;
      }
    });
  };

  const atendimentosFiltrados = filtrarPorPeriodo(
    atendimentos.map((a) => ({ ...a, data: a.dataAtendimento })),
  );

  const cotacoesFiltradas = filtrarPorPeriodo(cotacoes);

  const pacientesPorStatus = [
    {
      name: "Ativos",
      value: pacientes.filter((p) => p.status === StatusPaciente.ATIVO).length,
    },
    {
      name: "Suspensos",
      value: pacientes.filter((p) => p.status === StatusPaciente.SUSPENSO).length,
    },
    {
      name: "Encerrados",
      value: pacientes.filter((p) => p.status === StatusPaciente.ENCERRADO).length,
    },
  ].filter((item) => item.value > 0);

  const atendimentosPorTipo = TIPOS_ATENDIMENTO.map((tipo) => ({
    name: getTipoAtendimentoLabel(tipo),
    value: atendimentosFiltrados.filter((a) => a.tipo === tipo).length,
  })).filter((item) => item.value > 0);

  const cotacoesPorStatus = [
    {
      name: "Abertas",
      value: cotacoesFiltradas.filter((c) => c.status === "aberta").length,
    },
    {
      name: "Em andamento",
      value: cotacoesFiltradas.filter(
        (c) => c.status === "em_andamento",
      ).length,
    },
    {
      name: "Prontas para anÃƒÆ’Ã‚Â¡lise",
      value: cotacoesFiltradas.filter(
        (c) => c.status === "pronta_para_analise",
      ).length,
    },
    {
      name: "Finalizadas",
      value: cotacoesFiltradas.filter((c) => c.status === "finalizada").length,
    },
    {
      name: "Canceladas",
      value: cotacoesFiltradas.filter((c) => c.status === "cancelada").length,
    },
  ].filter((item) => item.value > 0);

  const cotacoesAtivas = cotacoesFiltradas.filter(
    (c) => c.status !== "cancelada",
  ).length;

  const cotacoesCanceladas = cotacoesFiltradas.filter(
    (c) => c.status === "cancelada",
  ).length;

  const cotacoesVencidas = cotacoesFiltradas.filter(
    (c) =>
      c.status !== "cancelada" &&
      isCotacaoVencida(c.dataValidade),
  ).length;

  const statusAtendimentoLabel: Record<string, string> = {
    registrado: "Registrado",
    em_andamento: "Em andamento",
    concluido: "ConcluÃƒÆ’Ã‚Â­do",
    cancelado: "Cancelado",
  };

  return (
    <ProtectedRoute allowedRoles={["admin", "gestor"]}>
      <DashboardLayout>
        <div className="flex flex-col gap-6">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">RelatÃƒÆ’Ã‚Â³rios</h1>
              <p className="text-muted-foreground">
                Visualize estatÃƒÆ’Ã‚Â­sticas e indicadores do sistema
              </p>
            </div>
          </div>

          {/* Filtro de perÃƒÆ’Ã‚Â­odo */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="h-5 w-5" />
                PerÃƒÆ’Ã‚Â­odo de AnÃƒÆ’Ã‚Â¡lise
              </CardTitle>
            </CardHeader>
            <CardContent>
              <FieldGroup className="flex flex-col gap-4 sm:flex-row sm:items-end">
                <Field>
                  <FieldLabel>Data Inicial</FieldLabel>
                  <Input
                    type="date"
                    value={periodoInicio}
                    onChange={(e) => setPeriodoInicio(e.target.value)}
                  />
                </Field>

                <Field>
                  <FieldLabel>Data Final</FieldLabel>
                  <Input
                    type="date"
                    value={periodoFim}
                    onChange={(e) => setPeriodoFim(e.target.value)}
                  />
                </Field>
              </FieldGroup>
            </CardContent>
          </Card>

          {/* Estilo exclusivo de impressÃƒÆ’Ã‚Â£o */}
          <style jsx global>{`
            @media print {
              body * {
                visibility: hidden !important;
              }

              #relatorio-solicitacoes-gerais,
              #relatorio-solicitacoes-gerais * {
                visibility: visible !important;
              }

              #relatorio-solicitacoes-gerais {
                position: absolute !important;
                top: 0 !important;
                left: 0 !important;
                width: 100% !important;
                border: none !important;
                box-shadow: none !important;
                background: white !important;
                color: black !important;
              }

              #relatorio-solicitacoes-gerais th {
                background: #1e3a5f !important;
                color: white !important;
                print-color-adjust: exact;
                -webkit-print-color-adjust: exact;
              }

              #relatorio-solicitacoes-gerais .nao-imprimir {
                display: none !important;
              }
            }
          `}</style>

          {/* RF_S7 - RelatÃƒÆ’Ã‚Â³rio de SolicitaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes Gerais */}
          <Card id="relatorio-solicitacoes-gerais" className="border">
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <FileText className="h-5 w-5" />
                    RelatÃƒÆ’Ã‚Â³rio de SolicitaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes Gerais
                  </CardTitle>
                  <CardDescription>
                    LIGA DE BATAGUASSU CONTRA O CÃƒÆ’Ã¢â‚¬Å¡NCER ÃƒÂ¢Ã¢â€šÂ¬Ã¢â‚¬Â SIG-LBCC
                  </CardDescription>
                </div>

                <Button
                  type="button"
                  onClick={() => window.print()}
                  className="nao-imprimir"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Imprimir / Salvar PDF
                </Button>
              </div>
            </CardHeader>

            <CardContent>
              <div className="mb-4 space-y-1 text-sm">
                <p>
                  <strong>PerÃƒÆ’Ã‚Â­odo:</strong>{" "}
                  {format(parseISO(periodoInicio), "dd/MM/yyyy")} atÃƒÆ’Ã‚Â©{" "}
                  {format(parseISO(periodoFim), "dd/MM/yyyy")}
                </p>
                <p>
                  <strong>Data de geraÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o:</strong>{" "}
                  {format(new Date(), "dd/MM/yyyy 'ÃƒÆ’Ã‚Â s' HH:mm", {
                    locale: ptBR,
                  })}
                </p>
                <p>
                  <strong>Total de solicitaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes:</strong>{" "}
                  {atendimentosFiltrados.length}
                </p>
              </div>

              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Paciente</TableHead>
                      <TableHead>Data</TableHead>
                      <TableHead>ÃƒÆ’Ã‚Ârea</TableHead>
                      <TableHead>Tipo de atendimento</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {atendimentosFiltrados.length > 0 ? (
                      atendimentosFiltrados.map((atendimento) => (
                        <TableRow key={atendimento.id}>
                          <TableCell className="font-medium">
                            {atendimento.pacienteNome || "NÃƒÆ’Ã‚Â£o informado"}
                          </TableCell>
                          <TableCell>
                            {format(
                              parseISO(atendimento.dataAtendimento),
                              "dd/MM/yyyy",
                            )}
                          </TableCell>
                          <TableCell>
                            {atendimento.areaNome || "NÃƒÆ’Ã‚Â£o informada"}
                          </TableCell>
                          <TableCell>
                            {getTipoAtendimentoLabel(atendimento.tipo)}
                          </TableCell>
                          <TableCell>
                            {statusAtendimentoLabel[atendimento.status] ||
                              "NÃƒÆ’Ã‚Â£o informado"}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="py-6 text-center"
                        >
                          Nenhuma solicitaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o encontrada no perÃƒÆ’Ã‚Â­odo.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>

          {/* Cards de resumo */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Total de Pacientes
                </CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{pacientes.length}</div>
                <p className="text-xs text-muted-foreground">
                  {
                    pacientes.filter(
                      (p) => p.status === StatusPaciente.ATIVO,
                    ).length
                  }{" "}
                  ativos
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  Atendimentos no PerÃƒÆ’Ã‚Â­odo
                </CardTitle>
                <ClipboardList className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {atendimentosFiltrados.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  no perÃƒÆ’Ã‚Â­odo selecionado
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  CotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes no PerÃƒÆ’Ã‚Â­odo
                </CardTitle>
                <FileText className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {cotacoesFiltradas.length}
                </div>
                <p className="text-xs text-muted-foreground">
                  {cotacoesAtivas} em andamento, {cotacoesCanceladas} canceladas
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between pb-2">
                <CardTitle className="text-sm font-medium">
                  CotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes Vencidas
                </CardTitle>
                <TrendingUp className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{cotacoesVencidas}</div>
                <p className="text-xs text-muted-foreground">
                  CotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes nÃƒÆ’Ã‚Â£o canceladas com validade expirada
                </p>
              </CardContent>
            </Card>
          </div>

          {/* GrÃƒÆ’Ã‚Â¡ficos */}
          <div className="grid gap-6 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Atendimentos por ÃƒÆ’Ã‚Ârea
                </CardTitle>
                <CardDescription>
                  DistribuiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de atendimentos por ÃƒÆ’Ã‚Â¡rea de serviÃƒÆ’Ã‚Â§o
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex h-75 items-center justify-center text-muted-foreground">
                  Dados por ÃƒÆ’Ã‚Â¡rea nÃƒÆ’Ã‚Â£o disponÃƒÆ’Ã‚Â­veis para atendimentos.
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Pacientes por Status</CardTitle>
                <CardDescription>
                  DistribuiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o atual de pacientes por status
                </CardDescription>
              </CardHeader>
              <CardContent>
                {pacientesPorStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={pacientesPorStatus}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name} (${(percent * 100).toFixed(0)}%)`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {pacientesPorStatus.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.name}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-75 items-center justify-center text-muted-foreground">
                    Nenhum paciente cadastrado.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Atendimentos por Tipo</CardTitle>
                <CardDescription>
                  Tipos de atendimentos no perÃƒÆ’Ã‚Â­odo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {atendimentosPorTipo.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <PieChart>
                      <Pie
                        data={atendimentosPorTipo}
                        cx="50%"
                        cy="50%"
                        labelLine={false}
                        label={({ name, percent }) =>
                          `${name} (${(percent * 100).toFixed(0)}%)`
                        }
                        outerRadius={100}
                        fill="#8884d8"
                        dataKey="value"
                      >
                        {atendimentosPorTipo.map((entry, index) => (
                          <Cell
                            key={`cell-${entry.name}`}
                            fill={COLORS[index % COLORS.length]}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-75 items-center justify-center text-muted-foreground">
                    Nenhum atendimento no perÃƒÆ’Ã‚Â­odo selecionado.
                  </div>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>CotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes por Status</CardTitle>
                <CardDescription>
                  Status das cotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Âµes no perÃƒÆ’Ã‚Â­odo
                </CardDescription>
              </CardHeader>
              <CardContent>
                {cotacoesPorStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={cotacoesPorStatus} layout="vertical">
                      <CartesianGrid
                        strokeDasharray="3 3"
                        className="stroke-muted"
                      />
                      <XAxis type="number" className="text-xs" />
                      <YAxis
                        dataKey="name"
                        type="category"
                        className="text-xs"
                        width={120}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: "hsl(var(--card))",
                          border: "1px solid hsl(var(--border))",
                          borderRadius: "var(--radius)",
                        }}
                      />
                      <Bar
                        dataKey="value"
                        fill="var(--chart-2)"
                        radius={[0, 4, 4, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-75 items-center justify-center text-muted-foreground">
                    Nenhuma cotaÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o no perÃƒÆ’Ã‚Â­odo.
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Tabela resumo de pacientes */}
          <Card>
            <CardHeader>
              <CardTitle>Resumo por DiagnÃƒÆ’Ã‚Â³stico</CardTitle>
              <CardDescription>
                DistribuiÃƒÆ’Ã‚Â§ÃƒÆ’Ã‚Â£o de pacientes por tipo de cÃƒÆ’Ã‚Â¢ncer
              </CardDescription>
            </CardHeader>

            <CardContent>
              <div className="rounded-md border">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>DiagnÃƒÆ’Ã‚Â³stico</TableHead>
                      <TableHead className="text-center">
                        Quantidade
                      </TableHead>
                      <TableHead className="text-center">%</TableHead>
                    </TableRow>
                  </TableHeader>

                  <TableBody>
                    {(() => {
                      const diagnosticos = pacientes.reduce(
                        (acc, p) => {
                          if (p.diagnostico) {
                            acc[p.diagnostico] =
                              (acc[p.diagnostico] || 0) + 1;
                          }
                          return acc;
                        },
                        {} as Record<string, number>,
                      );

                      return Object.entries(diagnosticos)
                        .sort((a, b) => b[1] - a[1])
                        .slice(0, 10)
                        .map(([diagnostico, count]) => (
                          <TableRow key={diagnostico}>
                            <TableCell className="font-medium">
                              {diagnostico}
                            </TableCell>
                            <TableCell className="text-center">
                              {count}
                            </TableCell>
                            <TableCell className="text-center">
                              {(
                                (count / pacientes.length) *
                                100
                              ).toFixed(1)}
                              %
                            </TableCell>
                          </TableRow>
                        ));
                    })()}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
