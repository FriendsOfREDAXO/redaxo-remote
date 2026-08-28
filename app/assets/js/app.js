import { initI18n, t, getLocale, setLocale, availableLocales, onLocaleChange } from './i18n.js';
import { pages, DEFAULT_PAGE } from './pages/registry.js';
import { state, activeInstance } from './state.js';
import { appApi, proxy } from './api-client.js';
import { toast } from './ui/toast.js';
import { el } from './ui/helpers.js';
import { icon } from './icons.js';
import * as ui from './ui/index.js';
import { initRouter, render, navigate, currentRoute, onPageChange } from './router.js';

initI18n();

function buildCtx() {
  return { proxy, appApi, toast, ui, state };
}

async function boot() {
  const app = document.getElementById('app');
  app.innerHTML = '';

  const sidebar = el('nav', { class: 'rr-sidebar' });
  const sidebarPanel = el('div', { class: 'rr-sidebar-panel' });
  const header = el('header', { class: 'rr-header' });
  const main = el('main', { class: 'rr-main' });

  app.append(el('div', { class: 'rr-shell' }, [
    sidebar,
    sidebarPanel,
    el('div', { class: 'rr-content' }, [header, main]),
  ]));

  renderSidebar(sidebar);
  renderHeader(header);

  initRouter(main, sidebarPanel, buildCtx);

  onPageChange((pageId) => {
    sidebar.querySelectorAll('.rr-nav-item').forEach((n) => n.classList.toggle('rr-nav-item--active', n.dataset.page === pageId));
  });

  onLocaleChange(() => {
    renderSidebar(sidebar);
    renderHeader(header);
    render();
  });

  state.subscribe((_s, key) => {
    if (key === 'instances' || key === 'activeInstanceId') {
      renderHeader(header);
    }
  });

  await loadInstances();
  await render();

  window.addEventListener('hashchange', () => {
    sidebar.querySelectorAll('.rr-nav-item').forEach((n) => n.classList.toggle('rr-nav-item--active', n.dataset.page === currentRoute().pageId));
  });
}

async function loadInstances() {
  try {
    const { instances, active_id } = await appApi.listInstances();
    state.set('instances', instances);
    state.set('activeInstanceId', active_id);
  } catch (err) {
    toast.error(err.message);
  }
}

// Icon-only rail — keeps navigation one click away without permanently
// spending ~230px of width on labels a page's own context panel (e.g. the
// Struktur tree) can put to better use.
function renderSidebar(sidebar) {
  sidebar.innerHTML = '';
  sidebar.append(el('div', { class: 'rr-sidebar__brand', title: t('app.title') }, icon('server', { size: 18 })));

  const list = el('div', { class: 'rr-nav' });
  for (const page of pages) {
    const item = el('a', {
      class: 'rr-nav-item',
      'data-page': page.id,
      href: `#/${page.id}`,
      title: t(page.titleKey),
    }, icon(page.icon, { size: 18 }));
    list.append(item);
  }
  sidebar.append(list);
}

function renderHeader(header) {
  header.innerHTML = '';

  const brand = el('div', { class: 'rr-header__brand' }, t('app.title'));

  const switcher = el('select', { class: 'rr-instance-switcher' });
  switcher.append(el('option', { value: '' }, `— ${t('app.noInstance.cta')} —`));
  for (const inst of state.get('instances') || []) {
    const opt = el('option', { value: inst.id }, inst.name);
    if (inst.id === state.get('activeInstanceId')) opt.selected = true;
    switcher.append(opt);
  }
  switcher.addEventListener('change', async () => {
    if (!switcher.value) return;
    try {
      await appApi.activateInstance(switcher.value);
      state.set('activeInstanceId', switcher.value);
      await render();
    } catch (err) {
      toast.error(err.message);
    }
  });

  const langSwitch = el('select', { class: 'rr-lang-switcher' });
  for (const loc of availableLocales()) {
    const opt = el('option', { value: loc }, loc.toUpperCase());
    if (loc === getLocale()) opt.selected = true;
    langSwitch.append(opt);
  }
  langSwitch.addEventListener('change', () => setLocale(langSwitch.value));

  const logout = el('a', { class: 'rr-btn rr-btn--sm', href: 'logout.php' }, [icon('log-out', { size: 14 }), t('app.logout')]);

  header.append(el('div', { class: 'rr-header__left' }, [brand, switcher]));
  header.append(el('div', { class: 'rr-header__right' }, [langSwitch, logout]));
}

boot();
