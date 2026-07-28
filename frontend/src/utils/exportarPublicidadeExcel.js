import ExcelJS from "exceljs";

const CORES = {
  azul: "3483FA",
  azulEscuro: "1E3A5F",
  azulClaro: "EAF2FF",
  amarelo: "FFE600",
  verde: "16A34A",
  verdeClaro: "DCFCE7",
  vermelho: "DC2626",
  vermelhoClaro: "FEE2E2",
  laranja: "F59E0B",
  cinzaEscuro: "334155",
  cinza: "64748B",
  cinzaClaro: "F1F5F9",
  borda: "D9E2EC",
  branco: "FFFFFF",
  preto: "0F172A",
};

const FORMATO_MOEDA =
  '[$R$-pt-BR] #,##0.00;[Red]-[$R$-pt-BR] #,##0.00';

const FORMATO_INTEIRO = "#,##0";

const FORMATO_DECIMAL = "0.00";

const FORMATO_PERCENTUAL = '0.00"%"';

const FORMATO_ROAS = '0.00"x"';

function numero(valor) {
  const convertido = Number(valor);

  return Number.isFinite(convertido)
    ? convertido
    : 0;
}

function formatarData(data) {
  if (!data) {
    return "-";
  }

  const partes = String(data).split("-");

  if (partes.length !== 3) {
    return String(data);
  }

  const [ano, mes, dia] = partes;

  return `${dia}/${mes}/${ano}`;
}

function formatarDataArquivo(data) {
  if (!data) {
    return "periodo";
  }

  return String(data).replaceAll("-", "");
}

function traduzirStatus(status) {
  const normalizado = String(
    status || ""
  ).toLowerCase();

  const traducoes = {
    active: "Ativa",
    paused: "Pausada",
    idle: "Inativa",
    inactive: "Inativa",
  };

  return (
    traducoes[normalizado] ||
    status ||
    "Não informado"
  );
}

function aplicarBorda(celula) {
  celula.border = {
    top: {
      style: "thin",
      color: {
        argb: CORES.borda,
      },
    },
    left: {
      style: "thin",
      color: {
        argb: CORES.borda,
      },
    },
    bottom: {
      style: "thin",
      color: {
        argb: CORES.borda,
      },
    },
    right: {
      style: "thin",
      color: {
        argb: CORES.borda,
      },
    },
  };
}

function aplicarCabecalho(
  linha,
  corFundo = CORES.azulEscuro
) {
  linha.height = 28;

  linha.eachCell((celula) => {
    celula.font = {
      name: "Calibri",
      size: 11,
      bold: true,
      color: {
        argb: CORES.branco,
      },
    };

    celula.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: corFundo,
      },
    };

    celula.alignment = {
      vertical: "middle",
      horizontal: "center",
      wrapText: true,
    };

    aplicarBorda(celula);
  });
}

function estilizarLinhaDados(
  linha,
  indice,
  totalColunas
) {
  const corFundo =
    indice % 2 === 0
      ? CORES.branco
      : CORES.cinzaClaro;

  linha.height = 23;

  for (
    let coluna = 1;
    coluna <= totalColunas;
    coluna += 1
  ) {
    const celula = linha.getCell(coluna);

    celula.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: corFundo,
      },
    };

    celula.font = {
      name: "Calibri",
      size: 10,
      color: {
        argb: CORES.preto,
      },
    };

    celula.alignment = {
      vertical: "middle",
      horizontal:
        coluna === 2 || coluna === 5
          ? "left"
          : "center",
      wrapText: coluna === 2 || coluna === 5,
    };

    aplicarBorda(celula);
  }
}

function estilizarStatus(celula, status) {
  const normalizado = String(
    status || ""
  ).toLowerCase();

  if (
    normalizado === "ativa" ||
    normalizado === "active"
  ) {
    celula.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: CORES.verdeClaro,
      },
    };

    celula.font = {
      bold: true,
      color: {
        argb: CORES.verde,
      },
    };

    return;
  }

  if (
    normalizado === "pausada" ||
    normalizado === "paused"
  ) {
    celula.fill = {
      type: "pattern",
      pattern: "solid",
      fgColor: {
        argb: "FEF3C7",
      },
    };

    celula.font = {
      bold: true,
      color: {
        argb: CORES.laranja,
      },
    };
  }
}

