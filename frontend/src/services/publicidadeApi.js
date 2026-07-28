import axios from "axios";

const api = axios.create({
  baseURL:
    import.meta.env.VITE_API_URL ||
    "http://localhost:3001/api",

  timeout: 120000,
});

export async function buscarCampanhasPublicidade(
  periodo
) {
  const response = await api.get(
    "/publicidade/campanhas",
    {
      params: {
        periodo,
      },
    }
  );

  return response.data;
}

export async function buscarResumoPublicidade(
  periodo
) {
  const response = await api.get(
    "/publicidade/resumo",
    {
      params: {
        periodo,
      },
    }
  );

  return response.data;
}

export async function buscarAnunciosDaCampanhaPublicidade(
  campaignId,
  periodo
) {
  const response = await api.get(
    `/publicidade/campanhas/${campaignId}/anuncios`,
    {
      params: {
        periodo,
      },
    }
  );

  return response.data;
}

export default api;