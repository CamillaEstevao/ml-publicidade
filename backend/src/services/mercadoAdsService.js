import axios from "axios";

import {
  obterAccessTokenMercadoLivre,
} from "./mercadoLivreTokenService.js";

const advertiserId =
  process.env.ML_ADVERTISER_ID;

const siteId =
  process.env.ML_SITE_ID || "MLB";

if (!advertiserId) {
  throw new Error(
    "ML_ADVERTISER_ID não encontrado no arquivo .env."
  );
}

const METRICAS_CAMPANHA = [
  "clicks",
  "prints",
  "ctr",
  "cost",
  "cpc",
  "acos",
  "cvr",
  "roas",
  "direct_units_quantity",
  "indirect_units_quantity",
  "units_quantity",
  "direct_items_quantity",
  "indirect_items_quantity",
  "advertising_items_quantity",
  "direct_amount",
  "indirect_amount",
  "total_amount",
  "organic_units_quantity",
  "organic_units_amount",
  "organic_items_quantity",
].join(",");

const METRICAS_AD_GROUP = [
  "clicks",
  "prints",
  "cost",
  "cpc",
  "ctr",
  "direct_amount",
  "indirect_amount",
  "total_amount",
  "direct_units_quantity",
  "indirect_units_quantity",
  "units_quantity",
  "direct_items_quantity",
  "indirect_items_quantity",
  "advertising_items_quantity",
  "organic_units_quantity",
  "organic_units_amount",
  "organic_items_quantity",
  "acos",
  "tacos",
  "sov",
  "cvr",
  "roas",
].join(",");

const api = axios.create({
  baseURL:
    "https://api.mercadolibre.com",

  timeout: 120000,

  headers: {
    Accept: "application/json",
    "Api-Version": "2",
  },
});

/*
 * Antes de qualquer requisição, busca o token atual.
 * Se estiver expirando, o serviço de tokens renova
 * automaticamente e devolve o novo access token.
 */
