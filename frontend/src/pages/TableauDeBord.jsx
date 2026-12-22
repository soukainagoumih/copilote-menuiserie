import { useEffect, useState } from 'react'
import { api } from '../api.js'
import { formatEurosRonds, formatJour, formatMois, formatNombre, formatPourcent } from '../format.js'

// Vue d'ensemble de l'activité (devis de l'année) et points à surveiller.
// Données : routes /api/dashboard et /api/alertes (module données).
export default function TableauDeBord() {
  const [donnees, setDonnees] = useState(null)
  const [alertes, setAlertes] = useState(null)
  const [erreur, setErreur] = useState(null)

  useEffect(() => {
    Promise.all([api.dashboard(), api.alertes()])
      .then(([d, a]) => {
        setDonnees(d)
        setAlertes(a)
      })
      .catch((e) => setErreur(e.message))
  }, [])

  if (erreur) return <p className="erreur">{erreur}</p>
  if (!donnees) return <p className="discret">Chargement…</p>

  return (
    <div className="tableau-de-bord">
      <div className="tuiles">
        <Tuile titre="Devis émis" valeur={formatNombre(donnees.nb_devis)} />
        <Tuile
          titre="Devis signés"
          valeur={formatEurosRonds(donnees.montant_signe)}
          detail={`${formatNombre(donnees.nb_signes)} devis`}
        />
        <Tuile
          titre="En attente de réponse"
          valeur={formatEurosRonds(donnees.montant_en_cours)}
          detail={`${formatNombre(donnees.nb_en_cours)} devis envoyés, relancés ou en attente`}
        />
        <Tuile
          titre="Taux de signature"
          valeur={formatPourcent(donnees.taux_signature_reponses)}
          detail={`sur les devis avec réponse · ${formatPourcent(donnees.taux_signature_tous)} sur tous les devis`}
        />
      </div>

      <div className="deux-colonnes graphiques">
        <div className="carte">
          <h2>Montant signé par mois</h2>
          <p className="discret">Devis signés, classés par mois d'émission du devis.</p>
          <BarresMois lignes={donnees.signe_par_mois} />
        </div>
        <div className="carte">
          <h2>Devis par statut</h2>
          <p className="discret">Nombre de devis et montant total HT.</p>
          <BarresStatut lignes={donnees.par_statut} />
        </div>
      </div>

      {alertes && <Vigilance alertes={alertes} />}
    </div>
  )
}

function Tuile({ titre, valeur, detail }) {
  return (
    <div className="carte tuile">
      <span className="titre-tuile">{titre}</span>
      <strong className="valeur-tuile">{valeur}</strong>
      {detail && <span className="discret">{detail}</span>}
    </div>
  )
}

