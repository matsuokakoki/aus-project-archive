const byId = id => document.getElementById(id);
const home = byId('home');
const detail = byId('detail');
const search = byId('search');
const form = byId('filters');
const cards = byId('cards');

function element(tag, value, className) {
  const node = document.createElement(tag);
  if (value) node.textContent = value;
  if (className) node.className = className;
  return node;
}

function link(label, href, className) {
  const node = element('a', label, className);
  node.href = href;
  return node;
}

function normalize(value) {
  return value.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
}

function projectCard(project) {
  const card = element('article', '', 'card');
  card.dataset.year = project.year;
  const title = element('h3', project.name);
  title.id = 'project-title-' + project.id;
  const projectLink = link('', '#project/' + project.id, 'project-card-link');
  projectLink.setAttribute('aria-labelledby', title.id);
  if (project.media?.length) projectLink.append(projectImage(project.media[0], true));
  if (project.location) {
    const meta = element('div', '', 'meta');
    meta.append(element('span', project.location, 'pill'));
    projectLink.append(meta);
  }
  projectLink.append(title, element('p', project.approach), element('span', 'View project', 'project-card-action'));
  card.append(projectLink);
  return card;
}

function renderProjects() {
  const year = new FormData(form).get('year');
  const terms = normalize(search.value.trim()).split(/\s+/u).filter(Boolean);
  const visible = projects.filter(project => {
    if (year && project.year !== year) return false;
    const text = normalize([project.name, project.location, project.challenge, project.approach, project.activity].join(' '));
    return terms.every(term => text.includes(term));
  });
  byId('count').textContent = visible.length + (visible.length === 1 ? ' project' : ' projects');
  cards.replaceChildren();
  if (!visible.length) cards.append(element('p', 'No projects match your search.', 'empty'));
  for (const cohort of ['2026', '2025']) {
    const matches = visible.filter(project => project.year === cohort);
    if (!matches.length) continue;
    const group = element('section', '', 'cohort');
    const heading = element('div', '', 'cohort-heading');
    heading.append(element('h3', 'AUS ' + cohort));
    const grid = element('div', '', 'grid');
    grid.append(...matches.map(projectCard));
    group.append(heading, grid);
    if (cohort === '2025') group.append(element('p', 'Additional projects will be added as information becomes available.', 'cohort-note'));
    cards.append(group);
  }
}

function section(title, content, className = '') {
  const block = element('section', '', ('project-section ' + className).trim());
  block.append(element('h2', title), typeof content === 'string' ? element('p', content) : content);
  detail.append(block);
  return block;
}

function projectImage(media, thumbnail = false) {
  const image = element('img', '', thumbnail ? 'project-thumbnail' : 'gallery-image');
  image.src = media.path;
  image.alt = thumbnail ? '' : media.caption;
  image.width = media.width;
  image.height = media.height;
  image.loading = 'lazy';
  image.decoding = 'async';
  return image;
}

function gallery(media) {
  const grid = element('div', '', 'gallery-grid');
  for (const item of media) {
    const figure = element('figure');
    const imageLink = link('', item.path);
    imageLink.target = '_blank';
    imageLink.rel = 'noopener';
    imageLink.setAttribute('aria-label', 'Open full image: ' + item.caption);
    imageLink.append(projectImage(item));
    const caption = element('figcaption');
    caption.append(element('strong', item.type), element('span', item.caption), element('small', 'Supplied project materials · page ' + item.page));
    figure.append(imageLink, caption);
    grid.append(figure);
  }
  return grid;
}

function sourceLabel(url) {
  const host = url.hostname.replace(/^www\./, '');
  if (host === 'instagram.com') {
    if (url.pathname.includes('/reel/')) return 'Instagram reel';
    if (url.pathname.includes('/p/')) return 'Instagram post';
    if (url.pathname.includes('/highlights/')) return 'AUS Fellows highlight';
    return 'Project Instagram';
  }
  if (host.endsWith('linkedin.com')) return url.pathname.includes('/company/') ? 'Project LinkedIn' : 'Project update on LinkedIn';
  if (host === 'knowroots.org' || host === 'matsuokakoki.github.io') return 'Project website';
  return host;
}

function renderProject(project) {
  detail.replaceChildren(link('All projects', '#projects', 'text-link'));
  const top = element('header', '', 'project-intro');
  const label = ['AUS ' + project.year, project.location].filter(Boolean).join(' · ');
  const title = element('h1', project.name);
  title.tabIndex = -1;
  top.append(element('p', label, 'meta'), title);
  detail.append(top);
  section('The Challenge', project.challenge);
  section('Our Approach', project.approach);
  if (project.activity) section('Project Activities', project.activity, 'activities');
  if (project.media?.length) section('Project gallery', gallery(project.media));
  const sources = element('ul');
  for (const [index, href] of project.sources.entries()) {
    const url = new URL(href);
    const item = element('li');
    const source = link(sourceLabel(url), url.href);
    if (project.sources.some((other, i) => i !== index && sourceLabel(new URL(other)) === source.textContent)) {
      source.append(' ' + (index + 1));
    }
    item.append(source);
    sources.append(item);
  }
  const sourceSection = section('Sources', sources);
  sourceSection.id = 'project-sources';
  sourceSection.tabIndex = -1;
  return title;
}

function route(initial = false) {
  const hash = location.hash.slice(1);
  const [area, id, anchor] = hash.split('/');
  const project = area === 'project' && projects.find(entry => entry.id === id);
  home.hidden = Boolean(project);
  detail.hidden = !project;
  if (project) {
    const title = renderProject(project);
    document.title = project.name + ' · AUS Project Archive';
    window.scrollTo(0, 0);
    if (anchor === 'sources') {
      const sources = byId('project-sources');
      sources.focus({preventScroll: true});
      sources.scrollIntoView();
    } else if (!initial) title.focus({preventScroll: true});
    return;
  }
  document.title = 'AUS Project Archive · 2025–2026';
  requestAnimationFrame(() => {
    const target = ['projects','about','content'].includes(hash) ? hash : hash === 'read-me' ? 'about' : '';
    if (target) byId(target).scrollIntoView();
    else if (!initial) window.scrollTo(0, 0);
  });
}

form.addEventListener('submit', event => event.preventDefault());
form.addEventListener('input', renderProjects);
window.addEventListener('hashchange', () => route());
renderProjects();
route(true);
