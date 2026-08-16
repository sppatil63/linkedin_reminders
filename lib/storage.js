// Shared chrome.storage.local helpers for the people/contact database.
// Loaded as a classic script before the page-specific content script.
(function () {
  const PEOPLE_KEY = 'aixbio_people';
  const SETTINGS_KEY = 'aixbio_settings';

  const DEFAULT_SETTINGS = {
    keywords: window.__aixbio.DEFAULT_KEYWORDS,
    notifyEveryHours: 24,
    badgeEnabled: true,
    lastNotifiedAt: 0
  };

  // Statuses ranked so automated re-scans never downgrade progress you've
  // already made (e.g. a page re-scan won't turn "messaged" back into
  // "accepted_unmessaged").
  const STATUS_RANK = {
    suggested: 0,
    pending_sent: 1,
    connection_new: 2,
    accepted_unmessaged: 3,
    messaged: 4,
    contacted: 4,
    ignored: 5
  };

  async function getSettings() {
    const res = await chrome.storage.local.get(SETTINGS_KEY);
    return Object.assign({}, DEFAULT_SETTINGS, res[SETTINGS_KEY] || {});
  }

  async function saveSettings(partial) {
    const current = await getSettings();
    const merged = Object.assign({}, current, partial);
    await chrome.storage.local.set({ [SETTINGS_KEY]: merged });
    return merged;
  }

  async function getPeople() {
    const res = await chrome.storage.local.get(PEOPLE_KEY);
    return res[PEOPLE_KEY] || {};
  }

  async function savePeople(people) {
    await chrome.storage.local.set({ [PEOPLE_KEY]: people });
  }

  function keyFor(profileUrl) {
    try {
      const u = new URL(profileUrl, 'https://www.linkedin.com');
      const parts = u.pathname.split('/').filter(Boolean); // ['in', 'slug']
      if (parts[0] === 'in' && parts[1]) return decodeURIComponent(parts[1]).toLowerCase();
    } catch (e) {
      // fall through
    }
    return profileUrl;
  }

  // Merge a freshly-scraped record into storage without ever losing manual
  // progress (a "messaged" person stays "messaged" even if a stale card is
  // re-scraped as "pending").
  async function upsertPerson(partial) {
    const people = await getPeople();
    const key = keyFor(partial.profileUrl);
    const existing = people[key];

    const tags = Array.from(new Set([...(existing?.tags || []), ...(partial.tags || [])]));

    let status = partial.status;
    if (existing?.status && STATUS_RANK[existing.status] >= (STATUS_RANK[status] ?? 0)) {
      status = existing.status;
    }

    const merged = Object.assign(
      { key, firstSeenAt: Date.now() },
      existing || {},
      partial,
      { tags, status, updatedAt: Date.now() }
    );

    people[key] = merged;
    await savePeople(people);
    return merged;
  }

  async function setPersonStatus(key, status, extra) {
    const people = await getPeople();
    if (!people[key]) return null;
    people[key] = Object.assign({}, people[key], extra || {}, { status, updatedAt: Date.now() });
    await savePeople(people);
    return people[key];
  }

  window.__aixbioStorage = {
    PEOPLE_KEY,
    SETTINGS_KEY,
    getSettings,
    saveSettings,
    getPeople,
    savePeople,
    upsertPerson,
    setPersonStatus,
    keyFor
  };
})();
