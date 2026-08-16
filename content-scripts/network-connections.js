// Runs on linkedin.com/mynetwork/invite-connect/connections/
// This is the source of truth for "who is currently a connection." Two jobs:
//  1. If someone here was previously tracked as "pending_sent" (you sent
//     them a request), flip them to "accepted_unmessaged" -> this is what
//     drives the "message them" reminder.
//  2. Tag every connection as aixbio-or-not so the popup can filter your
//     whole network down to "AIxBio people I haven't reached out to yet."
(async function () {
  const { getSettings, upsertPerson, getPeople, keyFor } = window.__aixbioStorage;
  const { matchesKeywords } = window.__aixbio;
  const { extractProfileCards, debounce } = window.__aixbioScrape;

  async function scan() {
    const settings = await getSettings();
    const existingPeople = await getPeople();
    const cards = extractProfileCards(document.body);

    for (const c of cards) {
      const tags = matchesKeywords(c.text, settings.keywords) ? ['aixbio'] : [];
      const existing = existingPeople[keyFor(c.profileUrl)];

      const wasPendingSent = existing && existing.status === 'pending_sent';

      await upsertPerson({
        profileUrl: c.profileUrl,
        name: c.name,
        lastCardText: c.text,
        tags,
        relation: 'connection',
        status: wasPendingSent ? 'accepted_unmessaged' : existing ? undefined : 'connection_new',
        acceptedAt: wasPendingSent ? Date.now() : existing?.acceptedAt
      });
    }
  }

  await scan();

  const debouncedScan = debounce(scan, 800);
  const observer = new MutationObserver(debouncedScan);
  observer.observe(document.body, { childList: true, subtree: true });
})();
