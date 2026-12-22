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
