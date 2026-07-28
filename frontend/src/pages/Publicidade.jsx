import { Fragment, useEffect, useMemo, useState } from "react";
import {
  BarChart3,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Eye,
  FileSpreadsheet,
  LoaderCircle,
  MousePointerClick,
  PackageSearch,
  RefreshCw,
  ShoppingCart,
  Target,
  TrendingUp,
} from "lucide-react";

import {
  buscarAnunciosDaCampanhaPublicidade,
  buscarCampanhasPublicidade,
} from "../services/publicidadeApi";

import { exportarPublicidadeExcel } from "../utils/exportarPublicidadeExcel";

const PERIODOS = [7, 15, 30];

function formatarMoeda(valor) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    style: "currency",
    currency: "BRL",
  });
}

function formatarInteiro(valor) {
  return Math.round(Number(valor || 0)).toLocaleString("pt-BR");
}

function formatarDecimal(valor, casas = 2) {
  return Number(valor || 0).toLocaleString("pt-BR", {
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  });
}

function formatarPercentual(valor) {
  return `${formatarDecimal(valor, 2)}%`;
}

function formatarData(data) {
  if (!data) {
    return "-";
  }

  const partes = String(data).split("-");

  if (partes.length !== 3) {
    return data;
  }

  const [ano, mes, dia] = partes;

  return `${dia}/${mes}/${ano}`;
}



function obterClasseStatus(status) {
  const normalizado = String(status || "").toLowerCase();

  if (normalizado === "active") {
    return "status status-active";
  }

  if (normalizado === "paused") {
    return "status status-paused";
  }

  return "status status-inactive";
}

function traduzirStatus(status) {
  const normalizado = String(status || "").toLowerCase();

  const traducoes = {
    active: "Ativa",
    paused: "Pausada",
    idle: "Inativa",
    inactive: "Inativa",
  };

  return traducoes[normalizado] || status || "Não informado";
}





function CardResumo({
  titulo,
  valor,
  detalhe,
  Icone,
}) {
  return (
    <article className="summary-card">
      <div className="summary-card-header">
        <div>
          <span>{titulo}</span>
          <strong>{valor}</strong>
        </div>

        <div className="summary-card-icon">
          <Icone size={21} />
        </div>
      </div>

      {detalhe && <small>{detalhe}</small>}
    </article>
  );
}

function ListaAnuncios({
  anuncios,
  carregando,
  erro,
}) {
  if (carregando) {
    return (
      <div className="mobile-ads-loading">
        <LoaderCircle
          size={22}
          className="spin"
        />

        <span>
          Buscando anúncios da campanha...
        </span>
      </div>
    );
  }

  if (erro) {
    return (
      <p className="mobile-no-ads">
        {erro}
      </p>
    );
  }

  if (!anuncios?.length) {
    return (
      <p className="mobile-no-ads">
        Nenhum anúncio patrocinado foi encontrado nesta campanha.
      </p>
    );
  }

  return (
    <div className="mobile-ads-list">
      {anuncios.map((anuncio) => (
        <article
          key={anuncio.id}
          className="mobile-ad-card"
        >
          <div className="mobile-ad-product">
            {anuncio.thumbnail ? (
              <img
                src={anuncio.thumbnail}
                alt={anuncio.titulo}
              />
            ) : (
              <div
                style={{
                  width: 62,
                  height: 62,
                  borderRadius: 10,
                  background: "#f1f5f9",
                  flexShrink: 0,
                }}
              />
            )}

            <div>
              <strong>
                {anuncio.titulo}
              </strong>

              <small>
                Ad Group {anuncio.id}

                {anuncio.externalId
                  ? ` • ${anuncio.externalId}`
                  : ""}
              </small>
            </div>
          </div>

          <div className="mobile-ad-grid">
            <div>
              <span>Impressões</span>

              <strong>
                {formatarInteiro(
                  anuncio.metricas?.impressoes
                )}
              </strong>
            </div>

            <div>
              <span>Cliques</span>

              <strong>
                {formatarInteiro(
                  anuncio.metricas?.cliques
                )}
              </strong>
            </div>

            <div>
              <span>Investimento</span>

              <strong>
                {formatarMoeda(
                  anuncio.metricas?.investimento
                )}
              </strong>
            </div>

            <div className="ad-sales-box">
              <span>Vendas atribuídas</span>

              <strong>
                {formatarInteiro(
                  anuncio.metricas?.unidadesVendidas
                )}
              </strong>

              <div className="ad-sales-breakdown">
                <small>
                  Diretas:{" "}
                  <b>
                    {formatarInteiro(
                      anuncio.metricas?.unidadesDiretas
                    )}
                  </b>
                </small>

                <small>
                  Indiretas:{" "}
                  <b>
                    {formatarInteiro(
                      anuncio.metricas?.unidadesIndiretas
                    )}
                  </b>
                </small>
              </div>
            </div>

            <div>
              <span>Receita atribuída</span>

              <strong>
                {formatarMoeda(
                  anuncio.metricas?.receitaAtribuida
                )}
              </strong>
            </div>

            <div>
              <span>ROAS</span>

              <strong>
                {formatarDecimal(
                  anuncio.metricas?.roas
                )}
                x
              </strong>
            </div>

            <div>
              <span>ACOS</span>

              <strong>
                {formatarPercentual(
                  anuncio.metricas?.acos
                )}
              </strong>
            </div>

            <div>
              <span>CPC</span>

              <strong>
                {formatarMoeda(
                  anuncio.metricas?.cpc
                )}
              </strong>
            </div>
          </div>
        </article>
      ))}
    </div>
  );
}

