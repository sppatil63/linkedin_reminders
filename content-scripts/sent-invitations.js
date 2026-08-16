// Runs on linkedin.com/mynetwork/invitation-manager/sent/
// Read-only: records who you've already sent a connection request to, so
// the extension can later notice when they show up in your Connections
// list (see network-connections.js) and remind you to message them.
(async function () {
  const { getSettings, upsertPerson } = window.__aixbioStorage;
  const { matchesKeywords } = window.__aixbio;
  const { extractProfileCards, debounce } = window.__aixbioScrape;

  async function scan() {
    const settings = await getSettings();
    const cards = extractProfileCards(document.body);

    for (const c of cards) {
      const tags = matchesKeywords(c.text, settings.keywords) ? ['aixbio'] : [];
      await upsertPerson({
        profileUrl: c.profileUrl,
        name: c.name,
        lastCardText: c.text,
        tags,
        relation: 'pending_sent',
        status: 'pending_sent',
        inviteSentAt: Date.now()
      });
    }
  }

  await scan();

  // The sent-invitations list is virtualized/lazy-loaded as you scroll,
  // so re-scan (debounced) whenever new cards appear.
  const debouncedScan = debounce(scan, 800);
  const observer = new MutationObserver(debouncedScan);
  observer.observe(document.body, { childList: true, subtree: true });
})();
