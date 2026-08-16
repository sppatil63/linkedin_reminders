self.LR_MATCH = {
  matchesKeywords(text, keywords) {
    if (!text || !keywords || !keywords.length) return false;
    const lower = text.toLowerCase();
    return keywords.some(k => k && lower.includes(String(k).trim().toLowerCase()));
  },

  parseKeywordsInput(raw) {
    return String(raw || '')
      .split(/[\n,]/)
      .map(s => s.trim())
      .filter(Boolean);
  }
};
