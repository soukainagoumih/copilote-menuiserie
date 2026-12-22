const euros = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' })

export function formatEuros(valeur) {
  return valeur == null ? '—' : euros.format(valeur)
}

export function formatTaux(valeur) {
  return valeur == null ? '?' : `${String(valeur).replace('.', ',')} %`
}

export function formatDate(iso) {
  if (!iso) return ''
  return new Date(iso).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
}

const nombre = new Intl.NumberFormat('fr-FR')
const eurosRonds = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 })

export function formatNombre(valeur) {
  return valeur == null ? '—' : nombre.format(valeur)
}

// Montants du tableau de bord : à l'euro près, c'est plus lisible.
export function formatEurosRonds(valeur) {
  return valeur == null ? '—' : eurosRonds.format(valeur)
}

export function formatPourcent(valeur) {
  return valeur == null ? '—' : `${nombre.format(valeur)} %`
}

// « 2026-01-06 » -> « 06/01/2026 » (sans passer par Date, pour éviter les décalages de fuseau)
export function formatJour(iso) {
  if (!iso) return ''
  const [a, m, j] = iso.slice(0, 10).split('-')
  return `${j}/${m}/${a}`
}

// « 2026-03 » -> « mars 26 »
export function formatMois(aaaaMm, long = false) {
  const [a, m] = aaaaMm.split('-').map(Number)
  return new Date(a, m - 1, 1).toLocaleDateString('fr-FR', long ? { month: 'long', year: 'numeric' } : { month: 'short', year: '2-digit' })
}
