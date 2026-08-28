import { t } from '../i18n.js';
import { unwrapList } from '../api-shape.js';

const SECTIONS = [
  { key: 'nav.structure', path: 'structure/articles', filterKey: 'filter[name]', navPage: 'structure', render: (r, ui) => [ui.icon(Number(r.startarticle) === 1 ? 'folder' : 'file-text', { size: 14 }), ` ${r.name} (#${r.id})`] },
  { key: 'nav.media', path: 'media', filterKey: 'filter[term]', navPage: 'media', render: (r, ui) => [ui.icon('file-text', { size: 14 }), ` ${r.filename}`] },
  { key: 'nav.templates', path: 'templates', filterKey: 'filter[name]', navPage: 'templates', render: (r) => r.name },
  { key: 'nav.modules', path: 'modules', filterKey: 'filter[name]', navPage: 'modules', render: (r) => r.name },
  { key: 'nav.users', path: 'users', filterKey: 'filter[name]', navPage: 'users', render: (r) => `${r.name} (${r.login})` },
];

export default {
  id: 'search',
  title: 'nav.search',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, navigate } = ctx;

    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('search.title'))]));
    const input = ui.el('input', { type: 'search', class: 'rr-input rr-input--lg', placeholder: t('search.placeholder') });
    const results = ui.el('div', { class: 'rr-search-results' });
    container.append(input, results);

    async function runSearch(term) {
      results.innerHTML = '';
      if (!term) return;

      const responses = await Promise.all(SECTIONS.map((section) =>
        proxy.get(section.path, { [section.filterKey]: term, per_page: 8 }).catch(() => null)));

      let any = false;
      responses.forEach((res, i) => {
        const section = SECTIONS[i];
        const rows = unwrapList(res).data;
        if (!rows.length) return;
        any = true;
        const list = ui.el('div', { class: 'rr-search-section' }, [
          ui.el('h2', {}, t('search.resultsIn', { section: t(section.key) })),
        ]);
        for (const row of rows) {
          const link = ui.el('a', { href: `#/${section.navPage}`, class: 'rr-search-result' }, section.render(row, ui));
          list.append(link);
        }
        results.append(list);
      });

      if (!any) {
        results.append(ui.el('p', { class: 'rr-empty' }, t('search.noResults')));
      }
    }

    input.addEventListener('input', ui.debounce(() => runSearch(input.value.trim()), 350));
    input.focus();
  },
};
