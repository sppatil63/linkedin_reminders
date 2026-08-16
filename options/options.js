(async function () {
  const { getSettings, saveSettings, savePeople } = window.__aixbioStorage;

  const keywordsEl = document.getElementById('keywords');
  const notifyEveryHoursEl = document.getElementById('notifyEveryHours');
  const badgeEnabledEl = document.getElementById('badgeEnabled');
  const statusEl = document.getElementById('status');

  async function load() {
    const settings = await getSettings();
    keywordsEl.value = settings.keywords.join('\n');
    notifyEveryHoursEl.value = settings.notifyEveryHours;
    badgeEnabledEl.checked = settings.badgeEnabled;
  }

  document.getElementById('save').addEventListener('click', async () => {
    const keywords = keywordsEl.value
      .split('\n')
      .map((k) => k.trim())
      .filter(Boolean);

    await saveSettings({
      keywords,
      notifyEveryHours: Math.max(1, Number(notifyEveryHoursEl.value) || 24),
      badgeEnabled: badgeEnabledEl.checked
    });

    statusEl.textContent = 'Saved.';
    setTimeout(() => (statusEl.textContent = ''), 2000);
  });

  document.getElementById('clearData').addEventListener('click', async () => {
    if (!confirm('Clear all tracked people? This cannot be undone.')) return;
    await savePeople({});
    chrome.runtime.sendMessage({ type: 'aixbio:refresh-badge' });
    statusEl.textContent = 'Cleared.';
    setTimeout(() => (statusEl.textContent = ''), 2000);
  });

  await load();
})();
