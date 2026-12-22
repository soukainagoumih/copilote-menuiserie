const ORDRE = { bloquant: 0, attention: 1, info: 2 }

// Alertes renvoyées par l'agent (pré-devis, factures), les plus graves en premier.
export default function Alertes({ alertes }) {
  if (!alertes?.length) return null
  const triees = [...alertes].sort((a, b) => ORDRE[a.niveau] - ORDRE[b.niveau])
  return (
    <div className="alertes">
      {triees.map((a) => (
        <div key={a.message} className={`alerte alerte-${a.niveau}`}>
          <span className="niveau">{a.niveau}</span>
          {a.message}
        </div>
      ))}
    </div>
  )
}
