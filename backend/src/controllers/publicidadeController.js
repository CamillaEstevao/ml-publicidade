import { obterPeriodo } from "../utils/periodos.js";

import {
  buscarAnunciosDaCampanha,
  buscarCampanhasComMetricas,
} from "../services/mercadoAdsService.js";

function tratarErro(error) {
  if (
    error.message?.includes("Período inválido")
  ) {
    error.status = 400;
  }

  return error;
}

export async function buscarCampanhas(
  request,
  response,
  next
) {
  try {
    const periodo = obterPeriodo(
      request.query.periodo || 30
    );

    const resultado =
      await buscarCampanhasComMetricas(
        periodo
      );

    response.json({
      periodo,
      ...resultado,
    });
  } catch (error) {
    next(tratarErro(error));
  }
}

export async function buscarResumo(
  request,
  response,
  next
) {
  try {
    const periodo = obterPeriodo(
      request.query.periodo || 30
    );

    const resultado =
      await buscarCampanhasComMetricas(
        periodo
      );

    response.json({
      periodo,
      resumo: resultado.resumo,
    });
  } catch (error) {
    next(tratarErro(error));
  }
}

export async function buscarAnunciosPorCampanha(
  request,
  response,
  next
) {
  try {
    const periodo = obterPeriodo(
      request.query.periodo || 30
    );

    const campaignId = Number(
      request.params.campaignId
    );

    if (
      !Number.isFinite(campaignId) ||
      campaignId <= 0
    ) {
      return response.status(400).json({
        erro: "ID da campanha inválido.",
      });
    }

    const anuncios =
      await buscarAnunciosDaCampanha(
        campaignId,
        periodo
      );

    response.json({
      periodo,
      campaignId,
      total: anuncios.length,
      anuncios,
    });
  } catch (error) {
    next(tratarErro(error));
  }
}