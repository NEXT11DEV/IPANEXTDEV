'use strict';

const catalogOrigin = 'https://idk-plus-catalog.iziki-8029.chatgpt.site';
const groups = [
  ['all', 'الكل', ''], ['games', 'ألعاب', '🎮'], ['social', 'تواصل اجتماعي', '💬'],
  ['music', 'موسيقى وصوت', '🎵'], ['photo', 'صور وفيديو', '📸'],
  ['entertainment', 'ترفيه وأفلام', '🎬'], ['tools', 'أدوات ومساعدات', '🧰'],
  ['productivity', 'إنتاجية وتعليم', '📚'], ['other', 'تطبيقات أخرى', '📦'],
];
const iconsByGroup = new Map(groups.map(([key, , icon]) => [key, icon]));
const localIcons = new Map([
  ['anibaka', 'anibaka-original.png'], ['animeflow', 'animeflow-original.png'],
  ['armsx2', 'armsx2-original.png'], ['armsx2 ios', 'armsx2-original.png'],
]);
const byId = id => document.getElementById(id);
const grid = byId('app-grid');
const search = byId('app-search');
const more = byId('load-more');
const message = byId('store-message');
const resultCount = byId('result-count');
const featured = byId('featured');
const counts = new Map();
const number = new Intl.NumberFormat('en-US');
let category = 'all';
let sort = 'default';
let page = 0;
let pageController;
let timer;

function element(tag, className = '', value = '') {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (value) node.textContent = value;
  return node;
}

function icon(name) {
  const namespace = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(namespace, 'svg');
  svg.setAttribute('class', 'idk-icon');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  const use = document.createElementNS(namespace, 'use');
  use.setAttribute('href', '#icon-' + name);
  svg.append(use);
  return svg;
}

function imageFor(app) {
  const name = app.n.trim().toLowerCase();
  if (app.b === 'com.burbn.instagram' || app.b === 'com.fouadraheb.regram' ||
      /^(?:instagram.*regram|(?:igrocket)?regram|ريكرام|ريگرام|ريغرام)/.test(name)) {
    return './instagram-original.jpg';
  }
  return localIcons.get(name) || app.i;
}

function appIcon(app) {
  const initial = app.n.trim().charAt(0).toUpperCase();
  const frame = element('span', 'idk-app-icon', initial);
  const source = imageFor(app);
  if (!source) return frame;
  const image = element('img');
  image.alt = '';
  image.loading = 'lazy';
  image.referrerPolicy = 'no-referrer';
  image.addEventListener('error', () => { frame.textContent = initial; }, { once: true });
  image.src = source;
  frame.replaceChildren(image);
  return frame;
}

function attachDownload(link, app) {
  const url = new URL(app.u);
  if (url.origin !== catalogOrigin || !url.pathname.startsWith('/api/download/')) return;
  link.href = url.pathname + url.search;
  if (app.direct) link.setAttribute('download', '');
  link.rel = 'noopener noreferrer';
  if (!app.direct) link.target = '_blank';
}

function appCard(app, highlight = false) {
  const version = element('span', 'pill idk-version', [iconsByGroup.get(app.c) || '📦', app.v ? 'v' + app.v.slice(0, 10) : 'IPA'].join(' '));
  const title = element('h3', 'idk-app-title', app.n);
  const picture = appIcon(app);
  if (highlight) {
    const link = element('a', 'glass-card idk-app');
    attachDownload(link, app);
    link.append(picture, title, version);
    return link;
  }
  const card = element('article', 'glass-card idk-app');
  const top = element('div', 'idk-app-top');
  const name = element('div', 'min-w-0 flex-1');
  const copy = element('button', 'idk-bundle');
  copy.type = 'button';
  copy.dir = 'ltr';
  copy.title = 'انسخ معرّف التطبيق';
  copy.append(element('span', '', app.b.length > 24 ? app.b.slice(0, 24) + '…' : app.b), icon('copy'));
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(app.b);
      copy.title = 'تم النسخ';
      copy.setAttribute('aria-label', 'تم نسخ معرّف التطبيق');
    } catch {
      copy.title = app.b;
    }
  });
  name.append(title, copy);
  top.append(picture, name);
  const actions = element('div', 'idk-app-actions');
  const download = element('a', 'btn-ghost idk-download', 'تحميل');
  download.prepend(icon('download'));
  attachDownload(download, app);
  actions.append(version, download);
  card.append(top, actions);
  return card;
}

function showMessage(value) {
  message.textContent = value;
  message.hidden = !value;
}