function estilizarDesempenho(
  celula,
  valor,
  meta,
  tipo
) {
  const numeroValor = numero(valor);
  const numeroMeta = numero(meta);

  let positivo = false;

  if (tipo === "roas") {
    positivo =
      numeroMeta === 0 ||
      numeroValor >= numeroMeta;
  }

  if (tipo === "acos") {
    positivo =
      numeroMeta === 0 ||
      numeroValor <= numeroMeta;
  }

  celula.font = {
    name: "Calibri",
    size: 10,
    bold: true,
    color: {
      argb: positivo
        ? CORES.verde
        : CORES.vermelho,
    },
  };

  celula.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: positivo
        ? CORES.verdeClaro
        : CORES.vermelhoClaro,
    },
  };
}

function configurarPagina(
  planilha,
  orientacao = "landscape"
) {
  planilha.pageSetup = {
    orientation: orientacao,
    fitToPage: true,
    fitToWidth: 1,
    fitToHeight: 0,
    paperSize: 9,
    margins: {
      left: 0.25,
      right: 0.25,
      top: 0.4,
      bottom: 0.4,
      header: 0.2,
      footer: 0.2,
    },
  };

  planilha.headerFooter = {
    oddFooter:
      "Relatório gerado pelo sistema de Publicidade",
  };

  planilha.views = [
    {
      state: "frozen",
      ySplit: 1,
      showGridLines: false,
    },
  ];
}

function adicionarTitulo(
  planilha,
  titulo,
  subtitulo,
  ultimaColuna
) {
  planilha.mergeCells(
    `A1:${ultimaColuna}2`
  );

  const tituloCelula =
    planilha.getCell("A1");

  tituloCelula.value = titulo;

  tituloCelula.font = {
    name: "Calibri",
    size: 22,
    bold: true,
    color: {
      argb: CORES.branco,
    },
  };

  tituloCelula.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: CORES.azulEscuro,
    },
  };

  tituloCelula.alignment = {
    vertical: "middle",
    horizontal: "left",
  };

  planilha.getRow(1).height = 30;
  planilha.getRow(2).height = 16;

  planilha.mergeCells(
    `A3:${ultimaColuna}3`
  );

  const subtituloCelula =
    planilha.getCell("A3");

  subtituloCelula.value = subtitulo;

  subtituloCelula.font = {
    name: "Calibri",
    size: 11,
    color: {
      argb: CORES.cinza,
    },
  };

  subtituloCelula.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: CORES.azulClaro,
    },
  };

  subtituloCelula.alignment = {
    vertical: "middle",
    horizontal: "left",
  };

  planilha.getRow(3).height = 24;
}

function adicionarCardResumo(
  planilha,
  intervalo,
  titulo,
  valor,
  formato,
  corFundo = CORES.azulClaro
) {
  planilha.mergeCells(intervalo);

  const celulaInicial =
    intervalo.split(":")[0];

  const celula =
    planilha.getCell(celulaInicial);

  celula.value = {
    richText: [
      {
        text: `${titulo}\n`,
        font: {
          size: 10,
          color: {
            argb: CORES.cinza,
          },
        },
      },
      {
        text: String(valor),
        font: {
          size: 16,
          bold: true,
          color: {
            argb: CORES.preto,
          },
        },
      },
    ],
  };

  celula.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: corFundo,
    },
  };

  celula.alignment = {
    vertical: "middle",
    horizontal: "left",
    wrapText: true,
  };

  aplicarBorda(celula);

  if (formato) {
    celula.numFmt = formato;
  }
}

