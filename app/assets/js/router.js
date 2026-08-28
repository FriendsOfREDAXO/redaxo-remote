import { pages, findPage, DEFAULT_PAGE } from './pages/registry.js';
import { state, activeInstance } from './state.js';
import { t } from './i18n.js';
import { el } from './ui/helpers.js';

let container = null;
let sidebarPanel = null;
let currentModule = null;
let currentPageId = null;
let ctxFactory = null;
const changeListeners = new Set();

export function initRouter(containerEl, sidebarPanelEl, makeCtx) {
  container = containerEl;
  sidebarPanel = sidebarPanelEl;
  ctxFactory = makeCtx;
  window.addEventListener('hashchange', () => render());
}

export function onPageChange(fn) {
  changeListeners.add(fn);
  return () => changeListeners.delete(fn);
}

export function navigate(pageId, params) {
  const qs = params && Object.keys(params).length ? '?' + new URLSearchParams(params).toString() : '';
  location.hash = `#/${pageId}${qs}`;
}

export function currentRoute() {
  const hash = location.hash.replace(/^#\/?/, '');
  const [pageId, query] = hash.split('?');
  return {
    pageId: pageId || DEFAULT_PAGE,
    params: new URLSearchParams(query || ''),
  };
}

export async function render() {
  const { pageId, params } = currentRoute();
  const page = findPage(pageId) || findPage(DEFAULT_PAGE);

  if (page.needsInstance && !activeInstance()) {
    await unmountCurrent();
    sidebarPanel.innerHTML = '';
    sidebarPanel.className = 'rr-sidebar-panel';
    renderNoInstancePlaceholder();
    currentPageId = page.id;
    changeListeners.forEach((fn) => fn(page.id));
    return;
  }

  if (currentPageId === page.id && currentModule) {
    // Same page, params may have changed — let the page module react if it wants.
    if (typeof currentModule.onParamsChange === 'function') {
      currentModule.onParamsChange(params);
    }
    return;
  }

  await unmountCurrent();

  container.classList.remove('rr-main--enter');
  container.innerHTML = '';
  container.append(el('div', { class: 'rr-page-loading' }, [el('span', { class: 'rr-spinner' }), t('app.loading')]));
  sidebarPanel.innerHTML = '';
  sidebarPanel.className = 'rr-sidebar-panel';

  let mod;
  try {
    mod = (await page.load()).default;
  } catch (err) {
    container.innerHTML = '';
    container.append(el('div', { class: 'rr-page-error' }, t('app.loadError', { message: err.message })));
    return;
  }

  container.innerHTML = '';
  currentModule = mod;
  currentPageId = page.id;

  try {
    await mod.mount(container, { ...ctxFactory(), params, navigate, sidebarPanel });
  } catch (err) {
    container.innerHTML = '';
    container.append(el('div', { class: 'rr-page-error' }, t('app.loadError', { message: err.message })));
  }

  sidebarPanel.classList.toggle('rr-sidebar-panel--active', sidebarPanel.children.length > 0);

  // Retrigger the enter transition even for same-tag consecutive pages.
  requestAnimationFrame(() => container.classList.add('rr-main--enter'));

  changeListeners.forEach((fn) => fn(page.id));
}

async function unmountCurrent() {
  if (currentModule && typeof currentModule.unmount === 'function') {
    try {
      await currentModule.unmount(container);
    } catch { /* ignore unmount errors */ }
  }
  currentModule = null;
}

function renderNoInstancePlaceholder() {
  container.innerHTML = '';
  const cta = el('button', { class: 'rr-btn rr-btn--primary', type: 'button', onClick: () => navigate('instances') }, t('app.noInstance.cta'));
  container.append(el('div', { class: 'rr-empty-state' }, [
    el('h2', {}, t('app.noInstance.title')),
    el('p', {}, t('app.noInstance.body')),
    cta,
  ]));
}