function updateControls() {
  for (const button of byId('categories').querySelectorAll('button')) {
    const key = button.dataset.category;
    const active = key === category;
    button.dataset.active = String(active);
    button.setAttribute('aria-pressed', String(active));
    button.querySelector('span').textContent = counts.has(key) ? ' ' + number.format(counts.get(key)) : '';
  }
  for (const button of byId('sort').querySelectorAll('button')) {
    const active = button.dataset.sort === sort;
    button.dataset.active = String(active);
    button.setAttribute('aria-pressed', String(active));
  }
}

function chooseCategory(key, scroll = false) {
  category = key;
  startSearch();
  if (scroll) byId('store').scrollIntoView({ block: 'start' });
}

for (const [key, title, marker] of groups) {
  const tab = element('button', 'tab', [marker, title].filter(Boolean).join(' '));
  tab.type = 'button';
  tab.dataset.category = key;
  tab.append(element('span', 'ms-1.5 opacity-70'));
  tab.addEventListener('click', () => chooseCategory(key));
  byId('categories').append(tab);
  if (key === 'all') continue;
  const collection = element('button', 'glass-card idk-section-card');
  collection.type = 'button';
  collection.append(element('span', 'idk-symbol', marker), element('strong', '', title));
  collection.addEventListener('click', () => chooseCategory(key, true));
  byId('collection-grid').append(collection);
}

async function loadPage(nextPage) {
  pageController?.abort();
  const controller = new AbortController();
  pageController = controller;
  more.disabled = true;
  showMessage('جاري تحميل المكتبة…');
  if (nextPage === 1) {
    grid.replaceChildren();
    featured.hidden = true;
    resultCount.hidden = true;
    more.hidden = true;
  }
  const query = search.value.trim();
  const url = new URL('/api/catalog', catalogOrigin);
  const showFeatured = !query && category === 'all' && sort === 'default' && nextPage === 1;
  url.search = new URLSearchParams({
    library: 'all', q: query, category, sort, page: nextPage, featured: showFeatured ? '1' : '0',
  });
  try {
    const response = await fetch(url, { credentials: 'omit', signal: controller.signal });
    if (!response.ok) throw new Error(String(response.status));
    const payload = await response.json();
    if (controller.signal.aborted) return;
    const total = payload.counts.reduce((sum, item) => sum + item.count, 0);
    if (!query && category === 'all') {
      counts.set('all', total);
      for (const item of payload.counts) counts.set(item.c, item.count);
      byId('hero-count').textContent = number.format(total);
      byId('stat-count').textContent = number.format(total);
      updateControls();
    }
    if (showFeatured && payload.featured.length) {
      byId('featured-grid').replaceChildren(...payload.featured.map(app => appCard(app, true)));
      featured.hidden = false;
    }
    grid.append(...payload.apps.map(app => appCard(app)));
    resultCount.textContent = number.format(total) + ' تطبيق';
    resultCount.hidden = false;
    showMessage(payload.refineSearch ? 'حتى تشوف نتائج أكثر، ابحث باسم التطبيق أو بمعرّفه.' :
      total ? '' : 'ما لقيت نتائج. جرّب تبحث بكلمة ثانية.');
    page = nextPage;
    more.hidden = !payload.hasMore;
    more.textContent = 'عرض المزيد';
  } catch (error) {
    if (controller.signal.aborted) return;
    showMessage(error.message === '429' ? 'طلبات كثيرة. انتظر شوي وحاول مرة ثانية.' : 'تعذّر تحميل التطبيقات. جرّب مرة ثانية.');
    more.hidden = false;
    more.textContent = 'إعادة المحاولة';
  } finally {
    if (!controller.signal.aborted) more.disabled = false;
  }
}

function startSearch({ debounce = false } = {}) {
  clearTimeout(timer);
  pageController?.abort();
  page = 0;
  byId('clear-search').hidden = !search.value;
  featured.hidden = true;
  more.hidden = true;
  updateControls();
  if (debounce) timer = setTimeout(() => loadPage(1), 240);
  else loadPage(1);
}

search.addEventListener('input', () => startSearch({ debounce: true }));
byId('search-form').addEventListener('submit', event => { event.preventDefault(); startSearch(); });
byId('clear-search').addEventListener('click', () => { search.value = ''; search.focus(); startSearch(); });
more.addEventListener('click', () => loadPage(page + 1));
for (const button of byId('sort').querySelectorAll('button')) {
  button.addEventListener('click', () => { sort = button.dataset.sort; startSearch(); });
}
for (const choice of document.querySelectorAll('[data-pick-category]')) {
  choice.addEventListener('click', () => chooseCategory(choice.dataset.pickCategory));
}
startSearch();