export default function Publicidade() {
  const [periodo, setPeriodo] = useState(30);
  const [dados, setDados] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");
  const [ultimaAtualizacao, setUltimaAtualizacao] = useState(null);

  const [campanhaAberta, setCampanhaAberta] = useState(null);

  const [anunciosPorCampanha, setAnunciosPorCampanha] = useState({});

  const [carregandoCampanha, setCarregandoCampanha] = useState(null);

  const [errosCampanhas, setErrosCampanhas] = useState({});

  const [exportandoExcel, setExportandoExcel] = useState(false);

  async function carregarDados() {
    try {
      setCarregando(true);
      setErro("");

      const resposta = await buscarCampanhasPublicidade(periodo);

      setDados(resposta);
      setUltimaAtualizacao(new Date());
    } catch (error) {
      console.error(error);

      setErro(
        error.response?.data?.erro ||
          error.response?.data?.message ||
          "Não foi possível carregar os dados da publicidade."
      );
    } finally {
      setCarregando(false);
    }
  }

  useEffect(() => {
    setCampanhaAberta(null);
    setAnunciosPorCampanha({});
    setErrosCampanhas({});

    carregarDados();
  }, [periodo]);

  async function alternarCampanha(campaignId) {
    if (campanhaAberta === campaignId) {
      setCampanhaAberta(null);
      return;
    }

    setCampanhaAberta(campaignId);

    if (anunciosPorCampanha[campaignId]) {
      return;
    }

    try {
      setCarregandoCampanha(campaignId);

      setErrosCampanhas((estadoAtual) => ({
        ...estadoAtual,
        [campaignId]: "",
      }));

      const resposta =
        await buscarAnunciosDaCampanhaPublicidade(
          campaignId,
          periodo
        );

      setAnunciosPorCampanha((estadoAtual) => ({
        ...estadoAtual,
        [campaignId]: resposta.anuncios || [],
      }));
    } catch (error) {
      console.error(error);

      setErrosCampanhas((estadoAtual) => ({
        ...estadoAtual,

        [campaignId]:
          error.response?.data?.erro ||
          error.response?.data?.message ||
          "Não foi possível carregar os anúncios da campanha.",
      }));
    } finally {
      setCarregandoCampanha(null);
    }
  }

  async function buscarTodosAnunciosParaExportacao() {
    const campanhas = dados?.campanhas || [];

    const resultados = await Promise.all(
      campanhas.map(async (campanha) => {
        if (anunciosPorCampanha[campanha.id]) {
          return {
            campanha,
            anuncios: anunciosPorCampanha[campanha.id],
          };
        }

        const resposta =
          await buscarAnunciosDaCampanhaPublicidade(
            campanha.id,
            periodo
          );

        return {
          campanha,
          anuncios: resposta.anuncios || [],
        };
      })
    );

    const novoEstado = {};

    for (const resultado of resultados) {
      novoEstado[resultado.campanha.id] = resultado.anuncios;
    }

    setAnunciosPorCampanha((estadoAtual) => ({
      ...estadoAtual,
      ...novoEstado,
    }));

    return resultados;
  }

  async function exportarExcel() {
    if (!dados?.campanhas?.length) {
      return;
    }

    try {
      setExportandoExcel(true);
      setErro("");

      const resultadosAnuncios =
        await buscarTodosAnunciosParaExportacao();

      await exportarPublicidadeExcel({
        dados,
        resultadosAnuncios,
      });
    } catch (error) {
      console.error(error);

      setErro(
        error.response?.data?.erro ||
          error.response?.data?.message ||
          error.message ||
          "Não foi possível gerar o arquivo Excel."
      );
    } finally {
      setExportandoExcel(false);
    }
  }

  const campanhas = useMemo(
    () => dados?.campanhas || [],
    [dados]
  );

  const resumo = dados?.resumo || {};

  return (
    <main className="advertising-page">
      <header className="page-header">
        <div>
          <p className="page-eyebrow">
            Mercado Livre Product Ads
          </p>

          <h1>
            Relatório de publicidade
          </h1>

          <p className="page-description">
            Acompanhe campanhas, investimento, vendas atribuídas,
            ROAS e ACOS.
          </p>
        </div>

        <div
          style={{
            display: "flex",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <button
            type="button"
            className="refresh-button"
            onClick={exportarExcel}
            disabled={
              carregando ||
              exportandoExcel ||
              !dados?.campanhas?.length
            }
          >
            {exportandoExcel ? (
              <LoaderCircle
                size={18}
                className="spin"
              />
            ) : (
              <FileSpreadsheet size={18} />
            )}

            {exportandoExcel
              ? "Gerando Excel..."
              : "Exportar Excel"}
          </button>

          <button
            type="button"
            className="refresh-button"
            onClick={carregarDados}
            disabled={carregando}
          >
            <RefreshCw
              size={18}
              className={carregando ? "spin" : ""}
            />

            Atualizar
          </button>
        </div>
      </header>

      <section className="filters-panel">
        <div>
          <span className="filter-label">
            Período
          </span>

          <div className="period-buttons">
            {PERIODOS.map((dias) => (
              <button
                key={dias}
                type="button"
                className={
                  periodo === dias
                    ? "period-button active"
                    : "period-button"
                }
                onClick={() => setPeriodo(dias)}
                disabled={carregando || exportandoExcel}
              >
                Últimos {dias} dias
              </button>
            ))}
          </div>
        </div>

        {dados?.periodo && (
          <div className="selected-period">
            <span>
              Período consultado
            </span>

            <strong>
              {formatarData(dados.periodo.dateFrom)}
              {" até "}
              {formatarData(dados.periodo.dateTo)}
            </strong>
          </div>
        )}
      </section>

      {ultimaAtualizacao && (
        <p className="last-update">
          Última atualização:{" "}
          {ultimaAtualizacao.toLocaleString("pt-BR")}
        </p>
      )}

      {erro && (
        <section className="error-box">
          <strong>
            Erro ao carregar o relatório
          </strong>

          <span>{erro}</span>
        </section>
      )}

      {carregando ? (
        <section className="loading-box">
          <LoaderCircle
            className="spin"
            size={30}
          />

          <span>
            Buscando dados do Mercado Livre...
          </span>
        </section>
      ) : (
        <>
          <section className="summary-grid">
            <CardResumo
              titulo="Campanhas"
              valor={formatarInteiro(
                dados?.totalCampanhas
              )}
              detalhe="Campanhas encontradas"
              Icone={BarChart3}
            />

            <CardResumo
              titulo="Anúncios patrocinados"
              valor={formatarInteiro(
                dados?.totalAnunciosAtuais
              )}
              detalhe="Anúncios ativos ou pausados"
              Icone={PackageSearch}
            />

            <CardResumo
              titulo="Impressões"
              valor={formatarInteiro(
                resumo.impressoes
              )}
              detalhe="Visualizações dos anúncios"
              Icone={Eye}
            />

            <CardResumo
              titulo="Cliques"
              valor={formatarInteiro(
                resumo.cliques
              )}
              detalhe={`CTR ${formatarPercentual(
                resumo.ctr
              )}`}
              Icone={MousePointerClick}
            />

            <CardResumo
              titulo="Investimento"
              valor={formatarMoeda(
                resumo.investimento
              )}
              detalhe={`CPC médio ${formatarMoeda(
                resumo.cpc
              )}`}
              Icone={CircleDollarSign}
            />

            <CardResumo
              titulo="Receita atribuída"
              valor={formatarMoeda(
                resumo.receitaAtribuida
              )}
              detalhe={`${formatarInteiro(
                resumo.unidadesVendidas
              )} vendas atribuídas`}
              Icone={ShoppingCart}
            />

            <CardResumo
              titulo="ROAS"
              valor={`${formatarDecimal(
                resumo.roas
              )}x`}
              detalhe="Retorno sobre investimento"
              Icone={TrendingUp}
            />

            <CardResumo
              titulo="ACOS"
              valor={formatarPercentual(
                resumo.acos
              )}
              detalhe="Custo sobre receita atribuída"
              Icone={Target}
            />
          </section>

          <section className="mobile-campaigns">
            <div className="mobile-campaigns-header">
              <div>
                <h2>Campanhas</h2>

                <p>
                  Toque para visualizar os anúncios.
                </p>
              </div>

              <span>
                {campanhas.length}
              </span>
            </div>

            <div className="mobile-campaign-list">
              {campanhas.map((campanha) => {
                const aberta =
                  campanhaAberta === campanha.id;

                return (
                  <article
                    key={campanha.id}
                    className="mobile-campaign-card"
                  >
                    <button
                      type="button"
                      className="mobile-campaign-button"
                      onClick={() =>
                        alternarCampanha(campanha.id)
                      }
                    >
                      <div className="mobile-campaign-title">
                        <div>
                          <strong>
                            {campanha.nome}
                          </strong>

                          <small>
                            ID {campanha.id}
                          </small>
                        </div>

                        {aberta ? (
                          <ChevronUp size={20} />
                        ) : (
                          <ChevronDown size={20} />
                        )}
                      </div>

                      <div className="mobile-campaign-status-row">
                        <span
                          className={obterClasseStatus(
                            campanha.status
                          )}
                        >
                          {traduzirStatus(
                            campanha.status
                          )}
                        </span>

                        <span className="mobile-budget">
                          {formatarMoeda(
                            campanha.orcamentoDiario
                          )}
                          /dia
                        </span>
                      </div>

                      <div className="mobile-campaign-metrics">
                        <div>
                          <span>
                            Anúncios patrocinados
                          </span>

                          <strong>
                            {formatarInteiro(
                              campanha.quantidadeAnuncios
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Vendas atribuídas
                          </span>

                          <strong>
                            {formatarInteiro(
                              campanha.metricas?.unidadesVendidas
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Investimento
                          </span>

                          <strong>
                            {formatarMoeda(
                              campanha.metricas?.investimento
                            )}
                          </strong>
                        </div>

                        <div>
                          <span>
                            Receita atribuída
                          </span>

                          <strong>
                            {formatarMoeda(
                              campanha.metricas?.receitaAtribuida
                            )}
                          </strong>
                        </div>
                      </div>

                      <div className="mobile-campaign-performance">
                        <div>
                          <span>ROAS</span>

                          <strong>
                            {formatarDecimal(
                              campanha.metricas?.roas
                            )}
                            x
                          </strong>

                          <small>
                            Meta{" "}
                            {formatarDecimal(
                              campanha.roasObjetivo
                            )}
                            x
                          </small>
                        </div>

                        <div>
                          <span>ACOS</span>

                          <strong>
                            {formatarPercentual(
                              campanha.metricas?.acos
                            )}
                          </strong>

                          <small>
                            Meta{" "}
                            {formatarPercentual(
                              campanha.acosObjetivo
                            )}
                          </small>
                        </div>
                      </div>
                    </button>

                    {aberta && (
                      <div className="mobile-campaign-details">
                        <div className="mobile-ads-title">
                          <strong>
                            Anúncios da campanha
                          </strong>

                          <span>
                            {campanha.quantidadeAnuncios} encontrados
                          </span>
                        </div>

                        <ListaAnuncios
                          anuncios={
                            anunciosPorCampanha[
                              campanha.id
                            ] || []
                          }
                          carregando={
                            carregandoCampanha ===
                            campanha.id
                          }
                          erro={
                            errosCampanhas[
                              campanha.id
                            ]
                          }
                        />
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="campaigns-panel">
            <div className="panel-header">
              <div>
                <h2>Campanhas</h2>

                <p>
                  Resultados oficiais do Mercado Livre no período
                  selecionado.
                </p>
              </div>

              <span className="campaign-count">
                {campanhas.length} campanhas
              </span>
            </div>

            <div className="table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Campanha</th>
                    <th>Status</th>
                    <th>Anúncios patrocinados</th>
                    <th>Orçamento/dia</th>
                    <th>ROAS objetivo</th>
                    <th>Vendas atribuídas</th>
                    <th>Receita atribuída</th>
                    <th>Investimento</th>
                    <th>ROAS</th>
                    <th>ACOS</th>
                    <th>Detalhes</th>
                  </tr>
                </thead>

                <tbody>
                  {campanhas.map((campanha) => {
                    const aberta =
                      campanhaAberta === campanha.id;

                    return (
                      <Fragment key={campanha.id}>
                        <tr>
                          <td>
                            <div className="campaign-name">
                              <strong>
                                {campanha.nome}
                              </strong>

                              <span>
                                ID {campanha.id}
                              </span>
                            </div>
                          </td>

                          <td>
                            <span
                              className={obterClasseStatus(
                                campanha.status
                              )}
                            >
                              {traduzirStatus(
                                campanha.status
                              )}
                            </span>
                          </td>

                          <td>
                            {formatarInteiro(
                              campanha.quantidadeAnuncios
                            )}
                          </td>

                          <td>
                            {formatarMoeda(
                              campanha.orcamentoDiario
                            )}
                          </td>

                          <td>
                            {formatarDecimal(
                              campanha.roasObjetivo
                            )}
                            x
                          </td>

                          <td>
                            {formatarInteiro(
                              campanha.metricas?.unidadesVendidas
                            )}
                          </td>

                          <td>
                            {formatarMoeda(
                              campanha.metricas?.receitaAtribuida
                            )}
                          </td>

                          <td>
                            {formatarMoeda(
                              campanha.metricas?.investimento
                            )}
                          </td>

                          <td>
                            <strong>
                              {formatarDecimal(
                                campanha.metricas?.roas
                              )}
                              x
                            </strong>
                          </td>

                          <td>
                            <strong>
                              {formatarPercentual(
                                campanha.metricas?.acos
                              )}
                            </strong>
                          </td>

                          <td>
                            <button
                              type="button"
                              className="period-button"
                              onClick={() =>
                                alternarCampanha(campanha.id)
                              }
                            >
                              {aberta
                                ? "Fechar"
                                : "Ver anúncios"}
                            </button>
                          </td>
                        </tr>

                        {aberta && (
                          <tr>
                            <td
                              colSpan="11"
                              style={{
                                background: "#f8fafc",
                                padding: 18,
                              }}
                            >
                              <div
                                style={{
                                  display: "grid",
                                  gap: 12,
                                }}
                              >
                                <div className="mobile-ads-title">
                                  <strong>
                                    Anúncios da campanha
                                  </strong>

                                  <span>
                                    {campanha.quantidadeAnuncios} encontrados
                                  </span>
                                </div>

                                <ListaAnuncios
                                  anuncios={
                                    anunciosPorCampanha[
                                      campanha.id
                                    ] || []
                                  }
                                  carregando={
                                    carregandoCampanha ===
                                    campanha.id
                                  }
                                  erro={
                                    errosCampanhas[
                                      campanha.id
                                    ]
                                  }
                                />
                              </div>
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}

                  {campanhas.length === 0 && (
                    <tr>
                      <td
                        colSpan="11"
                        className="empty-table"
                      >
                        Nenhuma campanha encontrada.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          <p className="data-warning">
            Os dados do dia atual podem mudar durante o
            processamento do Mercado Livre.
          </p>
        </>
      )}
    </main>
  );
}