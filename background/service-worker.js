// MV3 service worker: no DOM access, so this duplicates the small bits of
// storage logic it needs rather than importing the content-script libs.
const PEOPLE_KEY = 'aixbio_people';
const SETTINGS_KEY = 'aixbio_settings';
const ALARM_NAME = 'aixbio-periodic-check';

const DEFAULT_SETTINGS = {
  keywords: [], // content scripts fall back to their own defaults; this is only used here for notifyEveryHours/badge
  notifyEveryHours: 24,
  badgeEnabled: true,
  lastNotifiedAt: 0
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

function countUnmessaged(people) {
  const now = Date.now();
  return Object.values(people).filter((p) => {
    if (p.status !== 'accepted_unmessaged') return false;
    if (p.snoozedUntil && p.snoozedUntil > now) return false;
    return true;
  }).length;
}

async function refreshBadge() {
  const settings = await getSettings();
  const people = await getPeople();
  const count = countUnmessaged(people);

  if (!settings.badgeEnabled || count === 0) {
    await chrome.action.setBadgeText({ text: '' });
    return count;
  }
  await chrome.action.setBadgeText({ text: String(count) });
  await chrome.action.setBadgeBackgroundColor({ color: '#0a66c2' });
  return count;
}

async function maybeNotify() {
  const settings = await getSettings();
  const people = await getPeople();
  const count = countUnmessaged(people);
  if (count === 0) return;

  const hoursSinceLast = (Date.now() - (settings.lastNotifiedAt || 0)) / (1000 * 60 * 60);
  if (hoursSinceLast < settings.notifyEveryHours) return;

  chrome.notifications.create(`aixbio-reminder-${Date.now()}`, {
    type: 'basic',
    iconUrl: chrome.runtime.getURL('icons/icon128.png'),
    title: 'AIxBio LinkedIn Reminders',
    message:
      count === 1
        ? 'You have 1 accepted connection you haven’t messaged yet.'
        : `You have ${count} accepted connections you haven’t messaged yet.`,
    priority: 1
  });

  await saveSettings({ lastNotifiedAt: Date.now() });
}

chrome.runtime.onInstalled.addListener(async () => {
  await saveSettings({});
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 60 });
  await refreshBadge();
});

chrome.runtime.onStartup.addListener(async () => {
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: 60 });
  await refreshBadge();
});

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name !== ALARM_NAME) return;
  refreshBadge();
  maybeNotify();
});

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[PEOPLE_KEY]) {
    refreshBadge();
  }
});

// Let the popup ask for an immediate recount (e.g. right after it mutates
// storage) without waiting for the storage.onChanged listener to settle.
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === 'aixbio:refresh-badge') {
    refreshBadge().then((count) => sendResponse({ count }));
    return true; // keep the message channel open for the async response
  }
});
