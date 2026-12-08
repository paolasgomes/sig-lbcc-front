import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

type OrientacaoPDF = "portrait" | "landscape";

interface ConfiguracaoRelatorio {
  titulo: string;
  periodo: string;
  orientacao?: OrientacaoPDF;
}

const CORES = {
  azul: [23, 54, 93] as [number, number, number],
  cinza: [241, 245, 249] as [number, number, number],
  fundo: [238, 242, 247] as [number, number, number],
  texto: [31, 41, 55] as [number, number, number],
  secundario: [100, 116, 139] as [number, number, number],
  borda: [203, 213, 225] as [number, number, number],
  branco: [255, 255, 255] as [number, number, number],
};

export class RelatorioPDF {
  private doc: jsPDF;
  private y: number;

  constructor(configuracao: ConfiguracaoRelatorio) {
    this.doc = new jsPDF({
      orientation: configuracao.orientacao ?? "portrait",
      unit: "mm",
      format: "a4",
    });

    const largura = this.doc.internal.pageSize.getWidth();
    const centro = largura / 2;

    this.y = 18;

    // Cabeçalho institucional
    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(15);
    this.doc.setTextColor(...CORES.azul);
    this.doc.text("LIGA DE BATAGUASSU CONTRA O CÂNCER", centro, this.y, {
      align: "center",
    });

    this.y += 8;
    this.doc.setFontSize(12);
    this.doc.text(configuracao.titulo.toUpperCase(), centro, this.y, {
      align: "center",
    });

    this.y += 6;
    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(...CORES.secundario);
    this.doc.text(
      "SIG-LBCC — Sistema de Gestão da Liga de Bataguassu Contra o Câncer",
      centro,
      this.y,
      { align: "center" },
    );

    this.y += 4;
    this.doc.setDrawColor(...CORES.azul);
    this.doc.setLineWidth(0.8);
    this.doc.line(14, this.y, largura - 14, this.y);

    // Informações do relatório
    this.y += 9;
    this.doc.setFillColor(...CORES.fundo);
    this.doc.rect(14, this.y - 5, largura - 28, 16, "F");

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(9);
    this.doc.setTextColor(...CORES.texto);
    this.doc.text(`Período analisado: ${configuracao.periodo}`, 18, this.y + 1);

    const dataGeracao = new Intl.DateTimeFormat("pt-BR", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    }).format(new Date());

    this.doc.setFont("helvetica", "normal");
    this.doc.text(`Data de geração: ${dataGeracao}`, 18, this.y + 6);

    this.y += 18;
  }

  adicionarSecao(
    titulo: string,
    cabecalho: string[],
    linhas: string[][],
  ): void {
    const alturaPagina = this.doc.internal.pageSize.getHeight();

    // Evita deixar o título da seção isolado no final da página.
    if (this.y > alturaPagina - 35) {
      this.doc.addPage();
      this.y = 20;
    }

    this.doc.setFont("helvetica", "bold");
    this.doc.setFontSize(11);
    this.doc.setTextColor(...CORES.azul);
    this.doc.text(titulo, 14, this.y);

    this.y += 3;

    autoTable(this.doc, {
      startY: this.y,
      head: [cabecalho],
      body: linhas,
      theme: "grid",
      margin: { left: 14, right: 14, bottom: 22 },
      headStyles: {
        fillColor: CORES.azul,
        textColor: CORES.branco,
        fontStyle: "bold",
        fontSize: 8,
      },
      bodyStyles: {
        fontSize: 8,
        textColor: CORES.texto,
        cellPadding: 2.5,
        overflow: "linebreak",
      },
      alternateRowStyles: {
        fillColor: CORES.cinza,
      },
      styles: {
        lineColor: CORES.borda,
        lineWidth: 0.2,
        valign: "middle",
      },
      rowPageBreak: "avoid",
    });

    const tabela = this.doc as jsPDF & {
      lastAutoTable?: { finalY: number };
    };

    this.y = (tabela.lastAutoTable?.finalY ?? this.y) + 9;
  }

  adicionarObservacao(texto: string): void {
    const largura = this.doc.internal.pageSize.getWidth() - 28;
    const alturaPagina = this.doc.internal.pageSize.getHeight();
    const linhas = this.doc.splitTextToSize(texto, largura);
    const alturaTexto = linhas.length * 4;

    if (this.y + alturaTexto > alturaPagina - 25) {
      this.doc.addPage();
      this.y = 20;
    }

    this.doc.setFont("helvetica", "normal");
    this.doc.setFontSize(8);
    this.doc.setTextColor(71, 85, 105);
    this.doc.text(linhas, 14, this.y);

    this.y += alturaTexto + 4;
  }

  imprimir(): void {
    this.doc.autoPrint();
    const url = this.doc.output("bloburl");
    window.open(url, "_blank");
  }
  salvar(nomeArquivo: string): void {
    const totalPaginas = this.doc.getNumberOfPages();
    const largura = this.doc.internal.pageSize.getWidth();
    const altura = this.doc.internal.pageSize.getHeight();

    // Rodapé e numeração em todas as páginas.
    for (let pagina = 1; pagina <= totalPaginas; pagina++) {
      this.doc.setPage(pagina);

      this.doc.setDrawColor(...CORES.borda);
      this.doc.setLineWidth(0.2);
      this.doc.line(14, altura - 17, largura - 14, altura - 17);

      this.doc.setFont("helvetica", "normal");
      this.doc.setFontSize(7);
      this.doc.setTextColor(...CORES.secundario);

      this.doc.text(
        "SIG-LBCC — Documento gerado eletronicamente para consulta e controle interno.",
        largura / 2,
        altura - 11,
        { align: "center" },
      );

      this.doc.text(
        `Página ${pagina} de ${totalPaginas}`,
        largura - 14,
        altura - 6,
        { align: "right" },
      );
    }

    this.doc.save(nomeArquivo);
  }
}
