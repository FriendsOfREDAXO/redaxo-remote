import { t } from '../i18n.js';
import { openMetainfoValuesEditor } from '../metainfo-shared.js';
import { unwrapList } from '../api-shape.js';

// The API returns REDAXO's native article row shape, which marks a category
// via `startarticle` (1/0) — `is_category` only exists as a query *filter*
// name (structure/articles/list), never as a field on the response objects.
function isCategoryRow(row) {
  return Number(row.startarticle) === 1;
}

// ---- slice field-schema helpers -------------------------------------------

const TOKEN_RE = /REX_(VALUE|MEDIALIST|MEDIA|LINKLIST|LINK)\[(\d+)(?:\s+([^\]]*))?\]/g;

function scanModuleFields(inputTpl) {
  const found = { value: new Map(), media: new Map(), medialist: new Map(), link: new Map(), linklist: new Map() };
  let m;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(inputTpl || '')) !== null) {
    const kind = m[1].toLowerCase();
    const idx = Number(m[2]);
    const labelMatch = (m[3] || '').match(/label=["']([^"']+)["']/);
    found[kind].set(idx, labelMatch ? labelMatch[1] : `${kind} ${idx}`);
  }
  return found;
}

const KIND_META = [
  { kind: 'value', prefix: 'value', type: 'textarea' },
  { kind: 'media', prefix: 'media', type: 'text' },
  { kind: 'medialist', prefix: 'medialist', type: 'text' },
  { kind: 'link', prefix: 'link', type: 'text' },
  { kind: 'linklist', prefix: 'linklist', type: 'text' },
];

function buildSliceFieldDefs(scan, existingValues) {
  const defs = [];
  let any = false;
  for (const km of KIND_META) {
    for (const [idx, label] of scan[km.kind].entries()) {
      any = true;
      defs.push({ name: `${km.prefix}${idx}`, label, type: km.type, rows: km.type === 'textarea' ? 3 : undefined, value: existingValues?.[`${km.prefix}${idx}`] });
    }
  }
  if (!any) {
    for (let i = 1; i <= 5; i++) defs.push({ name: `value${i}`, label: `Value ${i}`, type: 'textarea', rows: 3, value: existingValues?.[`value${i}`] });
    for (let i = 1; i <= 2; i++) defs.push({ name: `media${i}`, label: `Media ${i}`, type: 'text', value: existingValues?.[`media${i}`] });
    for (let i = 1; i <= 2; i++) defs.push({ name: `link${i}`, label: `Link ${i}`, type: 'text', value: existingValues?.[`link${i}`] });
  }
  return defs;
}

// ---- page module ------------------------------------------------------------

