import {articleSearchText, byQuery, loadHandbook, pageRange, readerLink} from './handbook-data.js';

function element(tag, label, className) {
  const node = document.createElement(tag);
  if (label) node.textContent = label;
  if (className) node.className = className;
  return node;
}

function link(label, href, className) {
  const node = element('a', label, className);
  node.href = href;
  return node;
}

function showFragment() {
  const id = location.hash.slice(1);
  if (id) document.getElementById(id)?.scrollIntoView();
}

function showDirectory(book) {
  const query = document.getElementById('kb-query');
  const nav = document.getElementById('kb-topics');
  const directory = document.getElementById('kb-directory');
  const status = document.getElementById('kb-status');
  const groups = book.topics.map(topic => {
    const group = element('section', '', 'kb-group');
    group.id = 'topic-' + topic.id;
    group.append(element('h2', topic.title));
    const articles = book.articles.filter(article => article.topic === topic.id);
    const jump = link(topic.title, '#' + group.id);
    jump.append(element('small', articles.length + ' 篇'));
    nav.append(jump);
    const rows = articles.map(article => {
      const row = element('div', '', 'kb-row');
      row.id = 'article-' + article.id;
      const title = element('h3');
      title.append(link(article.title, '../../' + readerLink(article.id)));
      row.append(title, element('span', article.author + ' · 原书 P.' + pageRange(article.printPages), 'kb-meta'));
      group.append(row);
      return {row, indexed: articleSearchText(article, topic, book.title)};
    });
    directory.append(group);
    return {group, jump, rows};
  });

  function filter() {
    const matches = byQuery(query.value);
    let found = 0;
    for (const {group, jump, rows} of groups) {
      let visible = 0;
      for (const {row, indexed} of rows) {
        row.hidden = !matches(indexed);
        if (!row.hidden) visible++;
      }
      group.hidden = jump.hidden = visible === 0;
      found += visible;
    }
    status.textContent = found ? '共 ' + found + ' 篇文章' : '没有匹配的文章';
  }

  query.disabled = false;
  query.value = new URLSearchParams(location.search).get('q') || '';
  query.addEventListener('input', filter);
  filter();
  showFragment();
}

function trackProgress(article, articleId) {
  const progress = document.getElementById('kb-progress');
  const resume = document.getElementById('kb-resume');
  const key = 'handbook-progress-' + articleId;
  try {
    const saved = Number(localStorage.getItem(key));
    if (saved > 2 && saved < 98 && !location.hash) {
      resume.hidden = false;
      resume.addEventListener('click', () => {
        window.scrollTo(0, article.offsetTop + (article.offsetHeight - window.innerHeight) * saved / 100);
        resume.hidden = true;
      });
    }
  } catch {
    // Local storage may be disabled.
  }

  function update(save) {
    const start = window.scrollY + article.getBoundingClientRect().top;
    const span = article.offsetHeight - window.innerHeight;
    const value = span <= 0 ? 100 : Math.min(100, Math.max(0, Math.round((window.scrollY - start) / span * 100)));
    progress.value = value;
    if (save) {
      try {
        localStorage.setItem(key, String(value));
      } catch {
        // Progress is still visible when storage is disabled.
      }
    }
  }

  progress.hidden = false;
  window.addEventListener('scroll', () => update(true), {passive: true});
  window.addEventListener('resize', () => update(false));
  update(false);
}

function showReader(book) {
  const selected = new URLSearchParams(location.search).get('p');
  const position = book.articles.findIndex(article => String(article.id) === selected);
  if (position < 0) {
    document.getElementById('kb-status').textContent = '找不到这篇文章，请返回手册目录。';
    return;
  }

  const article = book.articles[position];
  const topic = book.topics.find(item => item.id === article.topic);
  document.title = article.title + '｜TikTok 跨境实战手册';
  const nav = document.getElementById('kb-topics');
  nav.append(link(topic.title, '../#topic-' + topic.id));
  const reader = document.getElementById('kb-article');
  reader.append(element('h1', article.title), element('p', '署名 / 分享人　' + article.author, 'kb-meta'));
  reader.append(element('p', '来源《' + book.title + '》 · 原书 P.' + pageRange(article.printPages) +
    ' · PDF 第 ' + pageRange(article.pdfPages) + ' 页', 'kb-meta'));
  reader.append(element('p', '阅读笔记。案例、报价、费率及平台规则反映原书写作时的情况。', 'kb-notice'));
  const toc = document.getElementById('kb-article-toc');

  article.sections.forEach((section, index) => {
    const id = 'section-' + (index + 1);
    const part = element('section', '', 'kb-part');
    part.id = id;
    part.append(element('h2', section.title));
    toc.append(link(section.title, '#' + id));
    for (const block of section.blocks) {
      if (block.type === 'p') {
        part.append(element('p', block.text));
      } else {
        const list = element(block.type === 'ol' ? 'ol' : 'ul');
        list.append(...block.items.map(item => element('li', item)));
        part.append(list);
      }
    }
    reader.append(part);
  });

  for (const notice of article.notices) reader.append(element('p', notice, 'kb-notice'));
  const neighbours = document.getElementById('kb-neighbours');
  const previous = book.articles[position - 1];
  const next = book.articles[position + 1];
  if (previous) neighbours.append(link('上一篇 · ' + previous.title, '../../../' + readerLink(previous.id)));
  neighbours.append(link('返回目录', '../#article-' + article.id));
  if (next) neighbours.append(link('下一篇 · ' + next.title, '../../../' + readerLink(next.id)));
  document.getElementById('kb-status').hidden = true;
  document.getElementById('kb-reader').hidden = false;
  const tools = document.createElement('div');
  reader.querySelector('h1').after(tools);
  window.trackReading?.(tools,'handbook/read/?p='+article.id,article.title);
  trackProgress(reader, article.id);
  showFragment();
}

loadHandbook().then(book => {
  if (document.getElementById('kb-reader')) showReader(book);
  else showDirectory(book);
}).catch(() => {
  document.getElementById('kb-status').textContent = '手册加载失败，请刷新后重试。';
});
