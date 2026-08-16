// Runs on "My Network" / "Grow your network" (People You May Know). Only
// stores cards that already match your keyword filter, so browsing PYMK
// doesn't fill storage with everyone LinkedIn recommends — just the people
// worth surfacing in the popup's "Suggestions" tab. It never clicks Connect
// for you; that action stays a deliberate, human one.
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
      const existing = people[key];
      if (existing && existing.status !== 'suggested') continue; // don't clobber invited/connected

      const isMatch = LR_MATCH.matchesKeywords(`${card.name} ${card.headline}`, settings.keywords);
      if (!isMatch) continue;

      people[key] = {
        ...existing,
        profileUrl: existing?.profileUrl || card.profileUrl,
        name: card.name || existing?.name,
        headline: card.headline || existing?.headline,
        matchedKeyword: true,
        status: 'suggested',
        dismissed: existing?.dismissed || false,
        source: existing?.source || 'pymk',
        firstSeenAt: existing?.firstSeenAt || now,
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
  setTimeout(() => observer.disconnect(), 5 * 60 * 1000);
})();
