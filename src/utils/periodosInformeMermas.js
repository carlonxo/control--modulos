export function obtenerRangoInformeMermas(periodo, valor) {
  const formato = { semanal: /^(\d{4})-(\d{2})-(\d{2})$/, mensual: /^(\d{4})-(\d{2})$/, anual: /^(\d{4})$/ }[periodo]
  const datos = formato?.exec(String(valor || ''))
  if (!datos) return null

  const [, anioTexto, mesTexto = '01', diaTexto = '01'] = datos
  const anio = Number(anioTexto)
  const mes = Number(mesTexto)
  const dia = Number(diaTexto)
  if (anio < 1000 || anio >= 9999 || mes < 1 || mes > 12 || dia < 1) return null
  const inicio = new Date(Date.UTC(anio, mes - 1, dia))
  if (inicio.getUTCMonth() !== mes - 1) return null

  const fin = new Date(inicio)
  if (periodo === 'semanal') {
    inicio.setUTCDate(inicio.getUTCDate() - (inicio.getUTCDay() + 6) % 7)
    fin.setTime(inicio.getTime())
    fin.setUTCDate(fin.getUTCDate() + 7)
  } else if (periodo === 'mensual') {
    fin.setUTCMonth(fin.getUTCMonth() + 1)
  } else {
    fin.setUTCFullYear(fin.getUTCFullYear() + 1)
  }

  const ultimoDia = new Date(fin)
  ultimoDia.setUTCDate(ultimoDia.getUTCDate() - 1)
  const iso = (fecha) => fecha.toISOString().slice(0, 10)
  return { inicio: iso(inicio), fin: iso(fin), ultimoDia: iso(ultimoDia) }
}

export function fechaActualParaInformeMermas() {
  const partes = new Intl.DateTimeFormat('es-CL', {
    timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
  }).formatToParts()
  const valor = (tipo) => partes.find(({ type }) => type === tipo).value
  return `${valor('year')}-${valor('month')}-${valor('day')}`
}
