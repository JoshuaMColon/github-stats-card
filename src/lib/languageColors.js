// src/lib/languageColors.js: which color to draw for each language.
// Each language always gets the same color, following GitHub's familiar
// language colors. A language I haven't listed gets a neutral grey instead of
// breaking anything.

// An object used as a lookup table, language name -> hex color.
// Keys with symbols (C#, C++) need quotes to be valid object keys.
// No "export", so the table stays private; other files ask colorFor() instead.
const COLORS = {
  JavaScript: '#f1e05a',
  TypeScript: '#3178c6',
  Python: '#3572a5',
  HTML: '#e34c26',
  CSS: '#8957e5',
  SCSS: '#c6538c',
  Java: '#b07219',
  'C#': '#178600',
  'C++': '#f34b7d',
  C: '#8b949e',
  Go: '#00add8',
  Rust: '#dea584',
  Ruby: '#701516',
  PHP: '#4f5d95',
  Swift: '#f05138',
  Kotlin: '#a97bff',
  Shell: '#89e051',
  PowerShell: '#3d7fc4',
  Lua: '#6a6ad0',
  // The "Other" group from shape.js, for everything past the top six.
  Other: '#4b5563',
}

// COLORS[language] reads the
// entry with that key (square brackets because the key is in a variable). A
// missing language gives undefined, and ?? swaps that for grey.
export function colorFor(language) {
  return COLORS[language] ?? '#6e7681'
}