function criarAbaResumo(
  workbook,
  dados
) {
  const planilha =
    workbook.addWorksheet("Resumo", {
      properties: {
        tabColor: {
          argb: CORES.azul,
        },
      },
    });

  planilha.views = [
    {
      showGridLines: false,
    },
  ];

  planilha.columns = [
    { width: 22 },
    { width: 18 },
    { width: 4 },
    { width: 22 },
    { width: 18 },
    { width: 4 },
    { width: 22 },
    { width: 18 },
  ];

  adicionarTitulo(
    planilha,
    "Relatório de Publicidade — Mercado Livre",
    `Período: ${formatarData(
      dados.periodo?.dateFrom
    )} até ${formatarData(
      dados.periodo?.dateTo
    )}`,
    "H"
  );

  planilha.getRow(5).height = 55;
  planilha.getRow(6).height = 55;
  planilha.getRow(8).height = 55;
  planilha.getRow(9).height = 55;

  adicionarCardResumo(
    planilha,
    "A5:B6",
    "Campanhas",
    numero(dados.totalCampanhas),
    FORMATO_INTEIRO
  );

  adicionarCardResumo(
    planilha,
    "D5:E6",
    "Anúncios patrocinados",
    numero(dados.totalAnunciosAtuais),
    FORMATO_INTEIRO
  );

  adicionarCardResumo(
    planilha,
    "G5:H6",
    "Impressões",
    numero(dados.resumo?.impressoes)
      .toLocaleString("pt-BR"),
    FORMATO_INTEIRO
  );

  adicionarCardResumo(
    planilha,
    "A8:B9",
    "Cliques",
    numero(dados.resumo?.cliques)
      .toLocaleString("pt-BR"),
    FORMATO_INTEIRO
  );

  adicionarCardResumo(
    planilha,
    "D8:E9",
    "Investimento",
    numero(
      dados.resumo?.investimento
    ).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    }),
    FORMATO_MOEDA,
    "FFF8CC"
  );

  adicionarCardResumo(
    planilha,
    "G8:H9",
    "Receita atribuída",
    numero(
      dados.resumo?.receitaAtribuida
    ).toLocaleString("pt-BR", {
      style: "currency",
      currency: "BRL",
    }),
    FORMATO_MOEDA,
    CORES.verdeClaro
  );

  planilha.getRow(11).height = 55;
  planilha.getRow(12).height = 55;

  adicionarCardResumo(
    planilha,
    "A11:B12",
    "Vendas atribuídas",
    numero(
      dados.resumo?.unidadesVendidas
    ).toLocaleString("pt-BR"),
    FORMATO_INTEIRO
  );

  adicionarCardResumo(
    planilha,
    "D11:E12",
    "ROAS",
    `${numero(
      dados.resumo?.roas
    ).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}x`,
    FORMATO_ROAS,
    CORES.verdeClaro
  );

  adicionarCardResumo(
    planilha,
    "G11:H12",
    "ACOS",
    `${numero(
      dados.resumo?.acos
    ).toLocaleString("pt-BR", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}%`,
    FORMATO_PERCENTUAL,
    "FFF8CC"
  );

  planilha.mergeCells("A14:H14");

  const tituloIndicadores =
    planilha.getCell("A14");

  tituloIndicadores.value =
    "Indicadores complementares";

  tituloIndicadores.font = {
    bold: true,
    size: 13,
    color: {
      argb: CORES.branco,
    },
  };

  tituloIndicadores.fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: {
      argb: CORES.azul,
    },
  };

  tituloIndicadores.alignment = {
    vertical: "middle",
    horizontal: "left",
  };

  planilha.getRow(14).height = 25;

  const indicadores = [
    [
      "CPC médio",
      numero(dados.resumo?.cpc),
      FORMATO_MOEDA,
    ],
    [
      "CTR",
      numero(dados.resumo?.ctr),
      FORMATO_PERCENTUAL,
    ],
    [
      "CVR",
      numero(dados.resumo?.cvr),
      FORMATO_PERCENTUAL,
    ],
    [
      "Atualizado em",
      new Date().toLocaleString(
        "pt-BR"
      ),
      null,
    ],
  ];

  indicadores.forEach(
    (
      [indicador, valor, formato],
      indice
    ) => {
      const linha = 15 + indice;

      planilha.getCell(
        `A${linha}`
      ).value = indicador;

      planilha.getCell(
        `A${linha}`
      ).font = {
        bold: true,
        color: {
          argb: CORES.cinzaEscuro,
        },
      };

      planilha.getCell(
        `B${linha}`
      ).value = valor;

      if (formato) {
        planilha.getCell(
          `B${linha}`
        ).numFmt = formato;
      }

      planilha.mergeCells(
        `B${linha}:H${linha}`
      );

      for (
        let coluna = 1;
        coluna <= 8;
        coluna += 1
      ) {
        const celula =
          planilha.getRow(
            linha
          ).getCell(coluna);

        celula.fill = {
          type: "pattern",
          pattern: "solid",
          fgColor: {
            argb:
              indice % 2 === 0
                ? CORES.branco
                : CORES.cinzaClaro,
          },
        };

        celula.alignment = {
          vertical: "middle",
          horizontal:
            coluna === 1
              ? "left"
              : "right",
        };

        aplicarBorda(celula);
      }

      planilha.getRow(
        linha
      ).height = 23;
    }
  );

  configurarPagina(
    planilha,
    "portrait"
  );

  return planilha;
}

