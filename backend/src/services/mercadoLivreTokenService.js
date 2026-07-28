import axios from "axios";

import supabase from "../config/supabase.js";

const clientId = process.env.ML_CLIENT_ID;
const clientSecret = process.env.ML_CLIENT_SECRET;

const accessTokenInicial = process.env.ML_ACCESS_TOKEN;

const refreshTokenInicial = process.env.ML_REFRESH_TOKEN;

const advertiserId = process.env.ML_ADVERTISER_ID;

const siteId = process.env.ML_SITE_ID || "MLB";

const conta = process.env.ML_TOKEN_ACCOUNT || "acolarida-utilidades";

const TEMPO_SEGURANCA_MS = 5 * 60 * 1000;

let renovacaoEmAndamento = null;

function validarConfiguracao() {
  const ausentes = [];

  if (!clientId) {
    ausentes.push("ML_CLIENT_ID");
  }

  if (!clientSecret) {
    ausentes.push("ML_CLIENT_SECRET");
  }

  if (!advertiserId) {
    ausentes.push("ML_ADVERTISER_ID");
  }

  if (ausentes.length > 0) {
    throw new Error(`Variáveis ausentes no .env: ${ausentes.join(", ")}`);
  }
}

function criarDataExpiracao(segundos, margemSegundos = 60) {
  const duracao =
    Math.max(Number(segundos || 21600) - margemSegundos, 60) * 1000;

  return new Date(Date.now() + duracao).toISOString();
}

function tokenAindaValido(expiresAt) {
  if (!expiresAt) {
    return false;
  }

  const expiracao = new Date(expiresAt).getTime();

  if (!Number.isFinite(expiracao)) {
    return false;
  }

  return expiracao - Date.now() > TEMPO_SEGURANCA_MS;
}

async function buscarRegistroToken() {
  const { data, error } = await supabase
    .from("ml_tokens")
    .select("*")
    .eq("conta", conta)
    .maybeSingle();

  if (error) {
    throw new Error(`Erro ao buscar tokens no Supabase: ${error.message}`);
  }

  return data;
}

async function cadastrarTokensIniciais() {
  if (!accessTokenInicial || !refreshTokenInicial) {
    throw new Error(
      "Nenhum token foi encontrado no Supabase e " +
        "ML_ACCESS_TOKEN ou ML_REFRESH_TOKEN não está configurado no .env.",
    );
  }

  /*
   * O vencimento inicial é colocado como agora para obrigar
   * uma renovação segura e registrar um novo par de tokens.
   */
  const registroInicial = {
    conta,
    access_token: accessTokenInicial,
    refresh_token: refreshTokenInicial,
    expires_at: criarDataExpiracao(21600),
    advertiser_id: Number(advertiserId),
    site_id: siteId,
  };

  const { data, error } = await supabase
    .from("ml_tokens")
    .upsert(registroInicial, {
      onConflict: "conta",
    })
    .select("*")
    .single();

  if (error) {
    throw new Error(`Erro ao cadastrar tokens iniciais: ${error.message}`);
  }

  console.log(
    `[Mercado Livre] Tokens iniciais cadastrados para a conta "${conta}".`,
  );

  return data;
}

async function salvarTokensRenovados(respostaToken) {
  const novoAccessToken = respostaToken.access_token;

  const novoRefreshToken = respostaToken.refresh_token;

  if (!novoAccessToken || !novoRefreshToken) {
    throw new Error(
      "O Mercado Livre não devolveu access_token ou refresh_token.",
    );
  }

  const expiresAt = criarDataExpiracao(respostaToken.expires_in);

  const atualizacao = {
    access_token: novoAccessToken,

    refresh_token: novoRefreshToken,

    expires_at: expiresAt,

    user_id: respostaToken.user_id ? Number(respostaToken.user_id) : null,

    advertiser_id: Number(advertiserId),

    site_id: siteId,
  };

  const { data, error } = await supabase
    .from("ml_tokens")
    .update(atualizacao)
    .eq("conta", conta)
    .select("*")
    .single();

  if (error) {
    throw new Error(`Erro ao salvar os tokens renovados: ${error.message}`);
  }

  console.log(`[Mercado Livre] Token renovado para a conta "${conta}".`);

  return data;
}

async function executarRenovacao(refreshToken) {
  validarConfiguracao();

  if (!refreshToken) {
    throw new Error("Refresh token não encontrado.");
  }

  const corpo = new URLSearchParams();

  corpo.append("grant_type", "refresh_token");

  corpo.append("client_id", clientId);

  corpo.append("client_secret", clientSecret);

  corpo.append("refresh_token", refreshToken);

  try {
    const response = await axios.post(
      "https://api.mercadolibre.com/oauth/token",
      corpo.toString(),
      {
        timeout: 30000,

        headers: {
          Accept: "application/json",

          "Content-Type": "application/x-www-form-urlencoded",
        },
      },
    );

    return salvarTokensRenovados(response.data);
  } catch (error) {
    const mensagemMercadoLivre =
      error.response?.data?.message ||
      error.response?.data?.error_description ||
      error.response?.data?.error;

    const status = error.response?.status;

    console.error(
      "[Mercado Livre] Falha ao renovar token:",
      error.response?.data || error.message,
    );

    throw new Error(
      mensagemMercadoLivre
        ? `Erro ao renovar token (${status || "sem status"}): ${mensagemMercadoLivre}`
        : `Erro ao renovar token: ${error.message}`,
    );
  }
}

export async function renovarTokenMercadoLivre(refreshToken) {
  /*
   * Evita duas renovações simultâneas dentro da mesma
   * instância do servidor usando o mesmo refresh token.
   */
  if (renovacaoEmAndamento) {
    return renovacaoEmAndamento;
  }

  renovacaoEmAndamento = executarRenovacao(refreshToken);

  try {
    return await renovacaoEmAndamento;
  } finally {
    renovacaoEmAndamento = null;
  }
}

export async function obterRegistroTokenMercadoLivre() {
  validarConfiguracao();

  let registro = await buscarRegistroToken();

  if (!registro) {
    registro = await cadastrarTokensIniciais();
  }

  return registro;
}

export async function obterAccessTokenMercadoLivre({
  forcarRenovacao = false,
} = {}) {
  let registro = await obterRegistroTokenMercadoLivre();

  if (!forcarRenovacao && tokenAindaValido(registro.expires_at)) {
    return registro.access_token;
  }

  registro = await renovarTokenMercadoLivre(registro.refresh_token);

  return registro.access_token;
}

export async function obterInformacoesToken() {
  const registro = await obterRegistroTokenMercadoLivre();

  return {
    conta: registro.conta,

    userId: registro.user_id,

    advertiserId: registro.advertiser_id,

    siteId: registro.site_id,

    expiresAt: registro.expires_at,

    valido: tokenAindaValido(registro.expires_at),

    /*
     * Nunca devolvemos os tokens para o navegador.
     */
    possuiAccessToken: Boolean(registro.access_token),

    possuiRefreshToken: Boolean(registro.refresh_token),
  };
}
