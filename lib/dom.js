// DOM scraping helpers used by content scripts.
//
// LinkedIn does not expose a public API for connections/messages, and its class
// names are obfuscated and change often. These selectors deliberately avoid
// relying on those class names where possible (profile links always contain
// "/in/"); the few fallbacks that do use class-name substrings are the most
// likely spots to need updating if LinkedIn changes its markup.
self.LR_DOM = (() => {
  function cleanText(t) {
    return (t || '').replace(/\s+/g, ' ').trim();
  }

  // Finds every profile link under `rootSelector`, dedupes by profile URL, and
  // pulls a best-guess name/headline out of the surrounding card.
  function collectProfileCards(rootSelector) {
    const root = document.querySelector(rootSelector) || document;
    const anchors = Array.from(root.querySelectorAll('a[href*="/in/"]'));
    const seen = new Set();
    const cards = [];
    for (const a of anchors) {
      if (!a.href) continue;
      const profileUrl = a.href.split('?')[0].replace(/\/$/, '');
      if (!profileUrl || seen.has(profileUrl)) continue;
      seen.add(profileUrl);

      const container =
        a.closest('li') ||
        a.closest('[class*="card"]') ||
        a.closest('[class*="entity"]') ||
        a.parentElement;
      if (!container) continue;

      const name = cleanText(a.getAttribute('aria-label') || a.textContent);
      const headlineEl = container.querySelector(
        '[class*="subtitle"], [class*="headline"], [class*="occupation"], p'
      );
      const headline = cleanText(headlineEl ? headlineEl.textContent : '');

      cards.push({ profileUrl, name, headline, container, anchor: a });
    }
    return cards;
  }

  function debounce(fn, wait) {
    let timer;
    return (...args) => {
      clearTimeout(timer);
      timer = setTimeout(() => fn(...args), wait);
    };
  }

  return { collectProfileCards, debounce, cleanText };
})();
