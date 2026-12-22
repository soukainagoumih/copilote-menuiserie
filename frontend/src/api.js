// Appels à l'API FastAPI (backend/api/main.py) : toutes les routes commencent par /api.
// En local, Vite redirige /api et /health vers http://localhost:8000 (voir vite.config.js).
// En production, VITE_API_URL donne l'adresse de l'API déployée (voir frontend/.env.example).
const BASE = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')

async function appeler(chemin, options = {}) {
  const enJson = !(options.body instanceof FormData)
  let reponse
  try {
    reponse = await fetch(BASE + chemin, {
      ...options,
      headers: { ...(enJson && { 'Content-Type': 'application/json' }), ...options.headers },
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

const envoyer = (corps) => ({ method: 'POST', body: JSON.stringify(corps) })

export const api = {
  sante: () => appeler('/health'),

  // Données (Soukaina)
  dashboard: () => appeler('/api/dashboard'),
  alertes: () => appeler('/api/alertes'),

  // Agent (Samy) : pré-devis
  notesExemples: () => appeler('/api/agent/notes-exemples'),
  listerPreDevis: () => appeler('/api/agent/pre-devis'),
  lirePreDevis: (id) => appeler(`/api/agent/pre-devis/${id}`),
  creerPreDevis: (notes) => appeler('/api/agent/pre-devis', envoyer({ notes })),
  validerPreDevis: (id, validation) => appeler(`/api/agent/pre-devis/${id}/valider`, envoyer(validation)),

  // Agent : questions au référentiel
  etatReferentiel: () => appeler('/api/agent/referentiel/etat'),
  poserQuestion: (question) => appeler('/api/agent/questions', envoyer({ question })),

  // Agent : factures scannées
  facturesExemples: () => appeler('/api/agent/factures/exemples'),
  lireFactureExemple: (nom) =>
    appeler(`/api/agent/factures/exemples/${encodeURIComponent(nom)}`, { method: 'POST' }),
  lireFacture: (fichier) => {
    const formulaire = new FormData()
    formulaire.append('fichier', fichier)
    return appeler('/api/agent/factures', { method: 'POST', body: formulaire })
  },
}
