// Shared keyword matching used by every content script.
// Loaded as a classic script before other content scripts, so it attaches
// to `window` rather than using ES module exports.
(function () {
  const DEFAULT_KEYWORDS = [
    'ai x bio',
    'aixbio',
    'ai/bio',
    'ai-bio',
    'ai for bio',
    'ai for science',
    'computational biology',
    'bioinformatics',
    'machine learning',
    'deep learning',
    'artificial intelligence',
    'drug discovery',
    'biotech',
    'biotechnology',
    'genomics',
    'protein design',
    'protein folding',
    'life sciences',
    'therapeutics',
    'synthetic biology',
    'health ai',
    'biopharma',
    'precision medicine'
  ];

  function matchesKeywords(text, keywords) {
    if (!text) return false;
    const lower = text.toLowerCase();
    return (keywords || DEFAULT_KEYWORDS).some((k) => lower.includes(k.toLowerCase()));
  }

  window.__aixbio = { DEFAULT_KEYWORDS, matchesKeywords };
})();
