// Affiche le texte d'une réponse du LLM, qui écrit parfois en Markdown léger :
// **gras**, `code` et listes « - » / « * ». Rien n'est interprété comme du HTML.
export default function TexteSimple({ texte }) {
  const blocs = []
  let liste = null
  for (const ligne of texte.split('\n')) {
    const puce = ligne.match(/^\s*[-*•]\s+(.*)$/)
    if (puce) {
      if (!liste) blocs.push((liste = { type: 'liste', items: [] }))
      liste.items.push(puce[1])
    } else {
      liste = null
      blocs.push({ type: 'ligne', texte: ligne })
    }
  }
  return (
    <div className="texte-reponse">
      {blocs.map((b, i) =>
        b.type === 'liste' ? (
          <ul key={i}>
            {b.items.map((t, j) => (
              <li key={j}>{enLigne(t)}</li>
            ))}
          </ul>
        ) : (
          <p key={i}>{b.texte.trim() ? enLigne(b.texte) : '\u00a0'}</p>
        ),
      )}
    </div>
  )
}

function enLigne(texte) {
  return texte.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((morceau, i) => {
    if (morceau.startsWith('**') && morceau.endsWith('**') && morceau.length > 4) return <strong key={i}>{morceau.slice(2, -2)}</strong>
    if (morceau.startsWith('`') && morceau.endsWith('`') && morceau.length > 2) return <code key={i}>{morceau.slice(1, -1)}</code>
    return morceau
  })
}