api.interceptors.request.use(
  async (config) => {
    const accessToken =
      await obterAccessTokenMercadoLivre();

    config.headers =
      config.headers || {};

    config.headers.Authorization =
      `Bearer ${accessToken}`;

    config.headers.Accept =
      "application/json";

    config.headers["Api-Version"] =
      "2";

    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/*
 * Caso o Mercado Livre responda 401, força uma
 * renovação do token e repete a requisição uma vez.
 */
api.interceptors.response.use(
  (response) => response,

  async (error) => {
    const requisicaoOriginal =
      error.config;

    const status =
      error.response?.status;

    if (
      status === 401 &&
      requisicaoOriginal &&
      !requisicaoOriginal._mlRetry
    ) {
      requisicaoOriginal._mlRetry =
        true;

      const novoAccessToken =
        await obterAccessTokenMercadoLivre({
          forcarRenovacao: true,
        });

      requisicaoOriginal.headers =
        requisicaoOriginal.headers || {};

      requisicaoOriginal.headers.Authorization =
        `Bearer ${novoAccessToken}`;

      return api(
        requisicaoOriginal
      );
    }

    return Promise.reject(error);
  }
);

function numero(valor) {
  const convertido =
    Number(valor);

  return Number.isFinite(convertido)
    ? convertido
    : 0;
}

function obterResultados(
  data,
  nomesPossiveis = []
) {
  if (Array.isArray(data)) {
    return data;
  }

  if (
    Array.isArray(data?.results)
  ) {
    return data.results;
  }

  for (
    const nome of nomesPossiveis
  ) {
    if (
      Array.isArray(
        data?.[nome]
      )
    ) {
      return data[nome];
    }
  }

  return [];
}

function obterTotal(data) {
  return (
    data?.paging?.total ??
    data?.pagination?.total ??
    data?.total ??
    null
  );
}

function lerMetricas(
  metricas = {}
) {
  return {
    impressoes: numero(
      metricas.prints
    ),

    cliques: numero(
      metricas.clicks
    ),

    investimento: numero(
      metricas.cost
    ),

    cpc: numero(
      metricas.cpc
    ),

    ctr: numero(
      metricas.ctr
    ),

    cvr: numero(
      metricas.cvr
    ),

    roas: numero(
      metricas.roas
    ),

    acos: numero(
      metricas.acos
    ),

    tacos: numero(
      metricas.tacos
    ),

    unidadesVendidas: numero(
      metricas.units_quantity
    ),

    unidadesDiretas: numero(
      metricas.direct_units_quantity
    ),

    unidadesIndiretas: numero(
      metricas.indirect_units_quantity
    ),

    receitaAtribuida: numero(
      metricas.total_amount
    ),

    receitaDireta: numero(
      metricas.direct_amount
    ),

    receitaIndireta: numero(
      metricas.indirect_amount
    ),

    itensPublicidade: numero(
      metricas.advertising_items_quantity
    ),

    itensDiretos: numero(
      metricas.direct_items_quantity
    ),

    itensIndiretos: numero(
      metricas.indirect_items_quantity
    ),

    unidadesOrganicas: numero(
      metricas.organic_units_quantity
    ),

    receitaOrganica: numero(
      metricas.organic_units_amount
    ),

    itensOrganicos: numero(
      metricas.organic_items_quantity
    ),
  };
}

function somarResumoCampanhas(
  campanhas
) {
  const resumo = {
    campanhas:
      campanhas.length,

    anunciosPatrocinados:
      0,

    impressoes:
      0,

    cliques:
      0,

    investimento:
      0,

    unidadesVendidas:
      0,

    receitaAtribuida:
      0,

    cpc:
      0,

    ctr:
      0,

    cvr:
      0,

    roas:
      0,

    acos:
      0,
  };

  for (
    const campanha of campanhas
  ) {
    resumo.anunciosPatrocinados +=
      numero(
        campanha.quantidadeAnuncios
      );

    resumo.impressoes +=
      numero(
        campanha.metricas
          ?.impressoes
      );

    resumo.cliques +=
      numero(
        campanha.metricas
          ?.cliques
      );

    resumo.investimento +=
      numero(
        campanha.metricas
          ?.investimento
      );

    resumo.unidadesVendidas +=
      numero(
        campanha.metricas
          ?.unidadesVendidas
      );

    resumo.receitaAtribuida +=
      numero(
        campanha.metricas
          ?.receitaAtribuida
      );
  }

  if (
    resumo.cliques > 0
  ) {
    resumo.cpc =
      resumo.investimento /
      resumo.cliques;

    resumo.cvr =
      (
        resumo.unidadesVendidas /
        resumo.cliques
      ) * 100;
  }

  if (
    resumo.impressoes > 0
  ) {
    resumo.ctr =
      (
        resumo.cliques /
        resumo.impressoes
      ) * 100;
  }

  if (
    resumo.investimento > 0
  ) {
    resumo.roas =
      resumo.receitaAtribuida /
      resumo.investimento;
  }

  if (
    resumo.receitaAtribuida > 0
  ) {
    resumo.acos =
      (
        resumo.investimento /
        resumo.receitaAtribuida
      ) * 100;
  }

  return resumo;
}

async function buscarTodosAdGroupsDaCampanha(
  campaignId,
  periodo,
  comMetricas
) {
  const adGroups = [];

  const limit = 800;

  let offset = 0;

  let totalInformado =
    null;

  while (true) {
    const endpoint =
      `/advertising/${siteId}` +
      `/advertisers/${advertiserId}` +
      `/product_ads/ad_groups/search`;

    const params = {
      limit,
      offset,

      "filters[campaigns]":
        campaignId,

      "filters[statuses]":
        "active,paused",

      "filters[channel]":
        "marketplace",
    };

    /*
     * Só ordenamos por cliques quando também
     * solicitamos a métrica clicks.
     */
    if (comMetricas) {
      params.date_from =
        periodo.dateFrom;

      params.date_to =
        periodo.dateTo;

      params.metrics =
        METRICAS_AD_GROUP;

      params.metrics_summary =
        true;

      params.sort =
        "desc";

      params.sort_by =
        "clicks";
    }

    const response =
      await api.get(
        endpoint,
        {
          params,
        }
      );

    const resultados =
      obterResultados(
        response.data,
        ["ad_groups"]
      );

    if (
      totalInformado === null
    ) {
      totalInformado =
        obterTotal(
          response.data
        );
    }

    adGroups.push(
      ...resultados
    );

    if (
      resultados.length === 0
    ) {
      break;
    }

    if (
      totalInformado !== null &&
      adGroups.length >=
        totalInformado
    ) {
      break;
    }

    if (
      resultados.length <
      limit
    ) {
      break;
    }

    offset += limit;
  }

  return adGroups;
}

async function buscarCampanhasBrutas(
  periodo
) {
  const campanhas = [];

  const limit = 50;

  let offset = 0;

  let totalInformado =
    null;

  let metricsSummary =
    null;

  while (true) {
    const endpoint =
      `/advertising/${siteId}` +
      `/advertisers/${advertiserId}` +
      `/product_ads/campaigns/search`;

    const response =
      await api.get(
        endpoint,
        {
          params: {
            limit,
            offset,

            date_from:
              periodo.dateFrom,

            date_to:
              periodo.dateTo,

            metrics:
              METRICAS_CAMPANHA,

            metrics_summary:
              true,

            aggregation:
              "sum",

            aggregation_type:
              "campaign",

            "filters[status]":
              "active,paused",

            "filters[channel]":
              "marketplace",
          },
        }
      );

    const resultados =
      obterResultados(
        response.data,
        ["campaigns"]
      );

    if (
      totalInformado === null
    ) {
      totalInformado =
        obterTotal(
          response.data
        );
    }

    if (
      metricsSummary === null &&
      response.data
        ?.metrics_summary
    ) {
      metricsSummary =
        lerMetricas(
          response.data
            .metrics_summary
        );
    }

    campanhas.push(
      ...resultados
    );

    if (
      resultados.length === 0
    ) {
      break;
    }

    if (
      totalInformado !== null &&
      campanhas.length >=
        totalInformado
    ) {
      break;
    }

    if (
      resultados.length <
      limit
    ) {
      break;
    }

    offset += limit;
  }

  return {
    campanhas,
    metricsSummary,
  };
}

export async function buscarCampanhasComMetricas(
  periodo
) {
  const {
    campanhas:
      campanhasBrutas,

    metricsSummary,
  } =
    await buscarCampanhasBrutas(
      periodo
    );

  const campanhas =
    await Promise.all(
      campanhasBrutas.map(
        async (
          campanha
        ) => {
          const adGroupsAtuais =
            await buscarTodosAdGroupsDaCampanha(
              campanha.id,
              periodo,
              false
            );

          return {
            id: numero(
              campanha.id
            ),

            nome:
              campanha.name ||
              "Campanha sem nome",

            status:
              campanha.status ||
              "unknown",

            orcamentoDiario:
              numero(
                campanha.budget
              ),

            orcamentoAutomatico:
              Boolean(
                campanha
                  .automatic_budget
              ),

            estrategia:
              campanha.strategy ||
              null,

            roasObjetivo:
              numero(
                campanha
                  .roas_target
              ),

            acosObjetivo:
              numero(
                campanha
                  .acos_target
              ),

            canal:
              campanha.channel ||
              null,

            criadaEm:
              campanha
                .date_created ||
              null,

            atualizadaEm:
              campanha
                .last_updated ||
              null,

            quantidadeAnuncios:
              adGroupsAtuais.length,

            metricas:
              lerMetricas(
                campanha.metrics ||
                  {}
              ),
          };
        }
      )
    );

  campanhas.sort(
    (
      campanhaA,
      campanhaB
    ) =>
      numero(
        campanhaB.metricas
          ?.investimento
      ) -
      numero(
        campanhaA.metricas
          ?.investimento
      )
  );

  const resumoCalculado =
    somarResumoCampanhas(
      campanhas
    );

  const resumo =
    metricsSummary
      ? {
          ...resumoCalculado,

          impressoes:
            metricsSummary
              .impressoes,

          cliques:
            metricsSummary
              .cliques,

          investimento:
            metricsSummary
              .investimento,

          unidadesVendidas:
            metricsSummary
              .unidadesVendidas,

          receitaAtribuida:
            metricsSummary
              .receitaAtribuida,

          cpc:
            metricsSummary.cpc,

          ctr:
            metricsSummary.ctr,

          cvr:
            metricsSummary.cvr,

          roas:
            metricsSummary.roas,

          acos:
            metricsSummary.acos,
        }
      : resumoCalculado;

  return {
    totalCampanhas:
      campanhas.length,

    totalAnunciosAtuais:
      campanhas.reduce(
        (
          totalAtual,
          campanha
        ) =>
          totalAtual +
          numero(
            campanha
              .quantidadeAnuncios
          ),
        0
      ),

    resumo,

    campanhas,
  };
}

export async function buscarAnunciosDaCampanha(
  campaignId,
  periodo
) {
  const adGroups =
    await buscarTodosAdGroupsDaCampanha(
      campaignId,
      periodo,
      true
    );

  return adGroups.map(
    (adGroup) => ({
      id: numero(
        adGroup.id
      ),

      campaignId: numero(
        adGroup.campaign_id
      ),

      titulo:
        adGroup.title ||
        adGroup.name ||
        adGroup
          .ad_group_external_id ||
        "Anúncio sem título",

      status:
        String(
          adGroup.status ||
          "unknown"
        ).toLowerCase(),

      tipo:
        adGroup
          .ad_group_type ||
        null,

      externalId:
        adGroup
          .ad_group_external_id ||
        null,

      thumbnail:
        adGroup.thumbnail ||
        adGroup
          .picture_url ||
        null,

      domainId:
        adGroup.domain_id ||
        null,

      officialStoreId:
        adGroup
          .official_store_id ||
        null,

      marcaId:
        adGroup
          .brand_value_id ||
        null,

      criadoEm:
        adGroup
          .date_created ||
        null,

      metricas:
        lerMetricas(
          adGroup.metrics ||
          {}
        ),
    })
  );
}