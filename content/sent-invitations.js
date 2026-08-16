// Runs on the "Sent invitations" page. Records everyone you've invited so the
// Connections-page scan can later notice when they show up as an accepted
// connection. Never automates sending an invite — it only reads what's already
// on the page you're viewing.
(function () {
  const { LR_MATCH, LR_STORAGE, LR_DOM } = self;

  async function scan() {
    const settings = await LR_STORAGE.getSettings();
    const people = await LR_STORAGE.getPeople();
    const cards = LR_DOM.collectProfileCards('main');
    const now = Date.now();
    let changed = false;

    for (const card of cards) {
      if (!card.profileUrl) continue;
      const key = LR_STORAGE.keyFor(card.profileUrl);
      const existing = people[key] || {};
      if (existing.status === 'connected') continue; // already accepted; don't regress

      const isMatch = LR_MATCH.matchesKeywords(`${card.name} ${card.headline}`, settings.keywords);
      people[key] = {
        ...existing,
        profileUrl: existing.profileUrl || card.profileUrl,
        name: card.name || existing.name,
        headline: card.headline || existing.headline,
        matchedKeyword: isMatch,
        status: 'invited',
        dateInvited: existing.dateInvited || now,
        messaged: existing.messaged ?? false,
        source: existing.source || 'sent-invitations',
        firstSeenAt: existing.firstSeenAt || now,
        updatedAt: now
      };
      changed = true;
    }

    if (changed) await LR_STORAGE.savePeople(people);
  }

  scan();
  const debouncedScan = LR_DOM.debounce(scan, 1500);
  const observer = new MutationObserver(debouncedScan);
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 10 * 60 * 1000);
})();
