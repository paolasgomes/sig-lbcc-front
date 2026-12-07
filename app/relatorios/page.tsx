"use client";

import Link from "next/link";
import { DashboardLayout } from "@/components/layout/dashboard-layout";
import { ProtectedRoute } from "@/components/auth/protected-route";
import { PageHeader } from "@/components/layout/page-header";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  CalendarDays,
  ClipboardList,
  Truck,
  ArrowRight,
} from "lucide-react";

const relatoriosAtendimentos = [
  {
    titulo: "Relatório por período",
    descricao:
      "Indicadores, atendimentos, cotações, fornecimentos, transportes e movimentações no período.",
    href: "/relatorios/periodo",
    icon: CalendarDays,
  },
  {
    titulo: "Solicitações gerais",
    descricao:
      "Consulte as solicitações registradas, com filtros por período e opção de impressão.",
    href: "/relatorios/solicitacoes",
    icon: ClipboardList,
  },
];

const relatoriosOrdens = [
  {
    titulo: "Relatório de ordens",
    descricao:
      "Acompanhe ordens de fornecimento e transporte, comprovações, utilizações, divergências e cancelamentos.",
    href: "/relatorios/ordens",
    icon: Truck,
  },
];

export default function RelatoriosPage() {
  return (
    <ProtectedRoute allowedRoles={["admin", "gestor"]}>
      <DashboardLayout>
        <div className="space-y-6">
          <PageHeader
            title="Relatórios"
            description="Acesse os relatórios e consulte as informações do sistema."
          />

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">
                Atendimentos e solicitações
              </h2>
              <p className="text-sm text-muted-foreground">
                Relatórios relacionados aos atendimentos e às solicitações.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {relatoriosAtendimentos.map((relatorio) => {
                const Icon = relatorio.icon;

                return (
                  <Link
                    key={relatorio.href}
                    href={relatorio.href}
                    className="group block"
                  >
                    <Card className="h-full transition-colors hover:border-primary/50">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Icon className="h-5 w-5 text-primary" />
                          </div>
                          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                        </div>
                        <CardTitle className="pt-2">
                          {relatorio.titulo}
                        </CardTitle>
                        <CardDescription>
                          {relatorio.descricao}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>

          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">
                Fornecimento e transporte
              </h2>
              <p className="text-sm text-muted-foreground">
                Relatórios relacionados às ordens e suas movimentações.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              {relatoriosOrdens.map((relatorio) => {
                const Icon = relatorio.icon;

                return (
                  <Link
                    key={relatorio.href}
                    href={relatorio.href}
                    className="group block"
                  >
                    <Card className="h-full transition-colors hover:border-primary/50">
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10">
                            <Icon className="h-5 w-5 text-primary" />
                          </div>
                          <ArrowRight className="h-5 w-5 text-muted-foreground transition-transform group-hover:translate-x-1" />
                        </div>
                        <CardTitle className="pt-2">
                          {relatorio.titulo}
                        </CardTitle>
                        <CardDescription>
                          {relatorio.descricao}
                        </CardDescription>
                      </CardHeader>
                    </Card>
                  </Link>
                );
              })}
            </div>
          </section>
        </div>
      </DashboardLayout>
    </ProtectedRoute>
  );
}
