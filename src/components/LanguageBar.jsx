// src/components/LanguageBar.jsx: the colored bar showing my language mix, plus a legend.

// Looks up each language's color.
import { colorFor } from '../lib/languageColors.js'

// A horizontal bar where each language gets a segment sized by its share.
// Props: languages, the array from shape.js, e.g.
// [{ name: 'JavaScript', count: 4, percent: 66.7 }, { name: 'Python', count: 2, percent: 33.3 }]
// Each segment's width comes from flex-grow set to the repo count, so the
// browser works out the proportions. I don't do any percentage math for the
// widths, and rounding can never leave the bar at 99.9%.
export default function LanguageBar({ languages }) {
  // An "early return": with no language data there's nothing to draw, so I show
  // a short note and stop here.
  if (languages.length === 0) {
    return <p className="card__empty">No language data yet.</p>
  }

  // A text version of the
  // bar, e.g. "JavaScript 66.7%, Python 33.3%", for screen readers.
  // .map() returns a NEW array with one string per language,
  // and .join(', ') joins them into one string with commas between them.
  const summary = languages.map((lang) => lang.name + ' ' + lang.percent + '%').join(', ')

  return (
    <div>
      {/* role="img" tells screen readers
          to treat the bar as one picture, described by the aria-label text. */}
      <div className="langbar" role="img" aria-label={'Languages: ' + summary}>
        {/* One <span> per language. .map()
            returns a NEW array of elements, one per language.
            key={lang.name} gives React a unique ID for each item. The style is
            inline because the width (flexGrow) and the color come from the data.
            title shows the name and percent on hover. */}
        {languages.map((lang) => (
          <span 
            key={lang.name}
            className="langbar__segment"
            style={{ flexGrow: lang.count, background: colorFor(lang.name) }}
            title={lang.name + ' . ' + lang.percent + '%'}
          />
        ))}
      </div>
      {/* The legend: .map() makes one <li> per language (a NEW array),
          each with a colored dot, the name and the percent. */}
      <ul className="langlist">
        {languages.map((lang) => (
          <li key={lang.name} className="langlist__item">
            <span className="dot" style={{ background: colorFor(lang.name) }} />
            <span>{lang.name}</span>
            <span className="langlist__percent">{lang.percent}%</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

// The bar is a row of segments, and each one's flex-grow is its repo count, so the browser
// splits the width in proportion. The legend underneath shows the same data as text.