// Runs on the Messaging page. Best-effort signal: if someone already has a
// conversation thread with you, treat them as "messaged" so they drop off the
// reminder list automatically. LinkedIn sometimes renders conversation rows
// without a direct profile link, in which case this can't detect them — use
// the "Mark contacted" button on the Connections page as the reliable fallback.
(function () {
  const { LR_STORAGE, LR_DOM } = self;

  async function scan() {
    const people = await LR_STORAGE.getPeople();
    const cards = LR_DOM.collectProfileCards('.msg-conversations-container, main');
    const now = Date.now();
    let changed = false;

    for (const card of cards) {
      if (!card.profileUrl) continue;
      const key = LR_STORAGE.keyFor(card.profileUrl);
      const existing = people[key];
      if (existing && !existing.messaged) {
        existing.messaged = true;
        existing.dateMessaged = existing.dateMessaged || now;
        existing.updatedAt = now;
        changed = true;
      }
    }

    if (changed) await LR_STORAGE.savePeople(people);
  }

  scan();
  const debouncedScan = LR_DOM.debounce(scan, 1500);
  const observer = new MutationObserver(debouncedScan);
  observer.observe(document.body, { childList: true, subtree: true });
  setTimeout(() => observer.disconnect(), 10 * 60 * 1000);
})();
