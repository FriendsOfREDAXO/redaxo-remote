import { t } from '../i18n.js';
import { el } from './helpers.js';

/**
 * Generic list + pagination renderer shared by every resource page.
 *
 * @param {HTMLElement} container
 * @param {{
 *   columns: {key: string, label: string, render?: (row) => Node|string}[],
 *   rows: object[],
 *   onRowClick?: (row) => void,
 *   pagination?: {page: number, pages: number, onPage: (page:number) => void},
 *   emptyText?: string,
 * }} opts
 */
export function renderTable(container, { columns, rows, onRowClick, pagination, emptyText }) {
  container.innerHTML = '';

  if (!rows || rows.length === 0) {
    container.append(el('p', { class: 'rr-empty' }, emptyText || t('common.empty')));
    return;
  }

  const headRow = el('tr', {}, columns.map((c) => el('th', {}, c.label)));
  const thead = el('thead', {}, headRow);

  const bodyRows = rows.map((row) => {
    const tr = el('tr', { class: onRowClick ? 'rr-table__row--clickable' : '' });
    if (onRowClick) {
      tr.addEventListener('click', (e) => {
        if (e.target.closest('[data-stop-row]')) return;
        onRowClick(row);
      });
    }
    for (const col of columns) {
      const value = col.render ? col.render(row) : row[col.key];
      tr.append(el('td', {}, value === null || value === undefined ? '' : value));
    }
    return tr;
  });
  const tbody = el('tbody', {}, bodyRows);

  const table = el('table', { class: 'rr-table' }, [thead, tbody]);
  container.append(table);

  if (pagination && pagination.pages > 1) {
    container.append(renderPagination(pagination));
  }
}

/**
 * Standalone pagination control, for pages (e.g. a card/grid layout) that
 * don't use renderTable() for the list itself but still want the same
 * prev/next widget appended below it.
 */
export function renderPagination(pagination) {
  const prevBtn = el('button', {
    class: 'rr-btn rr-btn--sm',
    type: 'button',
    disabled: pagination.page <= 1,
    onClick: () => pagination.onPage(pagination.page - 1),
  }, t('common.prev'));
  const nextBtn = el('button', {
    class: 'rr-btn rr-btn--sm',
    type: 'button',
    disabled: pagination.page >= pagination.pages,
    onClick: () => pagination.onPage(pagination.page + 1),
  }, t('common.next'));
  const info = el('span', { class: 'rr-pagination__info' }, t('common.page', { page: pagination.page, pages: pagination.pages }));
  return el('div', { class: 'rr-pagination' }, [prevBtn, info, nextBtn]);
}