function criarAbaCampanhas(
  workbook,
  dados
) {
  const planilha =
    workbook.addWorksheet(
      "Campanhas",
      {
        properties: {
          tabColor: {
            argb: CORES.azul,
          },
        },
      }
    );

  const colunas = [
    {
      header: "ID da campanha",
      key: "id",
      width: 16,
    },
    {
      header: "Campanha",
      key: "campanha",
      width: 42,
    },
    {
      header: "Status",
      key: "status",
      width: 14,
    },
    {
      header: "Anúncios patrocinados",
      key: "anuncios",
      width: 22,
    },
    {
      header: "Orçamento diário",
      key: "orcamento",
      width: 18,
    },
    {
      header: "ROAS objetivo",
      key: "roasObjetivo",
      width: 16,
    },
    {
      header: "ACOS objetivo",
      key: "acosObjetivo",
      width: 16,
    },
    {
      header: "Impressões",
      key: "impressoes",
      width: 16,
    },
    {
      header: "Cliques",
      key: "cliques",
      width: 14,
    },
    {
      header: "CTR",
      key: "ctr",
      width: 12,
    },
    {
      header: "CPC",
      key: "cpc",
      width: 14,
    },
    {
      header: "Investimento",
      key: "investimento",
      width: 18,
    },
    {
      header: "Vendas atribuídas",
      key: "vendas",
      width: 20,
    },
    {
      header: "Vendas diretas",
      key: "vendasDiretas",
      width: 17,
    },
    {
      header: "Vendas indiretas",
      key: "vendasIndiretas",
      width: 18,
    },
    {
      header: "Receita atribuída",
      key: "receita",
      width: 20,
    },
    {
      header: "Receita direta",
      key: "receitaDireta",
      width: 18,
    },
    {
      header: "Receita indireta",
      key: "receitaIndireta",
      width: 20,
    },
    {
      header: "ROAS",
      key: "roas",
      width: 12,
    },
    {
      header: "ACOS",
      key: "acos",
      width: 12,
    },
  ];

  planilha.columns = colunas;

  aplicarCabecalho(
    planilha.getRow(1)
  );

  dados.campanhas.forEach(
    (campanha, indice) => {
      const linha =
        planilha.addRow({
          id: numero(campanha.id),
          campanha:
            campanha.nome,
          status:
            traduzirStatus(
              campanha.status
            ),
          anuncios:
            numero(
              campanha.quantidadeAnuncios
            ),
          orcamento:
            numero(
              campanha.orcamentoDiario
            ),
          roasObjetivo:
            numero(
              campanha.roasObjetivo
            ),
          acosObjetivo:
            numero(
              campanha.acosObjetivo
            ),
          impressoes:
            numero(
              campanha.metricas
                ?.impressoes
            ),
          cliques:
            numero(
              campanha.metricas
                ?.cliques
            ),
          ctr:
            numero(
              campanha.metricas
                ?.ctr
            ),
          cpc:
            numero(
              campanha.metricas
                ?.cpc
            ),
          investimento:
            numero(
              campanha.metricas
                ?.investimento
            ),
          vendas:
            numero(
              campanha.metricas
                ?.unidadesVendidas
            ),
          vendasDiretas:
            numero(
              campanha.metricas
                ?.unidadesDiretas
            ),
          vendasIndiretas:
            numero(
              campanha.metricas
                ?.unidadesIndiretas
            ),
          receita:
            numero(
              campanha.metricas
                ?.receitaAtribuida
            ),
          receitaDireta:
            numero(
              campanha.metricas
                ?.receitaDireta
            ),
          receitaIndireta:
            numero(
              campanha.metricas
                ?.receitaIndireta
            ),
          roas:
            numero(
              campanha.metricas
                ?.roas
            ),
          acos:
            numero(
              campanha.metricas
                ?.acos
            ),
        });

      estilizarLinhaDados(
        linha,
        indice,
        colunas.length
      );

      estilizarStatus(
        linha.getCell(3),
        linha.getCell(3).value
      );

      linha.getCell(5).numFmt =
        FORMATO_MOEDA;

      linha.getCell(6).numFmt =
        FORMATO_ROAS;

      linha.getCell(7).numFmt =
        FORMATO_PERCENTUAL;

      linha.getCell(8).numFmt =
        FORMATO_INTEIRO;

      linha.getCell(9).numFmt =
        FORMATO_INTEIRO;

      linha.getCell(10).numFmt =
        FORMATO_PERCENTUAL;

      linha.getCell(11).numFmt =
        FORMATO_MOEDA;

      linha.getCell(12).numFmt =
        FORMATO_MOEDA;

      linha.getCell(13).numFmt =
        FORMATO_INTEIRO;

      linha.getCell(14).numFmt =
        FORMATO_INTEIRO;

      linha.getCell(15).numFmt =
        FORMATO_INTEIRO;

      linha.getCell(16).numFmt =
        FORMATO_MOEDA;

      linha.getCell(17).numFmt =
        FORMATO_MOEDA;

      linha.getCell(18).numFmt =
        FORMATO_MOEDA;

      linha.getCell(19).numFmt =
        FORMATO_ROAS;

      linha.getCell(20).numFmt =
        FORMATO_PERCENTUAL;

      estilizarDesempenho(
        linha.getCell(19),
        campanha.metricas?.roas,
        campanha.roasObjetivo,
        "roas"
      );

      estilizarDesempenho(
        linha.getCell(20),
        campanha.metricas?.acos,
        campanha.acosObjetivo,
        "acos"
      );
    }
  );

  planilha.autoFilter = {
    from: "A1",
    to: "T1",
  };

  configurarPagina(planilha);

  return planilha;
}

