
import { useQuery } from "@tanstack/react-query";
import {
    buscarRelatorioPorPeriodo,
    buscarRelatorioDeOrdens,
} from "@/services/relatorios-service";

export function useRelatorioPorPeriodo(
    dataInicio: string,
    dataFim: string,
    ) {
    return useQuery({
        queryKey: ["relatorio-periodo", dataInicio, dataFim],
        queryFn: () => buscarRelatorioPorPeriodo(dataInicio, dataFim),
        enabled: Boolean(dataInicio && dataFim && dataInicio <= dataFim),
        staleTime: 1000 * 60 * 5,
    });
    }

export function useRelatorioDeOrdens(
    filtros: import("@/services/relatorios-service").FiltrosRelatorioOrdens,
) {
    return useQuery({
        queryKey: ["relatorio-ordens", filtros],
        queryFn: () => buscarRelatorioDeOrdens(filtros),
        enabled: Boolean(
            filtros.data_inicio &&
            filtros.data_fim &&
            filtros.data_inicio <= filtros.data_fim
        ),
        staleTime: 1000 * 60 * 5,
    });
}