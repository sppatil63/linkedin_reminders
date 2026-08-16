(async function () {
  const { getPeople, setPersonStatus } = window.__aixbioStorage;

  const TABS = {
    toMessage: {
      label: 'To Message',
      empty: "No pending reminders. People who accept your connection requests will show up here until you message them.",
      filter: (p) => p.status === 'accepted_unmessaged' && !isSnoozed(p),
      actions: ['messaged', 'snooze', 'ignore']
    },
    untapped: {
      label: 'Untapped',
      empty: "No untapped AIxBio connections found yet. Visit your LinkedIn Connections page so the extension can scan it.",
      filter: (p) =>
        p.relation === 'connection' &&
        (p.tags || []).includes('aixbio') &&
        !['messaged', 'contacted', 'ignored'].includes(p.status),
      actions: ['messaged', 'ignore']
    },
    suggestions: {
      label: 'Suggestions',
      empty: "No AIxBio suggestions yet. Browse My Network > People You May Know, or matching profiles, to populate this.",
      filter: (p) => p.relation === 'suggested' && p.status === 'suggested',
      actions: ['ignore']
    },
    pending: {
      label: 'Pending',
      empty: "No pending sent invitations tracked yet. Visit your Sent Invitations page on LinkedIn.",
      filter: (p) => p.status === 'pending_sent',
      actions: ['ignore']
    }
  };

  function isSnoozed(p) {
    return p.snoozedUntil && p.snoozedUntil > Date.now();
  }

  const contentEl = document.getElementById('content');
  const emptyEl = document.getElementById('emptyState');
  const rowTemplate = document.getElementById('rowTemplate');
  const tabsEl = document.getElementById('tabs');

  let activeTab = 'toMessage';
  let allPeople = {};

  async function refresh() {
    allPeople = await getPeople();
    updateCounts();
    render();
  }

  function updateCounts() {
    const values = Object.values(allPeople);
    Object.entries(TABS).forEach(([key, cfg]) => {
      const count = values.filter(cfg.filter).length;
      const btn = tabsEl.querySelector(`[data-tab="${key}"]`);
      btn.textContent = `${cfg.label} `;
      const span = document.createElement('span');
      span.className = 'count';
      span.textContent = `(${count})`;
      btn.appendChild(span);
    });
  }

  function render() {
    const cfg = TABS[activeTab];
    const people = Object.values(allPeople)
      .filter(cfg.filter)
      .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));

    contentEl.innerHTML = '';

    if (people.length === 0) {
      emptyEl.hidden = false;
      emptyEl.textContent = cfg.empty;
      return;
    }
    emptyEl.hidden = true;

    for (const person of people) {
      contentEl.appendChild(renderRow(person, cfg.actions));
    }
  }

  function renderRow(person, actionKeys) {
    const node = rowTemplate.content.cloneNode(true);
    const nameEl = node.querySelector('.row-name');
    const tagEl = node.querySelector('.row-tag');
    const snippetEl = node.querySelector('.row-snippet');
    const actionsEl = node.querySelector('.row-actions');

    nameEl.textContent = person.name || 'Unknown';
    nameEl.href = `https://www.linkedin.com/in/${encodeURIComponent(person.key)}/`;

    if ((person.tags || []).includes('aixbio')) {
      tagEl.hidden = false;
    }

    snippetEl.textContent = (person.lastCardText || '').slice(0, 140);

    actionKeys.forEach((actionKey) => actionsEl.appendChild(buildActionButton(person, actionKey)));

    return node;
  }

  function buildActionButton(person, actionKey) {
    const btn = document.createElement('button');
    if (actionKey === 'messaged') {
      btn.textContent = 'Mark messaged';
      btn.className = 'primary';
      btn.addEventListener('click', () => applyAction(person.key, 'messaged', { messagedAt: Date.now() }));
    } else if (actionKey === 'snooze') {
      btn.textContent = 'Snooze 3d';
      btn.addEventListener('click', () =>
        applyAction(person.key, person.status, { snoozedUntil: Date.now() + 3 * 24 * 60 * 60 * 1000 })
      );
    } else if (actionKey === 'ignore') {
      btn.textContent = 'Ignore';
      btn.addEventListener('click', () => applyAction(person.key, 'ignored', {}));
    }
    return btn;
  }

  async function applyAction(key, status, extra) {
    await setPersonStatus(key, status, extra);
    chrome.runtime.sendMessage({ type: 'aixbio:refresh-badge' });
    await refresh();
  }

  tabsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.tab');
    if (!btn) return;
    activeTab = btn.dataset.tab;
    tabsEl.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b === btn));
    render();
  });

  document.getElementById('openOptions').addEventListener('click', () => {
    chrome.runtime.openOptionsPage();
  });

  await refresh();
})();
