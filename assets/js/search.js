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
  const u=new URL(location.href);
  if(input.value.trim())u.searchParams.set('q',input.value.trim());else u.searchParams.delete('q');
  if(category==='all')u.searchParams.delete('category');else u.searchParams.set('category',category);
  history.replaceState(null,'',u);
  const matches = byQuery(input.value);
  const found = items.filter(item => (category === 'all' || item.category === category) && matches(item.indexed));
  count.textContent = (found.length ? '找到 ' + found.length + ' 条相关资源' : '没有匹配的资源') +
    (incomplete ? '，部分索引加载失败，可刷新重试。' : '');
  results.replaceChildren();
  if(!found.length) {
    const reset=document.createElement('button');
    reset.className='filter-chip';reset.textContent='清空条件，查看全部';
    reset.onclick=()=>{input.value='';filters.querySelector('[data-category="all"]').click();input.focus()};
    results.append(reset);
  }

  for (const item of found) {
    const card = document.createElement('a');
    const meta = document.createElement('span');
    const title = document.createElement('h3');
    const description = document.createElement('p');
    card.className = 'search-result';
    card.href = /^https?:\/\//i.test(item.url) ? item.url : '../' + item.url.replace(/^\/+/, '');
    meta.className = 'resource-meta';
    meta.textContent = [item.category_label || item.category, item.market].filter(Boolean).join(' · ');
    const term=input.value.trim();
    const i=term?item.title.toLowerCase().indexOf(term.toLowerCase()):-1;
    if(i<0)title.textContent=item.title;
    else {
      const mark=document.createElement('mark');mark.textContent=item.title.slice(i,i+term.length);
      title.append(item.title.slice(0,i),mark,item.title.slice(i+term.length));
    }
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
try {
  await import('../../data/sea-starter.js');
  for (const r of window.seaStarterResources) {
    items.push({title:r.title,description:r.intro,category:'knowledge',
      category_label:'东南亚从 0 到 1 · '+r.group,market:r.market,
      url:'knowledge/sea-starter/#'+r.id,
      indexed:indexText('TikTok Shop 东南亚从 0 到 1 东南亚开店 0-1 商家一本通',r.group,r.title,r.intro,r.tip,r.market)});
  }
} catch { incomplete = true; }
for(const [book,title,url] of [["新手学习路线","认知入局｜先想清楚再动手","knowledge/roadmap/#phase-1"],["新手学习路线","选市场","knowledge/roadmap/#phase-2"],["新手学习路线","选品与测品","knowledge/roadmap/#phase-3"],["新手学习路线","起号与账号环境","knowledge/roadmap/#phase-4"],["新手学习路线","把货卖出去｜达人、直播与投放","knowledge/roadmap/#phase-5"],["GMV Max 投放手册","ROI 设置与放量策略","knowledge/gmv-max-playbook/#roi"],["GMV Max 投放手册","预算设置与流速控制","knowledge/gmv-max-playbook/#budget"],["GMV Max 投放手册","人群模型与流量理解","knowledge/gmv-max-playbook/#audience"],["GMV Max 投放手册","素材数量、质量与优化","knowledge/gmv-max-playbook/#creative"],["GMV Max 投放手册","Product GMV Max 投放思路与实战技巧","knowledge/gmv-max-playbook/#product"],["GMV Max 投放手册","素材来源、授权与账号权限","knowledge/gmv-max-playbook/#workflow"],["GMV Max 投放手册","常见问题与排查","knowledge/gmv-max-playbook/#faq"],["GMV Max 投放手册","GMV Max 投放流程","knowledge/gmv-max-playbook/#flow"]]) {
  items.push({title,category:'knowledge',category_label:book,description:'打开「'+book+'」对应章节',url,indexed:indexText(book,title)});
}
// Hide category filters that have no published results.
for (const button of filters.querySelectorAll('[data-category]')) {
  const key = button.dataset.category;
  if (key !== 'all' && !items.some(item => item.category === key)) button.hidden = true;
}
const requested=new URLSearchParams(location.search).get('category');
const current=[...filters.querySelectorAll('button')].find(b=>b.dataset.category===requested&&!b.hidden);
if(current)current.click();else render();