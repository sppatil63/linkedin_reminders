importScripts('lib/constants.js', 'lib/matcher.js', 'lib/storage.js');

const ALARM_NAME = 'lr-reminder-check';

async function getPendingOutreach() {
  const people = await self.LR_STORAGE.getPeople();
  return Object.values(people).filter(
    p => p.status === 'connected' && p.matchedKeyword && !p.messaged
  );
}

async function refreshBadge() {
  const pending = await getPendingOutreach();
  const text = pending.length ? String(pending.length) : '';
  await chrome.action.setBadgeText({ text });
  await chrome.action.setBadgeBackgroundColor({ color: '#0a66c2' });
}

async function maybeNotify() {
  const settings = await self.LR_STORAGE.getSettings();
  if (!settings.notificationsEnabled) return;

  const pending = await getPendingOutreach();
  if (!pending.length) return;

  const names = pending.slice(0, 3).map(p => p.name || 'a connection').join(', ');
  const more = pending.length > 3 ? ` and ${pending.length - 3} more` : '';
  chrome.notifications.create(`lr-reminder-${Date.now()}`, {
    type: 'basic',
    iconUrl: 'icons/icon128.png',
    title: 'LinkedIn: people to message',
    message: `You haven't messaged ${names}${more} since they connected.`,
    priority: 1
  });
}

async function ensureAlarm() {
  const settings = await self.LR_STORAGE.getSettings();
  chrome.alarms.create(ALARM_NAME, { periodInMinutes: settings.reminderIntervalMinutes });
}

chrome.runtime.onInstalled.addListener(async () => {
  await ensureAlarm();
  await refreshBadge();
});

chrome.runtime.onStartup.addListener(refreshBadge);

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[self.LR_CONST.STORAGE_KEYS.PEOPLE]) {
    refreshBadge();
  }
  if (area === 'local' && changes[self.LR_CONST.STORAGE_KEYS.SETTINGS]) {
    ensureAlarm();
  }
});

chrome.alarms.onAlarm.addListener(async alarm => {
  if (alarm.name !== ALARM_NAME) return;
  await refreshBadge();
  await maybeNotify();
});