export default {
  id: 'structure',
  title: 'nav.structure',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast, sidebarPanel } = ctx;

    const s = {
      clangId: 1,
      clangs: [],
      templates: [],
      selectedId: 0, // currently selected category (0 = root)
      expandedIds: new Set(),
      treeChildren: new Map(), // parentId -> category rows (cached per current clangId)
      categoriesById: new Map(),
      page: 1,
      view: 'list', // 'list' | 'article'
      articleRow: null,
    };

    // The category tree takes over the app's main-nav slot (sidebarPanel)
    // instead of eating horizontal space inside the content area — one
    // navigation column, not two, while this page is active.
    const treeEl = sidebarPanel;
    treeEl.classList.add('rr-sidebar-panel--tree');

    container.append(
      ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('structure.title'))]),
    );
    const toolbar = ui.el('div', { class: 'rr-toolbar' });
    const contentEl = ui.el('div', { class: 'rr-structure-content' });
    container.append(toolbar, contentEl);

    try {
      const clangsRes = unwrapList(await proxy.get('system/clangs', { per_page: 100 }));
      s.clangs = clangsRes.data;
      if (s.clangs.length) s.clangId = s.clangs.find((c) => c.status == 1)?.id ?? s.clangs[0].id;
      const tplRes = unwrapList(await proxy.get('templates', { per_page: 200 }));
      s.templates = tplRes.data;
    } catch (err) {
      toast.error(err.message);
    }

    function resetTreeCache() {
      s.expandedIds = new Set();
      s.treeChildren = new Map();
      s.categoriesById = new Map();
    }

    function renderToolbar() {
      toolbar.innerHTML = '';

      const clangSelect = ui.el('select', { class: 'rr-select' });
      for (const c of s.clangs) {
        const opt = ui.el('option', { value: c.id }, `${c.name} (${c.code})`);
        if (c.id === s.clangId) opt.selected = true;
        clangSelect.append(opt);
      }
      clangSelect.addEventListener('change', async () => {
        s.clangId = Number(clangSelect.value);
        s.selectedId = 0;
        resetTreeCache();
        await renderTree();
        await goToList();
      });

      const newArticleBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => openArticleEditor(null, false) }, [ui.icon('file-plus', { size: 14 }), t('structure.newArticle')]);
      const newCategoryBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => openArticleEditor(null, true) }, [ui.icon('folder-plus', { size: 14 }), t('structure.newCategory')]);

      toolbar.append(
        ui.el('div', { class: 'rr-toolbar__left' }, [clangSelect]),
        ui.el('div', { class: 'rr-toolbar__right' }, [newArticleBtn, newCategoryBtn]),
      );
    }

    // ---- tree (left pane) ----------------------------------------------------

    async function loadCategoryChildren(parentId) {
      if (s.treeChildren.has(parentId)) return s.treeChildren.get(parentId);
      const res = unwrapList(await proxy.get('structure/articles', {
        'filter[parent_id]': parentId,
        'filter[is_category]': 1,
        'filter[clang_id]': s.clangId,
        per_page: 200,
      }));
      for (const c of res.data) s.categoriesById.set(c.id, c);
      s.treeChildren.set(parentId, res.data);
      return res.data;
    }

    function invalidateNode(parentId) {
      s.treeChildren.delete(parentId);
    }

    function buildTreeNodeEl(node, depth) {
      const isExpanded = s.expandedIds.has(node.id);
      const isSelected = s.selectedId === node.id;

      const toggle = ui.el('button', { class: 'rr-tree__toggle', type: 'button', 'aria-label': 'toggle' }, ui.icon(isExpanded ? 'chevron-down' : 'chevron-right', { size: 14 }));
      toggle.addEventListener('click', async (e) => {
        e.stopPropagation();
        if (isExpanded) {
          s.expandedIds.delete(node.id);
        } else {
          s.expandedIds.add(node.id);
          await loadCategoryChildren(node.id);
        }
        await renderTree();
      });

      const rowEl = ui.el('div', {
        class: 'rr-tree__row' + (isSelected ? ' rr-tree__row--active' : ''),
        style: `padding-left:${depth * 16 + 6}px`,
      }, [toggle, ui.icon('folder', { size: 14, className: 'rr-tree__icon' }), ui.el('span', { class: 'rr-tree__label' }, node.name)]);
      rowEl.addEventListener('click', () => selectCategory(node.id));

      const branch = ui.el('div', { class: 'rr-tree__branch' }, [rowEl]);
      if (isExpanded) {
        const children = s.treeChildren.get(node.id) || [];
        const childWrap = ui.el('div', { class: 'rr-tree__children' });
        if (!children.length) {
          childWrap.append(ui.el('div', { class: 'rr-tree__empty', style: `padding-left:${(depth + 1) * 16 + 26}px` }, t('common.empty')));
        } else {
          for (const child of children) childWrap.append(buildTreeNodeEl(child, depth + 1));
        }
        branch.append(childWrap);
      }
      return branch;
    }

    async function renderTree() {
      treeEl.innerHTML = '';
      const rootChildren = await loadCategoryChildren(0);
      const rootRow = ui.el('div', {
        class: 'rr-tree__row rr-tree__row--root' + (s.selectedId === 0 ? ' rr-tree__row--active' : ''),
      }, [ui.icon('home', { size: 14, className: 'rr-tree__icon' }), ui.el('span', { class: 'rr-tree__label' }, t('structure.root'))]);
      rootRow.addEventListener('click', () => selectCategory(0));
      treeEl.append(rootRow);
      for (const node of rootChildren) treeEl.append(buildTreeNodeEl(node, 0));
    }

    async function selectCategory(id) {
      s.selectedId = id;
      s.page = 1;
      if (id !== 0 && !s.expandedIds.has(id)) {
        s.expandedIds.add(id);
        await loadCategoryChildren(id);
      }
      await renderTree();
      await goToList();
    }

    function breadcrumbPath(id) {
      const path = [];
      let current = id;
      while (current && current !== 0) {
        const node = s.categoriesById.get(current);
        if (!node) break;
        path.unshift(node);
        current = node.parent_id;
      }
      return path;
    }

    function renderBreadcrumb() {
      const path = breadcrumbPath(s.selectedId);
      const crumb = ui.el('div', { class: 'rr-breadcrumb' });
      const rootLink = ui.el('a', { href: '#' }, t('structure.root'));
      rootLink.addEventListener('click', (e) => { e.preventDefault(); selectCategory(0); });
      crumb.append(rootLink);
      for (const entry of path) {
        crumb.append(ui.icon('chevron-right', { size: 12, className: 'rr-breadcrumb__sep' }));
        const link = ui.el('a', { href: '#' }, entry.name);
        link.addEventListener('click', (e) => { e.preventDefault(); selectCategory(entry.id); });
        crumb.append(link);
      }
      return crumb;
    }

    // ---- content (right pane) -------------------------------------------------

    async function goToList() {
      s.view = 'list';
      s.articleRow = null;
      await renderContent();
    }

    async function renderContent() {
      renderToolbar();
      contentEl.innerHTML = '';

      if (s.view === 'article' && s.articleRow) {
        await renderArticleDetail();
        return;
      }

      contentEl.append(renderBreadcrumb());
      const listBody = ui.el('div', { class: 'rr-page-body' });
      contentEl.append(listBody);
      listBody.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));

      let startArticleRow = null;
      if (s.selectedId !== 0) {
        try {
          startArticleRow = await proxy.get(`structure/articles/${s.selectedId}`);
        } catch { /* not fatal — still show children */ }
      }

      let rows = [];
      let meta = {};
      try {
        const res = unwrapList(await proxy.get('structure/articles', {
          'filter[parent_id]': s.selectedId,
          'filter[clang_id]': s.clangId,
          per_page: 50,
          page: s.page,
        }));
        rows = res.data;
        meta = res.meta || {};
      } catch (err) {
        listBody.innerHTML = '';
        listBody.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }

      listBody.innerHTML = '';

      if (startArticleRow) {
        listBody.append(renderStartArticleBanner(startArticleRow));
      }

      ui.renderTable(listBody, {
        columns: [
          { key: 'id', label: 'ID' },
          { key: 'name', label: t('common.name'), render: (row) => nameLink(row) },
          { key: 'priority', label: t('structure.priority'), render: (row) => (isCategoryRow(row) ? row.catpriority : row.priority) },
          { key: 'status', label: t('common.status'), render: (row) => (Number(row.status) ? t('common.active') : t('common.inactive')) },
          { key: 'actions', label: t('common.actions'), render: (row) => actionButtons(row) },
        ],
        rows,
        emptyText: t('common.empty'),
        pagination: meta.pages > 1 ? { page: meta.page || s.page, pages: meta.pages, onPage: (p) => { s.page = p; renderContent(); } } : null,
      });

      function nameLink(row) {
        const isCat = isCategoryRow(row);
        const a = ui.el('a', { href: '#', class: 'rr-row-link' }, [ui.icon(isCat ? 'folder' : 'file-text', { size: 14 }), ' ', row.name]);
        a.addEventListener('click', (e) => {
          e.preventDefault();
          if (isCat) {
            selectCategory(row.id);
          } else {
            openArticleDetail(row);
          }
        });
        return a;
      }

      function actionButtons(row) {
        const isCat = isCategoryRow(row);
        // A category is itself an article (its "start article") with its own
        // editable content — this is a direct shortcut so editing it doesn't
        // require navigating into the category first to reach the banner.
        const contentBtn = isCat
          ? ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon', type: 'button', 'data-stop-row': true, title: t('structure.openSlices') }, ui.icon('file-text', { size: 14 }))
          : null;
        if (contentBtn) {
          contentBtn.addEventListener('click', (e) => { e.stopPropagation(); openArticleDetail(row); });
        }
        const metaBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon', type: 'button', 'data-stop-row': true, title: t('metainfo.values') }, ui.icon('info', { size: 14 }));
        metaBtn.addEventListener('click', (e) => {
          e.stopPropagation();
          const kind = isCat ? 'categories' : 'articles';
          openMetainfoValuesEditor(ctx, {
            prefix: isCat ? 'cat_' : 'art_',
            ownerPath: `structure/${kind}/${row.id}/metainfo`,
            query: { clang_id: s.clangId },
            title: `${t('metainfo.values')} — ${row.name}`,
          });
        });
        const edit = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon', type: 'button', 'data-stop-row': true, title: t('common.edit') }, ui.icon('pencil', { size: 14 }));
        edit.addEventListener('click', (e) => { e.stopPropagation(); openArticleEditor(row, isCat); });
        const del = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon rr-btn--danger', type: 'button', 'data-stop-row': true, title: t('common.delete') }, ui.icon('trash-2', { size: 14 }));
        del.addEventListener('click', async (e) => {
          e.stopPropagation();
          const ok = await ui.confirmModal(t('common.confirmDelete', { name: row.name }));
          if (!ok) return;
          try {
            const kind = isCat ? 'categories' : 'articles';
            await proxy.del(`structure/${kind}/${row.id}`);
            if (isCat) invalidateNode(s.selectedId);
            toast.success(t('toast.deleted'));
            if (isCat) await renderTree();
            renderContent();
          } catch (err) {
            toast.error(t('toast.error', { message: err.message }));
          }
        });
        return ui.el('span', { class: 'rr-row-actions' }, [contentBtn, metaBtn, edit, del].filter(Boolean));
      }
    }

    function renderStartArticleBanner(row) {
      const openBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('structure.openSlices'));
      openBtn.addEventListener('click', () => openArticleDetail(row));
      const metaBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon', type: 'button', title: t('metainfo.values') }, ui.icon('info', { size: 14 }));
      metaBtn.addEventListener('click', () => openMetainfoValuesEditor(ctx, {
        prefix: 'cat_',
        ownerPath: `structure/categories/${row.id}/metainfo`,
        query: { clang_id: s.clangId },
        title: `${t('metainfo.values')} — ${row.name}`,
      }));
      return ui.el('div', { class: 'rr-start-article' }, [
        ui.el('div', { class: 'rr-start-article__label' }, [ui.icon('file-text', { size: 14 }), ` ${t('structure.isStartArticle')}: ${row.name}`]),
        ui.el('div', { class: 'rr-start-article__actions' }, [metaBtn, openBtn]),
      ]);
    }

    function templateOptions() {
      return [{ value: '', label: '—' }, ...s.templates.map((tpl) => ({ value: String(tpl.id), label: tpl.name }))];
    }

    function openArticleEditor(row, isCategory) {
      const fields = [
        { name: 'name', label: t('common.name'), required: true, value: row?.name },
        { name: 'priority', label: t('structure.priority'), type: 'number', value: (isCategory ? row?.catpriority : row?.priority) ?? 0 },
        { name: 'status', label: t('common.active'), type: 'checkbox', value: row ? row.status : 1 },
      ];
      if (!row) {
        fields.push({ name: 'template_id', label: t('structure.template'), type: 'select', options: templateOptions() });
      }

      const form = ui.buildForm(fields);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        const values = form.getValues();
        try {
          if (row) {
            const kind = isCategory ? 'categories' : 'articles';
            await proxy.put(`structure/${kind}/${row.id}`, { name: values.name, priority: values.priority, status: values.status });
          } else {
            const kind = isCategory ? 'categories' : 'articles';
            await proxy.post(`structure/${kind}`, {
              name: values.name,
              priority: values.priority,
              category_id: s.selectedId,
              status: values.status,
              template_id: values.template_id ? Number(values.template_id) : null,
            });
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          if (isCategory) {
            invalidateNode(s.selectedId);
            await renderTree();
          }
          renderContent();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      ui.openModal({ title: row ? row.name : (isCategory ? t('structure.newCategory') : t('structure.newArticle')), body: form.el });
    }

    // ---- article detail + slices --------------------------------------------

    function openArticleDetail(row) {
      s.view = 'article';
      s.articleRow = row;
      renderContent();
    }

    async function renderArticleDetail() {
      const row = s.articleRow;
      const back = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => goToList() }, [ui.icon('chevron-left', { size: 14 }), t('structure.backToList')]);
      contentEl.append(back);

      contentEl.append(ui.el('h2', {}, [ui.icon('file-text', { size: 18 }), ` ${row.name}`]));
      const slicesContainer = ui.el('div', { class: 'rr-slices' });
      const addSliceBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: () => openSliceEditor(row.id, null) }, [ui.icon('plus', { size: 14 }), t('structure.newSlice')]);
      contentEl.append(ui.el('div', { class: 'rr-toolbar' }, [ui.el('h3', {}, t('structure.slices')), addSliceBtn]), slicesContainer);

      await loadSlices(row.id, slicesContainer);
    }

    async function loadSlices(articleId, slicesContainer) {
      slicesContainer.innerHTML = '';
      slicesContainer.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));
      try {
        const res = unwrapList(await proxy.get(`structure/articles/${articleId}/slices`, { clang_id: s.clangId, revision: 0, per_page: 100 }));
        slicesContainer.innerHTML = '';
        if (!res.data.length) {
          slicesContainer.append(ui.el('p', { class: 'rr-empty' }, t('common.empty')));
          return;
        }
        for (const slice of res.data) {
          const editBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon', type: 'button', title: t('common.edit') }, ui.icon('pencil', { size: 14 }));
          editBtn.addEventListener('click', () => openSliceEditor(articleId, slice));
          const delBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--icon rr-btn--danger', type: 'button', title: t('common.delete') }, ui.icon('trash-2', { size: 14 }));
          delBtn.addEventListener('click', async () => {
            const ok = await ui.confirmModal(t('common.confirmDeleteGeneric'));
            if (!ok) return;
            try {
              await proxy.del(`structure/articles/${articleId}/slices/${slice.id}`);
              toast.success(t('toast.deleted'));
              loadSlices(articleId, slicesContainer);
            } catch (err) {
              toast.error(t('toast.error', { message: err.message }));
            }
          });
          slicesContainer.append(ui.el('div', { class: 'rr-slice-card' }, [
            ui.el('div', {}, [
              ui.el('strong', {}, `#${slice.id}`),
              ' ',
              ui.el('span', { class: 'rr-muted' }, `${t('structure.module')} ${slice.module_id} · ctype ${slice.ctype_id}`),
            ]),
            ui.el('div', { class: 'rr-row-actions' }, [editBtn, delBtn]),
          ]));
        }
      } catch (err) {
        slicesContainer.innerHTML = '';
        slicesContainer.append(ui.el('p', { class: 'rr-empty' }, err.message));
      }
    }

    async function openSliceEditor(articleId, slice) {
      let moduleOptions = [];
      try {
        const mods = unwrapList(await proxy.get('modules', { per_page: 200 }));
        moduleOptions = mods.data.map((m) => ({ value: String(m.id), label: m.name }));
      } catch { /* modules may be unreadable; still allow manual module_id entry via first field */ }

      const moduleId = slice ? slice.module_id : (moduleOptions[0] ? Number(moduleOptions[0].value) : null);

      async function renderFieldsFor(modId) {
        let scan = { value: new Map(), media: new Map(), medialist: new Map(), link: new Map(), linklist: new Map() };
        try {
          const mod = await proxy.get(`modules/${modId}`);
          scan = scanModuleFields(mod.input || '');
        } catch { /* fall through to generic fields */ }
        return buildSliceFieldDefs(scan, slice || {});
      }

      const moduleSelect = ui.el('select', { class: 'rr-select' });
      for (const opt of moduleOptions) {
        const optEl = ui.el('option', { value: opt.value }, opt.label);
        if (Number(opt.value) === moduleId) optEl.selected = true;
        moduleSelect.append(optEl);
      }

      const fieldsHost = ui.el('div', { class: 'rr-slice-fields' });
      const ctypeInput = ui.el('input', { type: 'number', value: slice?.ctype_id ?? 1, class: 'rr-input rr-input--sm' });
      const revisionSelect = ui.el('select', { class: 'rr-select' }, [
        ui.el('option', { value: '0' }, t('structure.revisionLive')),
        ui.el('option', { value: '1' }, t('structure.revisionWorking')),
      ]);
      revisionSelect.value = String(slice?.revision ?? 0);

      let currentForm = null;

      async function rebuildFields() {
        fieldsHost.innerHTML = '';
        const defs = await renderFieldsFor(moduleSelect.value || moduleId);
        currentForm = ui.buildForm(defs);
        fieldsHost.append(currentForm.el);
      }

      moduleSelect.addEventListener('change', rebuildFields);
      await rebuildFields();

      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));

      saveBtn.addEventListener('click', async () => {
        const values = currentForm.getValues();
        const payload = {
          module_id: Number(moduleSelect.value || moduleId),
          ctype_id: Number(ctypeInput.value || 1),
          clang_id: s.clangId,
          revision: Number(revisionSelect.value),
          ...values,
        };
        try {
          if (slice) {
            await proxy.put(`structure/articles/${articleId}/slices/${slice.id}`, values);
          } else {
            await proxy.post(`structure/articles/${articleId}/slices`, payload);
          }
          ui.closeModal();
          toast.success(t('toast.saved'));
          const slicesContainer = contentEl.querySelector('.rr-slices');
          if (slicesContainer) loadSlices(articleId, slicesContainer);
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      const meta = ui.el('div', { class: 'rr-form__row rr-form__row--inline' }, [
        ui.el('label', {}, [t('structure.module'), moduleSelect]),
        ui.el('label', {}, ['ctype', ctypeInput]),
        ui.el('label', {}, [t('structure.revision'), revisionSelect]),
      ]);

      ui.openModal({
        title: slice ? `${t('common.edit')} #${slice.id}` : t('structure.newSlice'),
        wide: true,
        body: ui.el('div', {}, [meta, fieldsHost]),
        actions: [cancelBtn, saveBtn],
      });
    }

    await renderTree();
    await goToList();
  },
};
