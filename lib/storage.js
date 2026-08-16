// Thin promise wrapper around chrome.storage.local plus the "people" record
// helpers shared by every content script, the popup, and the background worker.
self.LR_STORAGE = (() => {
  const { STORAGE_KEYS, DEFAULT_SETTINGS } = self.LR_CONST;

  function get(keys) {
    return new Promise(resolve => chrome.storage.local.get(keys, resolve));
  }

  function set(items) {
    return new Promise(resolve => chrome.storage.local.set(items, resolve));
  }

  async function getSettings() {
    const res = await get(STORAGE_KEYS.SETTINGS);
    return { ...DEFAULT_SETTINGS, ...(res[STORAGE_KEYS.SETTINGS] || {}) };
  }

  async function saveSettings(settings) {
    await set({ [STORAGE_KEYS.SETTINGS]: settings });
  }

  async function getPeople() {
    const res = await get(STORAGE_KEYS.PEOPLE);
    return res[STORAGE_KEYS.PEOPLE] || {};
  }

  async function savePeople(people) {
    await set({ [STORAGE_KEYS.PEOPLE]: people });
  }

  // Profile URLs are the natural unique key: linkedin.com/in/<slug>/...
  function keyFor(profileUrl) {
    try {
      const u = new URL(profileUrl);
      const parts = u.pathname.split('/').filter(Boolean);
      const idx = parts.indexOf('in');
      return idx >= 0 && parts[idx + 1] ? parts[idx + 1] : u.pathname;
    } catch {
      return profileUrl;
    }
  }

  async function upsertPerson(partial) {
    const people = await getPeople();
    const key = keyFor(partial.profileUrl);
    const existing = people[key] || {};
    const now = Date.now();
    people[key] = {
      ...existing,
      ...partial,
      profileUrl: existing.profileUrl || partial.profileUrl,
      firstSeenAt: existing.firstSeenAt || now,
      updatedAt: now
    };
    await savePeople(people);
    return people[key];
  }

  async function clearAll() {
    await set({ [STORAGE_KEYS.PEOPLE]: {} });
  }

  return { getSettings, saveSettings, getPeople, savePeople, upsertPerson, keyFor, clearAll };
})();
