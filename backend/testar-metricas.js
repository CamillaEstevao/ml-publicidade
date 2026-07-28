import "dotenv/config";
import axios from "axios";

const accessToken = process.env.ML_ACCESS_TOKEN;
const advertiserId = process.env.ML_ADVERTISER_ID;
const siteId = process.env.ML_SITE_ID || "MLB";

if (!accessToken) {
  console.error("❌ ML_ACCESS_TOKEN não encontrado no arquivo .env");
  process.exit(1);
}

if (!advertiserId) {
  console.error("❌ ML_ADVERTISER_ID não encontrado no arquivo .env");
  process.exit(1);
}

const api = axios.create({
  baseURL: "https://api.mercadolibre.com",
  timeout: 60000,
  headers: {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    "Api-Version": "2",
  },
});

const PERIODOS_PERMITIDOS = [7, 15, 30];

const METRICAS = [
  "prints",
  "clicks",
  "cost",
  "cpc",
  "ctr",
  "cvr",
  "roas",
  "acos",
  "total_amount",
  "direct_amount",
  "indirect_amount",
  "units_quantity",
  "direct_units_quantity",
  "indirect_units_quantity",
].join(",");

function mostrarErro(nome, error) {
  console.error(`\n❌ Falha em: ${nome}`);

  if (error.response) {
    console.error("Status:", error.response.status);
    console.error("Resposta:");

    console.dir(error.response.data, {
      depth: null,
      colors: true,
    });

    return;
  }

  if (error.request) {
    console.error("A API não respondeu.");
    console.error(error.message);
    return;
  }

  console.error(error.message);
}

function formatarDataAPI(data) {
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, "0");
  const dia = String(data.getDate()).padStart(2, "0");

  return `${ano}-${mes}-${dia}`;
}

function obterPeriodo(dias) {
  const quantidade = Number(dias);

  if (!PERIODOS_PERMITIDOS.includes(quantidade)) {
    throw new Error("Período inválido. Utilize 7, 15 ou 30 dias.");
  }

  const dateTo = new Date();
  const dateFrom = new Date();

  dateFrom.setDate(dateTo.getDate() - (quantidade - 1));

  return {
    dias: quantidade,
    dateFrom: formatarDataAPI(dateFrom),
    dateTo: formatarDataAPI(dateTo),
  };
}

function obterResultados(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.ads)) {
    return data.ads;
  }

  return [];
}

function obterTotal(data) {
  return data?.paging?.total ?? data?.pagination?.total ?? data?.total ?? null;
}

function numero(valor) {
  const convertido = Number(valor);

  return Number.isFinite(convertido) ? convertido : 0;
}

