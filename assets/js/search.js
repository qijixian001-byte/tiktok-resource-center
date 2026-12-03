import {articleSearchText, byQuery, fetchJson, indexText, loadHandbook, readerLink, summary} from './handbook-data.js';

const input = document.getElementById('search-input');
const form = document.getElementById('search-form');
const results = document.getElementById('results');
const count = document.getElementById('result-count');
const filters = document.getElementById('filters');
let items = [];
let category = 'all';
let incomplete = false;
input.value = new URLSearchParams(location.search).get('q') || '';
count.setAttribute('role', 'status');

function render() {
  const matches = byQuery(input.value);
  const found = items.filter(item => (category === 'all' || item.category === category) && matches(item.indexed));
  count.textContent = (found.length ? '找到 ' + found.length + ' 条相关资源' : '没有匹配的资源') +
    (incomplete ? '，部分索引加载失败，可刷新重试。' : '');
  results.replaceChildren();

  for (const item of found) {
    const card = document.createElement('a');
    const meta = document.createElement('span');
    const title = document.createElement('h3');
    const description = document.createElement('p');
    card.className = 'search-result';
    card.href = /^https?:\/\//i.test(item.url) ? item.url : '../' + item.url.replace(/^\/+/, '');
    meta.className = 'resource-meta';
    meta.textContent = [item.category_label || item.category, item.market].filter(Boolean).join(' · ');
    title.textContent = item.title;
    description.textContent = item.description || '';
    card.append(meta, title, description);
    results.append(card);
  }
}

form.addEventListener('submit', event => {
  event.preventDefault();
  const url = new URL(location.href);
  if (input.value.trim()) url.searchParams.set('q', input.value.trim());
  else url.searchParams.delete('q');
  history.replaceState({}, '', url);
  render();
});
filters.addEventListener('click', event => {
  const button = event.target.closest('[data-category]');
  if (!button) return;
  category = button.dataset.category;
  for (const filter of filters.querySelectorAll('button')) filter.classList.toggle('active', filter === button);
  render();
});
input.addEventListener('input', render);

const [resources, handbook] = await Promise.allSettled([fetchJson('../data/resources.json'), loadHandbook()]);
incomplete = resources.status !== 'fulfilled' || handbook.status !== 'fulfilled';
if (resources.status === 'fulfilled') {
  items.push(...resources.value.resources.filter(item => item.status === 'published').map(item => ({
    ...item, indexed: indexText(item.title, item.description, item.tags, item.market)
  })));
}
if (handbook.status === 'fulfilled') {
  const book = handbook.value;
  const topics = new Map(book.topics.map(topic => [topic.id, topic]));
  items.push(...book.articles.map(article => {
    const topic = topics.get(article.topic);
    return {
      title: article.title,
      description: summary(article),
      market: article.author,
      category: 'knowledge',
      category_label: '跨境实战手册 · ' + topic.title,
      url: readerLink(article.id),
      indexed: articleSearchText(article, topic, book.title)
    };
  }));
}
// Hide category filters that have no published results.
for (const button of filters.querySelectorAll('[data-category]')) {
  const key = button.dataset.category;
  if (key !== 'all' && !items.some(item => item.category === key)) button.hidden = true;
}
render();
