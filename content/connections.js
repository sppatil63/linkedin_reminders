// Runs on the Connections list page. This is the read-only "filter my
// connections" tool: it tags every visible connection that matches your
// keyword list, lets you mark whether you've already reached out (stored
// locally only — nothing is sent anywhere), and flips a previously-"invited"
// person over to "connected" so the reminder pipeline picks them up.
(function () {
  const { LR_MATCH, LR_STORAGE, LR_DOM } = self;
  const PANEL_ID = 'lr-panel';

  function injectPanel() {
    if (document.getElementById(PANEL_ID)) return;
    const panel = document.createElement('div');
    panel.id = PANEL_ID;
    panel.innerHTML = `
      <div class="lr-panel-header">LinkedIn Reminders</div>
      <button id="lr-scan-btn" type="button">Scan connections</button>
      <label><input type="checkbox" id="lr-only-matches" /> Show only matches</label>
      <label><input type="checkbox" id="lr-hide-contacted" /> Hide already contacted</label>
      <div id="lr-status"></div>
    `;
    document.body.appendChild(panel);
    document.getElementById('lr-scan-btn').addEventListener('click', () => runScan({ autoScroll: true }));
    document.getElementById('lr-only-matches').addEventListener('change', applyFilters);
    document.getElementById('lr-hide-contacted').addEventListener('change', applyFilters);
  }

  // LinkedIn's connections list loads more rows as you scroll. We scroll the
  // page ourselves (no clicking) with human-scale pauses so a full scan
  // doesn't require you to babysit it, and stop once the page stops growing.
  async function autoScrollToLoadAll(maxSteps = 40) {
    let lastHeight = 0;
    for (let i = 0; i < maxSteps; i++) {
      window.scrollTo(0, document.body.scrollHeight);
      await new Promise(r => setTimeout(r, 900));
      const height = document.body.scrollHeight;
      if (height === lastHeight) break;
      lastHeight = height;
    }
  }

  function setStatus(text) {
    const el = document.getElementById('lr-status');
    if (el) el.textContent = text;
  }

  function decorateCard(card, isMatch, messaged, key) {
    const container = card.container;
    if (!container) return;

    let wrap = container.querySelector('.lr-badge-wrap');
    if (!isMatch) {
      if (wrap) wrap.remove();
      return;
    }

    if (!wrap) {
      wrap = document.createElement('span');
      wrap.className = 'lr-badge-wrap';
      wrap.innerHTML = `
        <span class="lr-badge">🎯 match</span>
        <button type="button" class="lr-mark-btn"></button>
      `;
      wrap.querySelector('.lr-mark-btn').addEventListener('click', async e => {
        e.preventDefault();
        e.stopPropagation();
        const people = await LR_STORAGE.getPeople();
        if (!people[key]) return;
        people[key].messaged = !people[key].messaged;
        people[key].dateMessaged = people[key].messaged ? Date.now() : null;
        await LR_STORAGE.savePeople(people);
        wrap.dataset.messaged = String(people[key].messaged);
        e.target.textContent = people[key].messaged ? '✓ Contacted' : 'Mark contacted';
        applyFilters();
      });
      container.appendChild(wrap);
    }

    wrap.dataset.match = 'true';
    wrap.dataset.messaged = String(!!messaged);
    wrap.querySelector('.lr-mark-btn').textContent = messaged ? '✓ Contacted' : 'Mark contacted';
  }

  function applyFilters() {
    const onlyMatches = document.getElementById('lr-only-matches')?.checked;
    const hideContacted = document.getElementById('lr-hide-contacted')?.checked;
    const anchors = document.querySelectorAll('main a[href*="/in/"]');
    anchors.forEach(a => {
      const container = a.closest('li') || a.closest('[class*="card"]') || a.parentElement;
      if (!container) return;
      const wrap = container.querySelector('.lr-badge-wrap');
      const isMatch = wrap?.dataset.match === 'true';
      const isMessaged = wrap?.dataset.messaged === 'true';
      let hide = false;
      if (onlyMatches && !isMatch) hide = true;
      if (hideContacted && isMessaged) hide = true;
      container.style.display = hide ? 'none' : '';
    });
  }

  async function runScan({ autoScroll } = {}) {
    setStatus('Scanning…');
    if (autoScroll) await autoScrollToLoadAll();

    const settings = await LR_STORAGE.getSettings();
    const people = await LR_STORAGE.getPeople();
    const cards = LR_DOM.collectProfileCards('main');
    const now = Date.now();
    let matched = 0;

    for (const card of cards) {
      if (!card.profileUrl) continue;
      const key = LR_STORAGE.keyFor(card.profileUrl);
      const existing = people[key] || {};
      const isMatch = LR_MATCH.matchesKeywords(`${card.name} ${card.headline}`, settings.keywords);

      people[key] = {
        ...existing,
        profileUrl: existing.profileUrl || card.profileUrl,
        name: card.name || existing.name,
        headline: card.headline || existing.headline,
        matchedKeyword: isMatch,
        status: 'connected',
        dateConnected: existing.dateConnected || now,
        messaged: existing.messaged ?? false,
        source: existing.source || 'connections',
        firstSeenAt: existing.firstSeenAt || now,
        updatedAt: now
      };
      if (isMatch) matched++;
      decorateCard(card, isMatch, people[key].messaged, key);
    }

    await LR_STORAGE.savePeople(people);
    setStatus(`Scanned ${cards.length} connections, ${matched} match your filter.`);
    applyFilters();
  }

  injectPanel();
  runScan({ autoScroll: false }); // light pass over what's already rendered
})();