function moeda(valor) {
  return numero(valor).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function inteiro(valor) {
  return Math.round(numero(valor)).toLocaleString("pt-BR");
}

function decimal(valor, casas = 2) {
  return numero(valor).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function porcentagem(valor) {
  return `${decimal(valor, 2)}%`;
}

function obterMetricas(anuncio) {
  return anuncio?.metrics ?? {};
}

function obterMetrica(metricas, nomes) {
  for (const nome of nomes) {
    const valor = metricas?.[nome];

    if (valor !== undefined && valor !== null) {
      return numero(valor);
    }
  }

  return 0;
}

function lerMetricas(anuncio) {
  const metricas = obterMetricas(anuncio);

  const impressoes = obterMetrica(metricas, ["prints", "impressions"]);

  const cliques = obterMetrica(metricas, ["clicks"]);

  const investimento = obterMetrica(metricas, ["cost", "investment"]);

  const vendasAtribuidas = obterMetrica(metricas, [
    "total_amount",
    "amount",
    "revenue",
  ]);

  const vendasDiretas = obterMetrica(metricas, ["direct_amount"]);

  const vendasIndiretas = obterMetrica(metricas, ["indirect_amount"]);

  const unidades = obterMetrica(metricas, [
    "units_quantity",
    "total_units_quantity",
  ]);

  let cpc = obterMetrica(metricas, ["cpc"]);

  let ctr = obterMetrica(metricas, ["ctr"]);

  let roas = obterMetrica(metricas, ["roas"]);

  let acos = obterMetrica(metricas, ["acos"]);

  const cvr = obterMetrica(metricas, ["cvr"]);

  // Cálculos de segurança, somente caso a API não devolva a métrica pronta.
  if (cpc === 0 && cliques > 0) {
    cpc = investimento / cliques;
  }

  if (ctr === 0 && impressoes > 0) {
    ctr = (cliques / impressoes) * 100;
  }

  if (roas === 0 && investimento > 0) {
    roas = vendasAtribuidas / investimento;
  }

  if (acos === 0 && vendasAtribuidas > 0) {
    acos = (investimento / vendasAtribuidas) * 100;
  }

  return {
    impressoes,
    cliques,
    investimento,
    vendasAtribuidas,
    vendasDiretas,
    vendasIndiretas,
    unidades,
    cpc,
    ctr,
    cvr,
    roas,
    acos,
  };
}

async function buscarAnunciosComMetricas(periodo) {
  const anuncios = [];

  const limit = 50;
  let offset = 0;
  let pagina = 1;
  let totalInformado = null;

  while (true) {
    const endpoint =
      `/advertising/${siteId}` +
      `/advertisers/${advertiserId}` +
      `/product_ads/ads/search`;

    console.log(`🔎 Buscando página ${pagina} — offset ${offset}...`);

    const response = await api.get(endpoint, {
      params: {
        date_from: periodo.dateFrom,
        date_to: periodo.dateTo,
        metrics: METRICAS,
        limit,
        offset,
      },
    });

    const resultados = obterResultados(response.data);

    if (totalInformado === null) {
      totalInformado = obterTotal(response.data);
    }

    anuncios.push(...resultados);

    console.log(`✅ ${resultados.length} anúncio(s) recebido(s) nesta página.`);

    if (resultados.length === 0) {
      break;
    }

    if (totalInformado !== null && anuncios.length >= totalInformado) {
      break;
    }

    if (resultados.length < limit) {
      break;
    }

    offset += limit;
    pagina += 1;
  }

  return {
    anuncios,
    totalInformado,
  };
}

function calcularResumo(anuncios) {
  const resumo = {
    anuncios: anuncios.length,
    impressoes: 0,
    cliques: 0,
    investimento: 0,
    vendasAtribuidas: 0,
    vendasDiretas: 0,
    vendasIndiretas: 0,
    unidades: 0,
    cpc: 0,
    ctr: 0,
    roas: 0,
    acos: 0,
  };

  for (const anuncio of anuncios) {
    const metricas = lerMetricas(anuncio);

    resumo.impressoes += metricas.impressoes;
    resumo.cliques += metricas.cliques;
    resumo.investimento += metricas.investimento;
    resumo.vendasAtribuidas += metricas.vendasAtribuidas;
    resumo.vendasDiretas += metricas.vendasDiretas;
    resumo.vendasIndiretas += metricas.vendasIndiretas;
    resumo.unidades += metricas.unidades;
  }

  if (resumo.cliques > 0) {
    resumo.cpc = resumo.investimento / resumo.cliques;
  }

  if (resumo.impressoes > 0) {
    resumo.ctr = (resumo.cliques / resumo.impressoes) * 100;
  }

  if (resumo.investimento > 0) {
    resumo.roas = resumo.vendasAtribuidas / resumo.investimento;
  }

  if (resumo.vendasAtribuidas > 0) {
    resumo.acos = (resumo.investimento / resumo.vendasAtribuidas) * 100;
  }

  return resumo;
}

function mostrarResumo(periodo, resumo) {
  console.log("\n========================================");
  console.log(`RESUMO — ÚLTIMOS ${periodo.dias} DIAS`);
  console.log("========================================");
  console.log(`Período: ${periodo.dateFrom} até ${periodo.dateTo}`);
  console.log("Anúncios analisados no período:", resumo.anuncios);
  console.log("Impressões:", inteiro(resumo.impressoes));
  console.log("Cliques:", inteiro(resumo.cliques));
  console.log("Investimento:", moeda(resumo.investimento));
  console.log("Vendas atribuídas:", moeda(resumo.vendasAtribuidas));
  console.log("Vendas diretas:", moeda(resumo.vendasDiretas));
  console.log("Vendas indiretas:", moeda(resumo.vendasIndiretas));
  console.log("Unidades vendidas:", inteiro(resumo.unidades));
  console.log("CPC médio:", moeda(resumo.cpc));
  console.log("CTR:", porcentagem(resumo.ctr));
  console.log("ROAS:", `${decimal(resumo.roas)}x`);
  console.log("ACOS:", porcentagem(resumo.acos));
  console.log("========================================");
}

function mostrarPrimeiroAnuncio(anuncio) {
  const metricas = lerMetricas(anuncio);

  console.log("\n🔍 PRIMEIRO ANÚNCIO RETORNADO");
  console.log("----------------------------------------");
  console.log("Item:", anuncio.item_id);
  console.log("Campanha:", anuncio.campaign_id);
  console.log("Título:", anuncio.title);
  console.log("Status:", anuncio.status);
  console.log("Impressões:", inteiro(metricas.impressoes));
  console.log("Cliques:", inteiro(metricas.cliques));
  console.log("Investimento:", moeda(metricas.investimento));
  console.log("Vendas atribuídas:", moeda(metricas.vendasAtribuidas));
  console.log("CPC:", moeda(metricas.cpc));
  console.log("CTR:", porcentagem(metricas.ctr));
  console.log("ROAS:", `${decimal(metricas.roas)}x`);
  console.log("ACOS:", porcentagem(metricas.acos));

  console.log("\n📦 Campo metrics completo:");

  console.dir(anuncio.metrics, {
    depth: null,
    colors: true,
  });
}

async function testarPeriodo(dias) {
  const periodo = obterPeriodo(dias);

  console.log("\n\n########################################");
  console.log(`TESTANDO ÚLTIMOS ${dias} DIAS`);
  console.log("########################################\n");

  const resultado = await buscarAnunciosComMetricas(periodo);

  const resumo = calcularResumo(resultado.anuncios);

  mostrarResumo(periodo, resumo);

  if (resultado.anuncios.length > 0) {
    mostrarPrimeiroAnuncio(resultado.anuncios[0]);
  }

  return {
    periodo,
    resumo,
    primeiroAnuncio: resultado.anuncios[0] ?? null,
  };
}

async function executar() {
  try {
    console.log("\n========================================");
    console.log("MERCADO LIVRE — MÉTRICAS PRODUCT ADS");
    console.log("========================================");
    console.log("Site:", siteId);
    console.log("Advertiser ID:", advertiserId);

    // Primeiro faremos somente 7 dias.
    // Depois de validar os campos retornados,
    // habilitaremos também 15 e 30 dias.
    await testarPeriodo(7);
    await testarPeriodo(15);
    await testarPeriodo(30);

    console.log("\n✅ Teste de métricas finalizado.");
  } catch (error) {
    mostrarErro("consulta de métricas", error);
    process.exitCode = 1;
  }
}

executar();
