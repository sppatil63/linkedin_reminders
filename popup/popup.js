(async function () {
  const { LR_STORAGE } = self;

  document.getElementById('open-options').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });

  function timeAgo(ts) {
    if (!ts) return '';
    const days = Math.floor((Date.now() - ts) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return '1 day ago';
    return `${days} days ago`;
  }

  function renderRow({ name, headline, profileUrl, dateLabel, actionsHtml }) {
    const li = document.createElement('li');
    li.className = 'person-row';
    li.innerHTML = `
      <span class="name">${name || 'Unknown'}</span>
      <span class="headline">${headline || ''}</span>
      <span class="headline">${dateLabel || ''}</span>
      <span class="actions">
        <a href="${profileUrl}" target="_blank" rel="noopener">View profile</a>
        ${actionsHtml}
      </span>
    `;
    return li;
  }

  async function toggleMessaged(key) {
    const people = await LR_STORAGE.getPeople();
    if (!people[key]) return;
    people[key].messaged = true;
    people[key].dateMessaged = Date.now();
    await LR_STORAGE.savePeople(people);
    await render();
  }

  async function dismissSuggestion(key) {
    const people = await LR_STORAGE.getPeople();
    if (!people[key]) return;
    people[key].dismissed = true;
    await LR_STORAGE.savePeople(people);
    await render();
  }

  async function render() {
    const settings = await LR_STORAGE.getSettings();
    document.getElementById('keyword-summary').textContent = settings.keywords.length
      ? `Matching: ${settings.keywords.join(', ')}`
      : 'No keywords set — open Settings to add some.';

    const people = await LR_STORAGE.getPeople();
    const entries = Object.entries(people);

    const toMessage = entries
      .filter(([, p]) => p.status === 'connected' && p.matchedKeyword && !p.messaged)
      .sort((a, b) => (b[1].dateConnected || 0) - (a[1].dateConnected || 0));

    const suggestions = entries
      .filter(([, p]) => p.status === 'suggested' && p.matchedKeyword && !p.dismissed)
      .sort((a, b) => (b[1].updatedAt || 0) - (a[1].updatedAt || 0));

    const toMessageList = document.getElementById('to-message-list');
    toMessageList.innerHTML = '';
    document.getElementById('to-message-empty').hidden = toMessage.length > 0;
    for (const [key, p] of toMessage) {
      const row = renderRow({
        name: p.name,
        headline: p.headline,
        profileUrl: p.profileUrl,
        dateLabel: `Connected ${timeAgo(p.dateConnected)}`,
        actionsHtml: `<button class="primary" data-key="${key}" data-action="messaged">Mark contacted</button>`
      });
      toMessageList.appendChild(row);
    }

    const suggestionsList = document.getElementById('suggestions-list');
    suggestionsList.innerHTML = '';
    document.getElementById('suggestions-empty').hidden = suggestions.length > 0;
    for (const [key, p] of suggestions) {
      const row = renderRow({
        name: p.name,
        headline: p.headline,
        profileUrl: p.profileUrl,
        dateLabel: `Seen ${timeAgo(p.firstSeenAt)}`,
        actionsHtml: `<button data-key="${key}" data-action="dismiss">Dismiss</button>`
      });
      suggestionsList.appendChild(row);
    }

    document.querySelectorAll('button[data-action="messaged"]').forEach(btn => {
      btn.addEventListener('click', () => toggleMessaged(btn.dataset.key));
    });
    document.querySelectorAll('button[data-action="dismiss"]').forEach(btn => {
      btn.addEventListener('click', () => dismissSuggestion(btn.dataset.key));
    });
  }

  render();
})();
