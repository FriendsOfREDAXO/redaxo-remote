import { t } from '../i18n.js';
import { activeInstance } from '../state.js';
import { unwrapList } from '../api-shape.js';

async function safeCount(ctx, path, query) {
  try {
    const res = await ctx.proxy.get(path, { per_page: 1, ...query });
    const { meta } = unwrapList(res);
    return meta.total ?? meta.count ?? null;
  } catch {
    return null;
  }
}

async function safeList(ctx, path, query) {
  try {
    const res = await ctx.proxy.get(path, query);
    return unwrapList(res).data;
  } catch {
    return [];
  }
}

export default {
  id: 'dashboard',
  title: 'nav.dashboard',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui } = ctx;
    const inst = activeInstance();

    container.append(
      ui.el('div', { class: 'rr-page-header' }, [
        ui.el('h1', {}, `${t('dashboard.welcome')} — ${inst ? inst.name : ''}`),
      ]),
    );

    const countsGrid = ui.el('div', { class: 'rr-stat-grid' });
    const recentGrid = ui.el('div', { class: 'rr-columns' });
    container.append(countsGrid, recentGrid);

    const statDefs = [
      { key: 'dashboard.articles', path: 'structure/articles', query: { 'filter[is_category]': 0 } },
      { key: 'dashboard.categories', path: 'structure/articles', query: { 'filter[is_category]': 1 } },
      { key: 'dashboard.mediaFiles', path: 'media' },
      { key: 'dashboard.templates', path: 'templates' },
      { key: 'dashboard.modules', path: 'modules' },
      { key: 'dashboard.users', path: 'users' },
    ];

    for (const def of statDefs) {
      countsGrid.append(ui.el('div', { class: 'rr-stat-card' }, [
        ui.el('div', { class: 'rr-stat-card__value' }, '…'),
        ui.el('div', { class: 'rr-stat-card__label' }, t(def.key)),
      ]));
    }

    const articlesCol = ui.el('div', { class: 'rr-column' }, [
      ui.el('h2', {}, t('dashboard.recentArticles')),
      ui.el('div', { class: 'rr-list-simple' }, ui.el('p', { class: 'rr-empty' }, t('common.loadingList'))),
    ]);
    const mediaCol = ui.el('div', { class: 'rr-column' }, [
      ui.el('h2', {}, t('dashboard.recentMedia')),
      ui.el('div', { class: 'rr-list-simple' }, ui.el('p', { class: 'rr-empty' }, t('common.loadingList'))),
    ]);
    recentGrid.append(articlesCol, mediaCol);

    const counts = await Promise.all(statDefs.map((def) => safeCount(ctx, def.path, def.query)));
    countsGrid.querySelectorAll('.rr-stat-card__value').forEach((node, i) => {
      node.textContent = counts[i] === null ? '—' : counts[i];
    });

    const [articles, media] = await Promise.all([
      safeList(ctx, 'structure/articles', { per_page: 6, 'filter[is_category]': 0 }),
      safeList(ctx, 'media', { per_page: 6 }),
    ]);

    const articlesList = articlesCol.querySelector('.rr-list-simple');
    articlesList.innerHTML = '';
    if (!articles.length) {
      articlesList.append(ui.el('p', { class: 'rr-empty' }, t('common.empty')));
    } else {
      for (const a of articles) {
        articlesList.append(ui.el('div', { class: 'rr-list-simple__item' }, [
          ui.el('span', {}, a.name || `#${a.id}`),
          ui.el('span', { class: 'rr-muted' }, `#${a.id}`),
        ]));
      }
    }

    const mediaList = mediaCol.querySelector('.rr-list-simple');
    mediaList.innerHTML = '';
    if (!media.length) {
      mediaList.append(ui.el('p', { class: 'rr-empty' }, t('common.empty')));
    } else {
      for (const m of media) {
        mediaList.append(ui.el('div', { class: 'rr-list-simple__item' }, [
          ui.el('span', {}, m.filename),
          ui.el('span', { class: 'rr-muted' }, m.filetype || ''),
        ]));
      }
    }
  },
};
