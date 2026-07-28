const PERIODOS_PERMITIDOS = [7, 15, 30];

function formatarData(data) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(data);
}

export function obterPeriodo(diasInformados) {
  const dias = Number(diasInformados);

  if (!PERIODOS_PERMITIDOS.includes(dias)) {
    throw new Error("Período inválido. Utilize 7, 15 ou 30 dias.");
  }

  const dataFinal = new Date();
  const dataInicial = new Date();

  dataInicial.setDate(dataFinal.getDate() - (dias - 1));

  return {
    dias,
    dateFrom: formatarData(dataInicial),
    dateTo: formatarData(dataFinal),
  };
}