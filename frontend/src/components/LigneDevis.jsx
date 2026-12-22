import { formatEuros, formatTaux } from '../format.js'

const TAUX_TVA = [5.5, 10, 20]

const LIBELLE_CERTITUDE = {
  certaine: 'TVA certaine',
  hypothese: 'TVA à confirmer',
  valide_par_bruno: 'TVA saisie par Bruno',
}

// Une ligne du pré-devis. Le bloc « interne » (remise, marge) n'est jamais affiché :
// l'écran peut être montré au client.
export default function LigneDevis({ apercu, modifiable, modifier }) {
  const { ligne, modif, quantite, prix, tauxTva, total, supprimee } = apercu
  const tvaModifiee = modif.taux_tva !== undefined
  const certitude = tvaModifiee ? 'valide_par_bruno' : ligne.certitude_tva

  // Une saisie vide annule la correction et revient à la valeur proposée.
  function saisirNombre(champ, texte, entier = false) {
    if (texte === '') return modifier(champ, undefined)
    const n = entier ? parseInt(texte, 10) : parseFloat(texte.replace(',', '.'))
    if (!Number.isNaN(n) && n >= (entier ? 1 : 0)) modifier(champ, n)
  }

  const classes = ['carte', 'ligne']
  if (supprimee) classes.push('supprimee')
  if (ligne.a_completer && prix == null) classes.push('a-completer')

  return (
    <article className={classes.join(' ')}>
      <div className="ligne-titre">
        <div>
          <span className="numero">Ligne {ligne.index + 1}</span>
          <h3>{ligne.designation}</h3>
          {ligne.citation && <blockquote>« {ligne.citation} »</blockquote>}
        </div>
        {modifiable && (
          <button
            className="bouton petit"
            onClick={() => modifier('supprimer', supprimee ? undefined : true)}
          >
            {supprimee ? 'Rétablir' : 'Supprimer'}
          </button>
        )}
      </div>

      <div className="catalogue">
        {ligne.a_completer ? (
          <span className="pastille pastille-bloquant">Hors catalogue · prix à saisir, pose comprise</span>
        ) : (
          <>
            <strong>{ligne.ref_produit}</strong> · {ligne.designation_catalogue}
            {ligne.fournisseur && <span className="discret"> · {ligne.fournisseur}</span>}
          </>
        )}
      </div>

      <div className="chiffres">
        <label>
          <span className="libelle">Quantité</span>
          {modifiable ? (
            <input
              type="number"
              min="1"
              step="1"
              value={quantite}
              onChange={(e) => saisirNombre('quantite', e.target.value, true)}
              disabled={supprimee}
            />
          ) : (
            <span className="valeur">{quantite}</span>
          )}
        </label>

        <label>
          <span className="libelle">{ligne.a_completer ? 'Prix unitaire HT' : 'Fourniture unitaire HT'}</span>
          {modifiable ? (
            <input
              type="number"
              min="0"
              step="0.01"
              value={prix ?? ''}
              placeholder="À saisir"
              onChange={(e) => saisirNombre('prix_fourniture_unitaire_ht', e.target.value)}
              disabled={supprimee}
            />
          ) : (
            <span className="valeur">{formatEuros(prix)}</span>
          )}
        </label>

        <div>
          <span className="libelle">Pose unitaire HT</span>
          <span className="valeur">
            {ligne.cout_pose_unitaire_ht == null ? '—' : formatEuros(ligne.cout_pose_unitaire_ht)}
          </span>
          {ligne.majoration_pose_pct > 0 && (
            <span className="discret">dont +{ligne.majoration_pose_pct} % de majoration</span>
          )}
        </div>

        <label>
          <span className="libelle">TVA</span>
          {modifiable ? (
            <select
              value={tauxTva ?? ''}
              onChange={(e) => {
                const taux = parseFloat(e.target.value)
                modifier('taux_tva', taux === ligne.taux_tva ? undefined : taux)
              }}
              disabled={supprimee}
            >
              {tauxTva == null && <option value="">?</option>}
              {TAUX_TVA.map((t) => (
                <option key={t} value={t}>
                  {formatTaux(t)}
                </option>
              ))}
            </select>
          ) : (
            <span className="valeur">{formatTaux(tauxTva)}</span>
          )}
        </label>

        <div className="total-ligne">
          <span className="libelle">Total HT</span>
          <span className="valeur">{formatEuros(total)}</span>
        </div>
      </div>

      <div className={`tva tva-${certitude}`}>
        <span className="pastille">{LIBELLE_CERTITUDE[certitude] ?? certitude}</span>
        {tvaModifiee ? (
          <span>Taux saisi par Bruno.</span>
        ) : (
          <span>
            {ligne.code_regle_tva && <strong>{ligne.code_regle_tva} · </strong>}
            {ligne.justification_tva}
          </span>
        )}
      </div>

      {ligne.majorations?.length > 0 && (
        <ul className="majorations">
          {ligne.majorations.map((m) => (
            <li key={m.code}>
              <strong>{m.code}</strong> +{m.pct} % de pose : {m.motif}
              {m.certitude === 'hypothese' && <span className="pastille pastille-attention">à confirmer</span>}
            </li>
          ))}
        </ul>
      )}

      {ligne.remarques?.length > 0 && (
        <ul className="remarques">
          {ligne.remarques.map((r) => (
            <li key={r}>{r.replace(/^ATTENTION : /, '')}</li>
          ))}
        </ul>
      )}
    </article>
  )
}
