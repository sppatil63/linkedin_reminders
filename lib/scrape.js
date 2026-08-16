// Generic, resilient card extraction shared by every LinkedIn list page
// (sent invitations, connections, "People you may know"). LinkedIn's DOM
// structure and class names change often, so instead of relying on brittle
// class selectors this just walks up from every profile link to its
// containing list item and reads the item's full text. That full text
// (name + headline + mutual-connection blurb) is what keyword matching
// runs against.
(function () {
  function closestListItem(el) {
    return (
      el.closest('li') ||
      el.closest('[data-view-name]') ||
      el.closest('article') ||
      el.parentElement
    );
  }

  function guessName(card, anchor) {
    const aria = card.querySelector('[aria-hidden="true"]');
    const source = (aria && aria.textContent) || anchor.textContent || anchor.getAttribute('aria-label') || '';
    return source.trim().split('\n')[0].trim();
  }

  // Returns [{ profileUrl, name, text, card }] — one entry per distinct
  // profile link found under `root`.
  function extractProfileCards(root) {
    const anchors = root.querySelectorAll('a[href*="/in/"]');
    const seen = new Set();
    const cards = [];

    anchors.forEach((a) => {
      const card = closestListItem(a);
      if (!card || seen.has(card)) return;
      seen.add(card);

      const profileUrl = a.href.split('?')[0];
      const name = guessName(card, a);
      if (!name) return;

      cards.push({
        profileUrl,
        name,
        text: (card.textContent || '').replace(/\s+/g, ' ').trim(),
        card
      });
    });

    return cards;
  }

  function debounce(fn, waitMs) {
    let t;
    return function debounced(...args) {
      clearTimeout(t);
      t = setTimeout(() => fn.apply(this, args), waitMs);
    };
  }

  // LinkedIn is a single-page app: navigating between e.g. Connections and
  // Sent Invitations often doesn't trigger a full page load, so content
  // scripts don't get re-injected by the browser. Watch for URL changes
  // via the same DOM churn we're already observing for lazy-loaded cards.
  function watchUrlChange(callback) {
    let lastUrl = location.href;
    const observer = new MutationObserver(() => {
      if (location.href !== lastUrl) {
        lastUrl = location.href;
        callback();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return observer;
  }

  window.__aixbioScrape = { extractProfileCards, debounce, watchUrlChange };
})();
