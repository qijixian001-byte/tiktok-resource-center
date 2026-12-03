const manifestUrl = new URL('../../knowledge/handbook/manifest.json', import.meta.url);

export async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json();
}

export function loadHandbook() {
  return fetchJson(manifestUrl);
}

export function readerLink(id) {
  return 'knowledge/handbook/read/?p=' + encodeURIComponent(id);
}

export function pageRange([start, end]) {
  return start === end ? String(start) : start + '–' + end;
}

export function summary(article) {
  return article.sections[0].blocks[0].text;
}

function normalize(value) {
  return value.normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
}

export function indexText(...fields) {
  return normalize(fields.flat(Infinity).filter(Boolean).join(' '));
}

export function byQuery(query) {
  const terms = query.trim().split(/\s+/).map(normalize).filter(Boolean);
  return indexed => terms.every(term => indexed.includes(term));
}

export function articleSearchText(article, topic, source) {
  const body = article.sections.map(section => [
    section.title, section.blocks.map(block => block.text || block.items)
  ]);
  return indexText(article.title, article.author, topic.title, source, article.tags, body);
}
