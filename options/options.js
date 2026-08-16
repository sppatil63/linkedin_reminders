(async function () {
  const { LR_STORAGE, LR_MATCH } = self;

  const keywordsEl = document.getElementById('keywords');
  const intervalEl = document.getElementById('interval');
  const notificationsEl = document.getElementById('notifications');
  const saveStatusEl = document.getElementById('save-status');

  async function load() {
    const settings = await LR_STORAGE.getSettings();
    keywordsEl.value = settings.keywords.join('\n');
    intervalEl.value = settings.reminderIntervalMinutes;
    notificationsEl.checked = settings.notificationsEnabled;
  }

  async function save() {
    const settings = {
      keywords: LR_MATCH.parseKeywordsInput(keywordsEl.value),
      reminderIntervalMinutes: Math.max(15, Number(intervalEl.value) || 120),
      notificationsEnabled: notificationsEl.checked
    };
    await LR_STORAGE.saveSettings(settings);
    saveStatusEl.textContent = 'Saved.';
    setTimeout(() => (saveStatusEl.textContent = ''), 2000);
  }

  document.getElementById('save').addEventListener('click', save);

  document.getElementById('clear-data').addEventListener('click', async () => {
    if (!confirm('Remove all tracked people? Settings are kept.')) return;
    await LR_STORAGE.clearAll();
    alert('Cleared.');
  });

  load();
})();