function criarAbaAnuncios(
  workbook,
  resultadosAnuncios
) {
  const planilha =
    workbook.addWorksheet(
      "Anúncios",
      {
        properties: {
          tabColor: {
            argb: CORES.amarelo,
          },
        },
      }
    );

  const colunas = [
    {
      header: "ID da campanha",
      key: "campanhaId",
      width: 16,
    },
    {
      header: "Campanha",
      key: "campanha",
      width: 40,
    },
    {
      header: "ID do Ad Group",
      key: "adGroupId",
      width: 18,
    },
    {
      header: "Código do anúncio",
      key: "codigo",
      width: 24,
    },
    {
      header: "Produto",
      key: "produto",
      width: 55,
    },
    {
      header: "Status",
      key: "status",
      width: 14,
    },
    {
      header: "Tipo",
      key: "tipo",
      width: 16,
    },
    {
      header: "Impressões",
      key: "impressoes",
      width: 16,
    },
    {
      header: "Cliques",
      key: "cliques",
      width: 14,
    },
    {
      header: "CTR",
      key: "ctr",
      width: 12,
    },
    {
      header: "CPC",
      key: "cpc",
      width: 14,
    },
    {
      header: "Investimento",
      key: "investimento",
      width: 18,
    },
    {
      header: "Vendas atribuídas",
      key: "vendas",
      width: 20,
    },
    {
      header: "Vendas diretas",
      key: "diretas",
      width: 17,
    },
    {
      header: "Vendas indiretas",
      key: "indiretas",
      width: 18,
    },
    {
      header: "Receita atribuída",
      key: "receita",
      width: 20,
    },
    {
      header: "Receita direta",
      key: "receitaDireta",
      width: 18,
    },
    {
      header: "Receita indireta",
      key: "receitaIndireta",
      width: 20,
    },
    {
      header: "ROAS",
      key: "roas",
      width: 12,
    },
    {
      header: "ACOS",
      key: "acos",
      width: 12,
    },
  ];

  planilha.columns = colunas;

  aplicarCabecalho(
    planilha.getRow(1),
    CORES.azul
  );

  let indiceLinha = 0;

  resultadosAnuncios.forEach(
    ({ campanha, anuncios }) => {
      anuncios.forEach((anuncio) => {
        const linha =
          planilha.addRow({
            campanhaId:
              numero(campanha.id),
            campanha:
              campanha.nome,
            adGroupId:
              numero(anuncio.id),
            codigo:
              anuncio.externalId ||
              "",
            produto:
              anuncio.titulo,
            status:
              traduzirStatus(
                anuncio.status
              ),
            tipo:
              anuncio.tipo || "",
            impressoes:
              numero(
                anuncio.metricas
                  ?.impressoes
              ),
            cliques:
              numero(
                anuncio.metricas
                  ?.cliques
              ),
            ctr:
              numero(
                anuncio.metricas
                  ?.ctr
              ),
            cpc:
              numero(
                anuncio.metricas
                  ?.cpc
              ),
            investimento:
              numero(
                anuncio.metricas
                  ?.investimento
              ),
            vendas:
              numero(
                anuncio.metricas
                  ?.unidadesVendidas
              ),
            diretas:
              numero(
                anuncio.metricas
                  ?.unidadesDiretas
              ),
            indiretas:
              numero(
                anuncio.metricas
                  ?.unidadesIndiretas
              ),
            receita:
              numero(
                anuncio.metricas
                  ?.receitaAtribuida
              ),
            receitaDireta:
              numero(
                anuncio.metricas
                  ?.receitaDireta
              ),
            receitaIndireta:
              numero(
                anuncio.metricas
                  ?.receitaIndireta
              ),
            roas:
              numero(
                anuncio.metricas
                  ?.roas
              ),
            acos:
              numero(
                anuncio.metricas
                  ?.acos
              ),
          });

        estilizarLinhaDados(
          linha,
          indiceLinha,
          colunas.length
        );

        estilizarStatus(
          linha.getCell(6),
          linha.getCell(6).value
        );

        linha.getCell(8).numFmt =
          FORMATO_INTEIRO;

        linha.getCell(9).numFmt =
          FORMATO_INTEIRO;

        linha.getCell(10).numFmt =
          FORMATO_PERCENTUAL;

        linha.getCell(11).numFmt =
          FORMATO_MOEDA;

        linha.getCell(12).numFmt =
          FORMATO_MOEDA;

        linha.getCell(13).numFmt =
          FORMATO_INTEIRO;

        linha.getCell(14).numFmt =
          FORMATO_INTEIRO;

        linha.getCell(15).numFmt =
          FORMATO_INTEIRO;

        linha.getCell(16).numFmt =
          FORMATO_MOEDA;

        linha.getCell(17).numFmt =
          FORMATO_MOEDA;

        linha.getCell(18).numFmt =
          FORMATO_MOEDA;

        linha.getCell(19).numFmt =
          FORMATO_ROAS;

        linha.getCell(20).numFmt =
          FORMATO_PERCENTUAL;

        indiceLinha += 1;
      });
    }
  );

  planilha.autoFilter = {
    from: "A1",
    to: "T1",
  };

  configurarPagina(planilha);

  return planilha;
}

