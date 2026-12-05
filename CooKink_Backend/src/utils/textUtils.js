const extractHashtags = (text = '') => {
  if (typeof text !== 'string' || !text) return [];
  const matches = text.match(/#[\p{L}\p{N}_]+/gu);
  if (!matches) return [];

  const tags = matches.map((tag) => tag.slice(1).trim().toLowerCase());
  return Array.from(new Set(tags));
};

module.exports = {
  extractHashtags,
};