// Histogramme vertical, une seule série : pas de légende, le titre suffit.
// Survol ou focus clavier d'une barre -> infobulle ; le tableau en dessous donne les mêmes chiffres.
function BarresMois({ lignes }) {
  const [survol, setSurvol] = useState(null)
  if (!lignes.length) return <p className="discret">Aucun devis signé.</p>
  const max = Math.max(...lignes.map((l) => l.montant))
  const graduations = echelle(max)
  const haut = graduations.at(-1)
  const plusGros = lignes.find((l) => l.montant === max)

  return (
    <>
      <div className="histo">
        <div className="histo-axe" aria-hidden="true">
          {graduations.map((g) => (
            <span key={g} style={{ bottom: `${(g / haut) * 100}%` }}>
              {g === 0 ? '0' : `${formatNombre(g / 1000)} k€`}
            </span>
          ))}
        </div>
        <div className="histo-zone">
          {graduations.map((g) => (
            <div key={g} className="histo-grille" style={{ bottom: `${(g / haut) * 100}%` }} />
          ))}
          {lignes.map((l) => (
            <div key={l.mois} className="histo-colonne">
              <button
                className="histo-barre"
                style={{ height: `${(l.montant / haut) * 100}%` }}
                onMouseEnter={() => setSurvol(l.mois)}
                onMouseLeave={() => setSurvol(null)}
                onFocus={() => setSurvol(l.mois)}
                onBlur={() => setSurvol(null)}
                aria-label={`${formatMois(l.mois, true)} : ${formatEurosRonds(l.montant)}, ${l.nombre} devis signés`}
              >
                {l === plusGros && <span className="histo-etiquette">{formatNombre(Math.round(l.montant / 1000))} k€</span>}
                {survol === l.mois && (
                  <span className="infobulle" role="tooltip">
                    <strong>{formatMois(l.mois, true)}</strong>
                    {formatEurosRonds(l.montant)} · {l.nombre} devis
                  </span>
                )}
              </button>
              <span className="histo-mois">{formatMois(l.mois)}</span>
            </div>
          ))}
        </div>
      </div>
      <details>
        <summary className="discret">Voir les chiffres</summary>
        <table className="tableau">
          <thead>
            <tr>
              <th>Mois</th>
              <th className="nombre">Devis signés</th>
              <th className="nombre">Montant</th>
            </tr>
          </thead>
          <tbody>
            {lignes.map((l) => (
              <tr key={l.mois}>
                <td>{formatMois(l.mois, true)}</td>
                <td className="nombre">{l.nombre}</td>
                <td className="nombre">{formatEurosRonds(l.montant)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </details>
    </>
  )
}

// Barres horizontales étiquetées : la longueur suit le nombre de devis, les chiffres sont écrits.
function BarresStatut({ lignes }) {
  const max = Math.max(...lignes.map((l) => l.nombre))
  return (
    <ul className="barres-statut">
      {lignes.map((l) => (
        <li key={l.statut} title={`${l.statut} : ${l.nombre} devis, ${formatEurosRonds(l.montant)} HT`}>
          <span className="barre-nom">{l.statut}</span>
          <span className="barre-piste">
            <span className="barre-remplie" style={{ width: `${(l.nombre / max) * 100}%` }} />
          </span>
          <span className="barre-valeur">
            <strong>{l.nombre}</strong> <span className="discret">{formatEurosRonds(l.montant)}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

// 0, puis 4 graduations « rondes » au-dessus du maximum.
function echelle(max) {
  const brut = max / 4
  const puissance = 10 ** Math.floor(Math.log10(brut))
  const pas = [1, 2, 2.5, 5, 10].map((m) => m * puissance).find((p) => p >= brut)
  return Array.from({ length: Math.ceil(max / pas) + 1 }, (_, i) => i * pas)
}

// --------------------------------------------------------------------------- alertes

const LIMITE = 5

function Vigilance({ alertes }) {
  return (
    <>
      <h2 className="titre-section">À surveiller</h2>
      <div className="grille-alertes">
        <BlocAlerte
          titre="Devis sans réponse depuis plus de 30 jours"
          conseil="À relancer en priorité ; « relancé » indique qu'une relance a déjà été faite."
          lignes={alertes.devis_sans_reponse}
          colonnes={[
            ['Devis', (l) => l.numero],
            ['Client', (l) => l.client],
            ['Date', (l) => formatJour(l.date_devis)],
            ['Montant', (l) => formatEurosRonds(l.montant), 'nombre'],
            ['Relancé', (l) => (l.relance ? 'oui' : 'non')],
          ]}
        />
        <BlocAlerte
          titre="TVA 5,5 % sans mention RGE"
          conseil="La TVA réduite exige la mention RGE sur le devis : risque de redressement."
          niveau="bloquant"
          lignes={alertes.tva_reduite_sans_rge}
          colonnes={[
            ['Devis', (l) => l.numero],
            ['Client', (l) => l.client],
            ['Statut', (l) => l.statut],
            ['Montant', (l) => formatEurosRonds(l.montant), 'nombre'],
          ]}
        />
        <BlocAlerte
          titre="Poses plus longues que prévu"
          conseil="Heures réelles au-dessus des heures prévues : à prendre en compte dans les prochains chiffrages."
          lignes={alertes.heures_depassees}
          colonnes={[
            ['Semaine', (l) => `S${l.semaine} ${l.jour}`],
            ['Client', (l) => l.client],
            ['Ouvrage', (l) => l.ouvrage],
            ['Équipe', (l) => l.equipe],
            ['Dépassement', (l) => `+${formatNombre(l.depassement)} h (${formatNombre(l.heures_reelles)} / ${formatNombre(l.heures_prevues)})`, 'nombre'],
          ]}
        />
        <BlocAlerte
          titre="Accords fournisseurs à renouveler"
          conseil="Accords expirés ou qui expirent dans les 30 jours."
          lignes={alertes.accords_a_renouveler}
          colonnes={[
            ['Fournisseur', (l) => l.fournisseur],
            ['Remise', (l) => formatPourcent(l.remise_pct), 'nombre'],
            ['Fin', (l) => formatJour(l.date_fin)],
            [
              'État',
              (l) => (
                <span className={`pastille ${l.etat === 'expiré' ? 'pastille-bloquant' : 'pastille-attention'}`}>{l.etat}</span>
              ),
            ],
          ]}
        />
      </div>
    </>
  )
}

function BlocAlerte({ titre, conseil, lignes, colonnes, niveau = 'attention' }) {
  const [tout, setTout] = useState(false)
  const visibles = tout ? lignes : lignes.slice(0, LIMITE)
  return (
    <div className="carte bloc-alerte">
      <h3>
        {titre}{' '}
        <span className={`pastille ${lignes.length ? `pastille-${niveau}` : 'pastille-ok'}`}>{lignes.length}</span>
      </h3>
      <p className="discret">{conseil}</p>
      {lignes.length === 0 ? (
        <p className="discret">Rien à signaler.</p>
      ) : (
        <div className="tableau-defilant">
          <table className="tableau">
            <thead>
              <tr>
                {colonnes.map(([nom, , classe]) => (
                  <th key={nom} className={classe}>
                    {nom}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {visibles.map((l, i) => (
                <tr key={i}>
                  {colonnes.map(([nom, valeur, classe]) => (
                    <td key={nom} className={classe}>
                      {valeur(l)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {lignes.length > LIMITE && (
        <button className="bouton petit" onClick={() => setTout(!tout)}>
          {tout ? 'Réduire' : `Tout afficher (${lignes.length})`}
        </button>
      )}
    </div>
  )
}
