// Shared across background, popup, options, and content-script contexts (all have `self`).
self.LR_CONST = {
  STORAGE_KEYS: {
    SETTINGS: 'lr_settings',
    PEOPLE: 'lr_people'
  },
  DEFAULT_SETTINGS: {
    // Substrings matched case-insensitively against a person's name + headline/company.
    // "aixbio" is just the starting example — edit this list from the extension's Options page.
    keywords: ['aixbio'],
    reminderIntervalMinutes: 120,
    notificationsEnabled: true
  }
};
