// Runs on linkedin.com/in/<slug>
// Read-only: never clicks LinkedIn's own Connect/Message buttons for you.
// Two things happen here:
//  1. If this profile matches your AIxBio keywords and isn't tracked yet,
//     it gets added as a "suggested" contact.
//  2. If this profile is someone who accepted your invite but you haven't
//     messaged yet, a small on-page reminder banner appears with a
//     "mark as messaged" / "snooze" action.
(async function () {
  const { getSettings, upsertPerson, getPeople, keyFor, setPersonStatus } = window.__aixbioStorage;
  const { matchesKeywords } = window.__aixbio;

  function getProfileText() {
    const name = (document.querySelector('h1') || {}).textContent || '';
    const main = document.querySelector('main') || document.body;
    return {
      name: name.trim(),
      text: (main.textContent || '').replace(/\s+/g, ' ').trim()
    };
  }

  function profileUrl() {
    return location.href.split('?')[0];
  }

  function renderReminderBanner(person, key) {
    if (document.getElementById('aixbio-reminder-banner')) return;
    if (person.snoozedUntil && person.snoozedUntil > Date.now()) return;

    const banner = document.createElement('div');
    banner.id = 'aixbio-reminder-banner';
    banner.className = 'aixbio-banner';
    banner.innerHTML = `
      <button class="aixbio-close" title="Dismiss for now">✕</button>
      <strong>👋 Message ${person.name || 'this connection'}</strong>
      They accepted your invite — you haven't sent a first message yet.
      <div class="aixbio-actions">
        <button class="aixbio-primary" data-action="messaged">Mark as messaged</button>
        <button class="aixbio-secondary" data-action="snooze">Snooze 3 days</button>
      </div>
    `;
    document.body.appendChild(banner);

    banner.querySelector('[data-action="messaged"]').addEventListener('click', async () => {
      await setPersonStatus(key, 'messaged', { messagedAt: Date.now() });
      banner.remove();
    });
    banner.querySelector('[data-action="snooze"]').addEventListener('click', async () => {
      await setPersonStatus(key, 'accepted_unmessaged', {
        snoozedUntil: Date.now() + 3 * 24 * 60 * 60 * 1000
      });
      banner.remove();
    });
    banner.querySelector('.aixbio-close').addEventListener('click', () => banner.remove());
  }

  async function run() {
    const settings = await getSettings();
    const { name, text } = getProfileText();
    if (!name) return;

    const url = profileUrl();
    const key = keyFor(url);
    const people = await getPeople();
    const existing = people[key];

    if (matchesKeywords(text, settings.keywords)) {
      await upsertPerson({
        profileUrl: url,
        name,
        lastCardText: text.slice(0, 500),
        tags: ['aixbio'],
        relation: existing ? existing.relation : 'suggested',
        status: existing ? undefined : 'suggested'
      });
    }

    if (existing && existing.status === 'accepted_unmessaged') {
      renderReminderBanner(existing, key);
    }
  }

  run();

  // LinkedIn navigates between profiles without a full page load, so watch
  // for URL changes and clear any stale banner from the previous profile.
  window.__aixbioScrape.watchUrlChange(() => {
    const stale = document.getElementById('aixbio-reminder-banner');
    if (stale) stale.remove();
    run();
  });
})();
