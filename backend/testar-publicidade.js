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
  timeout: 30000,
  headers: {
    Authorization: `Bearer ${accessToken}`,
    Accept: "application/json",
    "Api-Version": "2",
  },
});

function mostrarErro(nomeDoTeste, error) {
  console.error(`\n❌ Falha em: ${nomeDoTeste}`);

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

function obterResultados(data) {
  if (Array.isArray(data)) {
    return data;
  }

  if (Array.isArray(data?.results)) {
    return data.results;
  }

  if (Array.isArray(data?.campaigns)) {
    return data.campaigns;
  }

  if (Array.isArray(data?.ads)) {
    return data.ads;
  }

  return [];
}

function obterTotal(data) {
  return data?.paging?.total ?? data?.pagination?.total ?? data?.total ?? null;
}

function formatarStatus(status) {
  const statusNormalizado = String(status || "").toLowerCase();

  const traducoes = {
    active: "Ativo",
    activated: "Ativo",
    paused: "Pausado",
    inactive: "Inativo",
    deleted: "Excluído",
    archived: "Arquivado",
  };

  return traducoes[statusNormalizado] || status || "Não informado";
}

function obterIdCampanha(campanha) {
  return campanha.id ?? campanha.campaign_id ?? campanha.campaignId ?? null;
}

function obterNomeCampanha(campanha) {
  return (
    campanha.name ??
    campanha.campaign_name ??
    campanha.title ??
    "Campanha sem nome"
  );
}

function obterIdAnuncio(anuncio) {
  return (
    anuncio.id ??
    anuncio.ad_id ??
    anuncio.item_id ??
    anuncio.itemId ??
    anuncio.user_product_id ??
    null
  );
}

function obterItemId(anuncio) {
  return (
    anuncio.item_id ??
    anuncio.itemId ??
    anuncio.entity_id ??
    anuncio.id ??
    "Não informado"
  );
}

function obterTituloAnuncio(anuncio) {
  return (
    anuncio.title ??
    anuncio.name ??
    anuncio.item_title ??
    anuncio.product_title ??
    "Título não informado"
  );
}

function obterStatusAnuncio(anuncio) {
  return anuncio.status ?? anuncio.state ?? "Não informado";
}

async function buscarTodasCampanhas() {
  const campanhas = [];

  const limit = 50;
  let offset = 0;
  let totalInformado = null;
  let pagina = 1;

  while (true) {
    console.log(
      `🔎 Buscando página ${pagina} de campanhas — offset ${offset}...`,
    );

    const endpoint =
      `/advertising/${siteId}` +
      `/advertisers/${advertiserId}` +
      `/product_ads/campaigns/search`;

    const response = await api.get(endpoint, {
      params: {
        limit,
        offset,
      },
    });

    const resultados = obterResultados(response.data);

    if (totalInformado === null) {
      totalInformado = obterTotal(response.data);
    }

    campanhas.push(...resultados);

    console.log(
      `✅ ${resultados.length} campanha(s) recebida(s) nesta página.`,
    );

    if (resultados.length === 0) {
      break;
    }

    if (totalInformado !== null && campanhas.length >= totalInformado) {
      break;
    }

    if (resultados.length < limit) {
      break;
    }

    offset += limit;
    pagina += 1;
  }

  return campanhas;
}

async function buscarAnunciosDaCampanha(campaignId) {
  const anuncios = [];

  const limit = 50;
  let offset = 0;
  let totalInformado = null;
  let pagina = 1;

  while (true) {
    const endpoint =
      `/advertising/${siteId}` +
      `/advertisers/${advertiserId}` +
      `/product_ads/ads/search`;

    const response = await api.get(endpoint, {
      params: {
        "filters[campaign_id]": campaignId,
        "filters[status]": "active,paused",
        limit,
        offset,
      },
    });

    const resultados = obterResultados(response.data);

    if (totalInformado === null) {
      totalInformado = obterTotal(response.data);
    }

    anuncios.push(...resultados);

    console.log(
      `   Página ${pagina}: ${resultados.length} anúncio(s) recebido(s).`,
    );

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

function mostrarAnuncio(anuncio, indice) {
  console.log(`\n      Anúncio ${indice + 1}`);
  console.log("      ID:", obterIdAnuncio(anuncio));
  console.log("      Item MLB:", obterItemId(anuncio));
  console.log("      Título:", obterTituloAnuncio(anuncio));
  console.log("      Status:", formatarStatus(obterStatusAnuncio(anuncio)));
}

async function executar() {
  try {
    console.log("\n========================================");
    console.log("MERCADO LIVRE — PRODUCT ADS");
    console.log("CAMPANHAS E ANÚNCIOS");
    console.log("========================================\n");

    console.log("Site:", siteId);
    console.log("Advertiser ID:", advertiserId);
    console.log("");

    const campanhas = await buscarTodasCampanhas();

    if (campanhas.length === 0) {
      console.log("\n⚠️ Nenhuma campanha foi encontrada.");
      return;
    }

    console.log("\n========================================");
    console.log(`✅ ${campanhas.length} campanha(s) encontrada(s).`);
    console.log("========================================");

    let totalGeralAnuncios = 0;
    let primeiraRespostaDeAnuncio = null;

    for (let indice = 0; indice < campanhas.length; indice += 1) {
      const campanha = campanhas[indice];

      const campaignId = obterIdCampanha(campanha);
      const nomeCampanha = obterNomeCampanha(campanha);

      console.log("\n----------------------------------------");
      console.log(`Campanha ${indice + 1}`);
      console.log("----------------------------------------");
      console.log("ID:", campaignId);
      console.log("Nome:", nomeCampanha);
      console.log("Status:", formatarStatus(campanha.status));
      console.log(
        "Orçamento:",
        Number(campanha.budget || 0).toLocaleString("pt-BR", {
          style: "currency",
          currency: "BRL",
        }),
      );
      console.log("ROAS objetivo:", `${campanha.roas_target ?? 0}x`);

      if (!campaignId) {
        console.log("⚠️ Campanha sem ID. Busca de anúncios ignorada.");
        continue;
      }

      console.log("\n🔎 Buscando anúncios desta campanha...");

      try {
        const resultadoAnuncios = await buscarAnunciosDaCampanha(campaignId);

        const anuncios = resultadoAnuncios.anuncios;

        totalGeralAnuncios += anuncios.length;

        console.log(
          `\n✅ Quantidade de anúncios na campanha: ${anuncios.length}`,
        );

        if (
          resultadoAnuncios.totalInformado !== null &&
          resultadoAnuncios.totalInformado !== anuncios.length
        ) {
          console.log(
            "Total informado pela API:",
            resultadoAnuncios.totalInformado,
          );
        }

        if (primeiraRespostaDeAnuncio === null && anuncios.length > 0) {
          primeiraRespostaDeAnuncio = anuncios[0];
        }

        if (anuncios.length === 0) {
          console.log("   Nenhum anúncio encontrado.");
          continue;
        }

        anuncios.forEach((anuncio, indiceAnuncio) => {
          mostrarAnuncio(anuncio, indiceAnuncio);
        });
      } catch (error) {
        mostrarErro(`anúncios da campanha ${campaignId}`, error);
      }
    }

    console.log("\n========================================");
    console.log("RESUMO GERAL");
    console.log("========================================");
    console.log("Total de campanhas:", campanhas.length);
    console.log("Total de anúncios encontrados:", totalGeralAnuncios);
    console.log("========================================\n");

    if (primeiraRespostaDeAnuncio) {
      console.log("🔍 Resposta completa do primeiro anúncio:");

      console.dir(primeiraRespostaDeAnuncio, {
        depth: null,
        colors: true,
      });
    } else {
      console.log(
        "⚠️ Nenhum anúncio foi retornado para mostrar a resposta completa.",
      );
    }
  } catch (error) {
    mostrarErro("execução principal", error);
    process.exitCode = 1;
  }
}

executar();
