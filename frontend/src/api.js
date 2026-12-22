// Appels à l'API FastAPI.
// En local, Vite redirige /agent, /graphe... vers http://localhost:8000 (voir vite.config.js).
// En production, VITE_API_URL donne l'adresse de l'API déployée.
const BASE = import.meta.env.VITE_API_URL ?? ''

async function appeler(chemin, options = {}) {
  let reponse
  try {
    reponse = await fetch(BASE + chemin, {
      ...options,
      headers: { 'Content-Type': 'application/json', ...options.headers },
    })
  } catch {
    throw new Error("Impossible de joindre l'API. Est-elle lancée sur le port 8000 ?")
  }
  const corps = await reponse.json().catch(() => null)
  if (!reponse.ok) {
    throw new Error(messageErreur(reponse.status, corps))
  }
  return corps
}

function messageErreur(statut, corps) {
  const detail = corps?.detail
  if (typeof detail === 'string') return detail
  // 422 de FastAPI : liste d'erreurs de validation
  if (Array.isArray(detail)) return detail.map((e) => e.msg).join(' ; ')
  if (statut === 503) return 'Le service de lecture (Gemini) est indisponible.'
  return `Erreur ${statut}`
}

export const api = {
  notesExemples: () => appeler('/agent/notes-exemples'),
  listerPreDevis: () => appeler('/agent/pre-devis'),
  lirePreDevis: (id) => appeler(`/agent/pre-devis/${id}`),
  creerPreDevis: (notes) =>
    appeler('/agent/pre-devis', { method: 'POST', body: JSON.stringify({ notes }) }),
  validerPreDevis: (id, validation) =>
    appeler(`/agent/pre-devis/${id}/valider`, { method: 'POST', body: JSON.stringify(validation) }),
}
