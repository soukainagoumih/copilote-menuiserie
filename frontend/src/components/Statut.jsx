export default function Statut({ statut }) {
  const libelle = statut === 'valide' ? 'Validé' : 'Brouillon'
  return <span className={`statut statut-${statut}`}>{libelle}</span>
}
