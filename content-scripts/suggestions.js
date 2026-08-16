// Runs on linkedin.com/mynetwork/ and /mynetwork/grow/*
// Surfaces "People you may know" / "More suggestions" cards that match your
// AIxBio keywords. Only keyword matches are stored (not every suggestion)
// to avoid bloating local storage with your entire suggestion feed, and an
// existing record (already a connection, already invited, etc.) is never
// downgraded back to "suggested".
(async function () {
  const { getSettings, upsertPerson, getPeople, keyFor } = window.__aixbioStorage;
  const { matchesKeywords } = window.__aixbio;
  const { extractProfileCards, debounce } = window.__aixbioScrape;

  async function scan() {
    const settings = await getSettings();
    const existingPeople = await getPeople();
    const cards = extractProfileCards(document.body);

    for (const c of cards) {
      if (!matchesKeywords(c.text, settings.keywords)) continue;
      if (existingPeople[keyFor(c.profileUrl)]) continue; // don't downgrade known people

      await upsertPerson({
        profileUrl: c.profileUrl,
        name: c.name,
        lastCardText: c.text,
        tags: ['aixbio'],
        relation: 'suggested',
        status: 'suggested'
      });
    }
  }

  await scan();

  const debouncedScan = debounce(scan, 800);
  const observer = new MutationObserver(debouncedScan);
  observer.observe(document.body, { childList: true, subtree: true });
})();
