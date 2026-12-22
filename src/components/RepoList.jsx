// src/components/RepoList.jsx: the list of top repositories on the card.

// Looks up each language's color, for the repo's language dot.
import { colorFor } from '../lib/languageColors.js'

// Props:
// repos, already sorted by stars and trimmed to five by the server (pickTopRepos in shape.js),
// so this component only has to display them.
export default function RepoList({ repos }) {
  // An early
  // return for accounts with no public repos.
  if (repos.length === 0) {
    return <p className="card__empty">No public repositories yet.</p>
  }

  return (
    // The order means something (most stars first), so I
    // use <ol>, an ordered list.
    <ol className="repos">
      {/* .map() returns a NEW array, turning each repo object into an <li>. The key prop must be
          unique among siblings so React can match items between renders; repo names are unique per user,
          so the name works. */}
      {repos.map((repo) => (
        <li key={repo.name} className="repo">
          {/* Top row: the name a link on the left, the star count on the right.
                        target="_blank" opens GitHub in a new
                        tab, and rel="noreferrer" stops that tab from reaching back to my page. */}
          <div className="repo__top">
            <a className="repo__name" href={repo.url} target="_blank" rel="noreferrer">
              {repo.name}
            </a>
            {/* aria-lable makes screen readers say "12 stars" instead of the symbol. */}
            <span className="repo__stars" aria-label={repo.stars + ' stars'}>
              ★ {repo.stars} {/* Unicode: &#9733; for the star */}
            </span>
          </div>
          {/* description and language are optional on GitHub. "value && <Thing />" renders only when the
              value exists (null or '' renders nothing). */}
          {repo.description && <p className="repo__desc">{repo.description}</p>}
          {repo.language && (
            <span className="repo__lang">
              <span className="dot" style={{ background: colorFor(repo.language) }} />
              {repo.language}
            </span>
          )}
        </li>
      ))}
    </ol>
  )
}

// RepoList just displays what the server already picked: the top five repos by stars, each linking
// to GitHub, with the description and language shown only when they exist.