function baixarArquivo(
  buffer,
  nomeArquivo
) {
  const blob = new Blob(
    [buffer],
    {
      type:
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    }
  );

  const url =
    URL.createObjectURL(blob);

  const link =
    document.createElement("a");

  link.href = url;
  link.download = nomeArquivo;

  document.body.appendChild(link);
  link.click();
  link.remove();

  URL.revokeObjectURL(url);
}

export async function exportarPublicidadeExcel({
  dados,
  resultadosAnuncios,
}) {
  if (!dados?.campanhas?.length) {
    throw new Error(
      "Não existem campanhas para exportar."
    );
  }

  const workbook =
    new ExcelJS.Workbook();

  workbook.creator =
    "Sistema de Publicidade";

  workbook.company =
    "NexCode Studio";

  workbook.title =
    "Relatório de Publicidade do Mercado Livre";

  workbook.subject =
    "Campanhas e anúncios patrocinados";

  workbook.description =
    "Relatório de campanhas, anúncios e métricas de publicidade.";

  workbook.created =
    new Date();

  workbook.modified =
    new Date();

  workbook.calcProperties.fullCalcOnLoad =
    true;

  criarAbaResumo(
    workbook,
    dados
  );

  criarAbaCampanhas(
    workbook,
    dados
  );

  criarAbaAnuncios(
    workbook,
    resultadosAnuncios
  );

  const buffer =
    await workbook.xlsx.writeBuffer();

  const dataInicial =
    formatarDataArquivo(
      dados.periodo?.dateFrom
    );

  const dataFinal =
    formatarDataArquivo(
      dados.periodo?.dateTo
    );

  const nomeArquivo =
    `relatorio_publicidade_${dataInicial}_${dataFinal}.xlsx`;

  baixarArquivo(
    buffer,
    nomeArquivo
  );
}