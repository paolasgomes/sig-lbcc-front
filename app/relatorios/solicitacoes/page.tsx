"use client";

import { useState } from "react";
import { format, startOfMonth, endOfMonth } from "date-fns";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { PageHeader } from "@/components/layout/page-header";
import { useAtendimentos } from "@/hooks/use-atendimentos";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Download, FileText, Printer } from "lucide-react";
import { RelatorioPDF } from "@/lib/relatorios/pdf-utils";

const STATUS_LABELS: Record<string, string> = {
  aberta: "Aberta",
  em_andamento: "Em andamento",
  pronta_para_analise: "Pronta para análise",
  finalizada: "Finalizada",
  cancelada: "Cancelada",
  registrado: "Registrado",
  concluido: "Concluído",
  cancelado: "Cancelado",
};

const TIPO_ATENDIMENTO_LABELS: Record<string, string> = {
  consulta: "Consulta",
  exame: "Exame",
  procedimento: "Procedimento",
  internacao: "Internação",
  quimioterapia: "Quimioterapia",
  radioterapia: "Radioterapia",
  outro: "Outro",
};

function formatarData(data: string) {
  if (!data) return "—";
  return format(new Date(`${data.slice(0, 10)}T00:00:00`), "dd/MM/yyyy");
}

export default function RelatorioSolicitacoesPage() {
  const [periodoInicio, setPeriodoInicio] = useState(
    format(startOfMonth(new Date()), "yyyy-MM-dd"),
  );
  const [periodoFim, setPeriodoFim] = useState(
    format(endOfMonth(new Date()), "yyyy-MM-dd"),
  );

  const { atendimentos, isLoading } = useAtendimentos();

  const solicitacoes = atendimentos.filter((item) => {
    const data = item.dataAtendimento?.slice(0, 10);
    return Boolean(data && data >= periodoInicio && data <= periodoFim);
  });

  const handleExportarPDF = () => {
    try {
      const pdf = new RelatorioPDF({
        titulo: "Relatório de Solicitações Gerais",
        periodo: `${formatarData(periodoInicio)} até ${formatarData(periodoFim)}`,
        orientacao: "portrait",
      });

      const linhas = solicitacoes.length > 0
        ? solicitacoes.map((item) => [
            String(item.pacienteNome || "Não informado"),
            item.dataAtendimento ? formatarData(item.dataAtendimento) : "—",
            String(item.areaNome || "Não informada"),
            String(TIPO_ATENDIMENTO_LABELS[item.tipo] || item.tipo || "—"),
            String(STATUS_LABELS[item.status] || "Em andamento"),
          ])
        : [["Nenhuma solicitação encontrada no período.", "—", "—", "—", "—"]];

      pdf.adicionarSecao(
        "1. Solicitações registradas",
        ["Paciente", "Data", "Área", "Tipo de atendimento", "Status"],
        linhas,
      );

      pdf.adicionarObservacao(
        `Total de solicitações: ${solicitacoes.length}`,
      );

      pdf.salvar(`Relatorio_Solicitacoes_${periodoInicio}_${periodoFim}.pdf`);
    } catch (error) {
      console.error("Erro ao gerar PDF:", error);
      alert("Não foi possível gerar o PDF. Verifique o console.");
    }
  };

  return (
    <ProtectedRoute allowedRoles={["admin", "gestor"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <div className="nao-imprimir">
            <PageHeader
              title="Relatório de Solicitações Gerais"
              description="Consulta das solicitações registradas no sistema"
              backHref="/relatorios"
              actions={
                <>
                  <Button
                    variant="outline"
                    onClick={handleExportarPDF}
                    disabled={isLoading}
                  >
                    <Download className="mr-2 h-4 w-4" />
                    Exportar PDF
                  </Button>
                  <Button variant="outline" onClick={() => window.print()}>
                    <Printer className="mr-2 h-4 w-4" />
                    Imprimir
                  </Button>
                </>
              }
            />
          </div>

          <Card className="nao-imprimir">
            <CardHeader>
              <CardTitle>Período de análise</CardTitle>
              <CardDescription>
                Selecione o intervalo para consultar as solicitações.
              </CardDescription>
            </CardHeader>
            <CardContent className="flex flex-col gap-4 sm:flex-row">
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">Data inicial</label>
                <Input
                  type="date"
                  value={periodoInicio}
                  max={periodoFim}
                  onChange={(event) => setPeriodoInicio(event.target.value)}
                />
              </div>
              <div className="flex-1 space-y-2">
                <label className="text-sm font-medium">Data final</label>
                <Input
                  type="date"
                  value={periodoFim}
                  min={periodoInicio}
                  onChange={(event) => setPeriodoFim(event.target.value)}
                />
              </div>
            </CardContent>
          </Card>

          <Card id="relatorio-solicitacoes-gerais">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Relatório de Solicitações Gerais
              </CardTitle>
              <CardDescription>
                Liga de Bataguassu Contra o Câncer
              </CardDescription>
              <p className="text-sm text-muted-foreground">
                Período: {formatarData(periodoInicio)} até{" "}
                {formatarData(periodoFim)}
              </p>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <p className="py-6 text-center text-sm text-muted-foreground">
                  Carregando solicitações...
                </p>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Paciente</TableHead>
                          <TableHead>Data</TableHead>
                          <TableHead>Área</TableHead>
                          <TableHead>Tipo de atendimento</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {solicitacoes.length > 0 ? (
                          solicitacoes.map((item) => (
                            <TableRow key={item.id}>
                              <TableCell className="font-medium">
                                {item.pacienteNome || "Não informado"}
                              </TableCell>
                              <TableCell>
                                {item.dataAtendimento
                                  ? formatarData(item.dataAtendimento)
                                  : "—"}
                              </TableCell>
                              <TableCell>
                                {item.areaNome || "Não informada"}
                              </TableCell>
                              <TableCell>
                                {TIPO_ATENDIMENTO_LABELS[item.tipo] ||
                                  item.tipo ||
                                  "—"}
                              </TableCell>
                              <TableCell>
                                {STATUS_LABELS[item.status] || "Em andamento"}
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={5}
                              className="py-6 text-center text-muted-foreground"
                            >
                              Nenhuma solicitação encontrada no período.
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                  <p className="mt-4 text-sm text-muted-foreground">
                    Total de solicitações: {solicitacoes.length}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>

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
            background: white !important;
            color: black !important;
          }
          .nao-imprimir {
            display: none !important;
          }
          @page {
            margin: 12mm;
          }
        }
      `}</style>
    </ProtectedRoute>
  );
}
