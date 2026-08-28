import { t } from '../i18n.js';
import { openMetainfoValuesEditor } from '../metainfo-shared.js';
import { unwrapList } from '../api-shape.js';

const CHUNK_THRESHOLD = 8 * 1024 * 1024; // 8 MiB
const CHUNK_SIZE = 4 * 1024 * 1024; // 4 MiB

function resumeKey(instanceId, filename, size) {
  return `rr_upload_${instanceId}_${filename}_${size}`;
}

async function chunkedUpload(ctx, file, meta, onProgress) {
  const { proxy, state } = ctx;
  const instanceId = state.get('activeInstanceId');
  const key = resumeKey(instanceId, file.name, file.size);
  let uploadId = null;
  let sentChunks = new Set();

  const saved = localStorage.getItem(key);
  if (saved) {
    try {
      const parsed = JSON.parse(saved);
      const status = await proxy.get(`media/upload/${parsed.upload_id}`);
      uploadId = parsed.upload_id;
      sentChunks = new Set(status.chunks || []);
    } catch {
      uploadId = null;
    }
  }

  if (!uploadId) {
    const init = await proxy.post('media/upload', {
      filename: file.name,
      size: file.size,
      category_id: meta.category_id || 0,
      title: meta.title || '',
      permitted_only: 0,
    });
    uploadId = init.upload_id;
    localStorage.setItem(key, JSON.stringify({ upload_id: uploadId }));
  }

  const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
  for (let i = 0; i < totalChunks; i++) {
    if (sentChunks.has(i)) continue;
    const start = i * CHUNK_SIZE;
    const blob = file.slice(start, start + CHUNK_SIZE);
    await proxy.putRaw(`media/upload/${uploadId}/chunk/${i}`, blob, {
      onProgress: (p) => onProgress((i + p) / totalChunks),
    });
    onProgress((i + 1) / totalChunks);
  }

  const result = await proxy.post(`media/upload/${uploadId}/finalize`);
  localStorage.removeItem(key);
  return result;
}

export default {
  id: 'media',
  title: 'nav.media',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast, state } = ctx;

    const s = {
      categoryStack: [{ id: 0, name: t('structure.root') }],
      term: '',
      page: 1,
    };

    container.append(ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('media.title'))]));
    const toolbar = ui.el('div', { class: 'rr-toolbar' });
    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(toolbar, body);

    function currentCategoryId() {
      return s.categoryStack[s.categoryStack.length - 1].id;
    }

    function renderToolbar() {
      toolbar.innerHTML = '';

      const breadcrumb = ui.el('div', { class: 'rr-breadcrumb' });
      s.categoryStack.forEach((entry, i) => {
        if (i > 0) breadcrumb.append(ui.el('span', {}, ' / '));
        const link = ui.el('a', { href: '#' }, entry.name);
        link.addEventListener('click', (e) => {
          e.preventDefault();
          s.categoryStack = s.categoryStack.slice(0, i + 1);
          s.page = 1;
          renderView();
        });
        breadcrumb.append(link);
      });

      const search = ui.el('input', { type: 'search', class: 'rr-input', placeholder: t('media.searchPlaceholder'), value: s.term });
      search.addEventListener('input', ui.debounce(() => {
        s.term = search.value;
        s.page = 1;
        renderView();
      }, 300));

      const newCatBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button', onClick: openCategoryEditor }, t('media.newCategory'));
      const uploadBtn = ui.el('button', { class: 'rr-btn rr-btn--sm rr-btn--primary', type: 'button', onClick: openUploadModal }, t('media.upload'));

      toolbar.append(
        ui.el('div', { class: 'rr-toolbar__left' }, [breadcrumb, search]),
        ui.el('div', { class: 'rr-toolbar__right' }, [newCatBtn, uploadBtn]),
      );
    }

    async function renderView() {
      renderToolbar();
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));

      let categories = [];
      let media = [];
      let meta = {};
      try {
        if (!s.term) {
          const catRes = unwrapList(await proxy.get('media/category', { 'filter[category_id]': currentCategoryId(), per_page: 100 }));
          categories = catRes.data;
        }
        const mediaRes = unwrapList(await proxy.get('media', {
          'filter[category_id]': s.term ? undefined : currentCategoryId(),
          'filter[term]': s.term || undefined,
          per_page: 40,
          page: s.page,
        }));
        media = mediaRes.data;
        meta = mediaRes.meta || {};
      } catch (err) {
        body.innerHTML = '';
        body.append(ui.el('p', { class: 'rr-empty' }, err.message));
        return;
      }

      body.innerHTML = '';
      const grid = ui.el('div', { class: 'rr-media-grid' });

      for (const cat of categories) {
        const card = ui.el('div', { class: 'rr-media-card rr-media-card--folder' }, [
          ui.el('div', { class: 'rr-media-card__icon' }, ui.icon('folder', { size: 32 })),
          ui.el('div', { class: 'rr-media-card__name' }, cat.name),
        ]);
        card.addEventListener('click', () => {
          s.categoryStack = [...s.categoryStack, { id: cat.id, name: cat.name }];
          s.page = 1;
          renderView();
        });
        grid.append(card);
      }

      for (const m of media) {
        const isImage = /\.(jpe?g|png|gif|webp|svg)$/i.test(m.filename || '');
        const thumb = isImage
          ? ui.el('img', { class: 'rr-media-card__thumb', src: proxy.fileUrl(`media/${encodeURIComponent(m.filename)}/file`), loading: 'lazy' })
          : ui.el('div', { class: 'rr-media-card__icon' }, ui.icon('file-text', { size: 32 }));
        const card = ui.el('div', { class: 'rr-media-card' }, [
          thumb,
          ui.el('div', { class: 'rr-media-card__name' }, m.filename),
        ]);
        card.addEventListener('click', () => openDetail(m.filename));
        grid.append(card);
      }

      if (!categories.length && !media.length) {
        body.append(ui.el('p', { class: 'rr-empty' }, t('common.empty')));
      } else {
        body.append(grid);
        if (meta.pages > 1) {
          body.append(ui.renderPagination({ page: meta.page || s.page, pages: meta.pages, onPage: (p) => { s.page = p; renderView(); } }));
        }
      }
    }

    function openCategoryEditor() {
      const form = ui.buildForm([{ name: 'name', label: t('common.name'), required: true }]);
      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
      form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));
      form.el.addEventListener('submit', async (e) => {
        e.preventDefault();
        try {
          await proxy.post('media/category', { name: form.getValues().name, parent_id: currentCategoryId() });
          ui.closeModal();
          toast.success(t('toast.saved'));
          renderView();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });
      ui.openModal({ title: t('media.newCategory'), body: form.el });
    }

    function openUploadModal() {
      const fileInput = ui.el('input', { type: 'file', required: true });
      const titleInput = ui.el('input', { type: 'text', class: 'rr-input', placeholder: t('media.title.field') });
      const progressBar = ui.el('div', { class: 'rr-progress' }, ui.el('div', { class: 'rr-progress__bar' }));
      const status = ui.el('div', { class: 'rr-form__help' });
      progressBar.style.display = 'none';

      const uploadBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button' }, t('media.upload'));
      const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));

      uploadBtn.addEventListener('click', async () => {
        const file = fileInput.files[0];
        if (!file) return;
        uploadBtn.disabled = true;
        progressBar.style.display = '';
        const bar = progressBar.querySelector('.rr-progress__bar');

        try {
          if (file.size > CHUNK_THRESHOLD) {
            status.textContent = t('media.uploadChunked');
            await chunkedUpload(ctx, file, { category_id: currentCategoryId(), title: titleInput.value }, (p) => {
              bar.style.width = `${Math.round(p * 100)}%`;
              status.textContent = t('media.uploadProgress', { percent: Math.round(p * 100) });
            });
          } else {
            const formData = new FormData();
            formData.append('file', file);
            formData.append('category_id', String(currentCategoryId()));
            formData.append('title', titleInput.value || '');
            await proxy.upload('media', formData, {
              onProgress: (p) => {
                bar.style.width = `${Math.round(p * 100)}%`;
                status.textContent = t('media.uploadProgress', { percent: Math.round(p * 100) });
              },
            });
          }
          toast.success(t('media.uploadDone'));
          ui.closeModal();
          renderView();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
          uploadBtn.disabled = false;
        }
      });

      ui.openModal({
        title: t('media.upload'),
        body: ui.el('div', { class: 'rr-form' }, [
          ui.el('div', { class: 'rr-form__row' }, [ui.el('label', {}, t('media.filename')), fileInput]),
          ui.el('div', { class: 'rr-form__row' }, [ui.el('label', {}, t('media.title.field')), titleInput]),
          progressBar,
          status,
        ]),
        actions: [cancelBtn, uploadBtn],
      });
    }

    async function openDetail(filename) {
      let info;
      try {
        info = await proxy.get(`media/${encodeURIComponent(filename)}/info`);
      } catch (err) {
        toast.error(err.message);
        return;
      }

      const isImage = /\.(jpe?g|png|gif|webp|svg)$/i.test(filename);
      const preview = isImage
        ? ui.el('img', { class: 'rr-media-detail__preview', src: proxy.fileUrl(`media/${encodeURIComponent(filename)}/file`) })
        : null;

      const form = ui.buildForm([
        { name: 'title', label: t('media.title.field'), value: info.title },
      ]);

      const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'button' }, t('common.save'));
      const metaBtn = ui.el('button', { class: 'rr-btn', type: 'button' }, t('metainfo.values'));
      metaBtn.addEventListener('click', () => openMetainfoValuesEditor(ctx, {
        prefix: 'med_',
        ownerPath: `media/${encodeURIComponent(filename)}/metainfo`,
        title: `${t('metainfo.values')} — ${filename}`,
      }));
      const deleteBtn = ui.el('button', { class: 'rr-btn rr-btn--danger', type: 'button' }, t('common.delete'));
      const closeBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.close'));

      saveBtn.addEventListener('click', async () => {
        try {
          await proxy.put(`media/${encodeURIComponent(filename)}/update`, { title: form.getValues().title });
          toast.success(t('toast.saved'));
          ui.closeModal();
          renderView();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      deleteBtn.addEventListener('click', async () => {
        const ok = await ui.confirmModal(t('common.confirmDelete', { name: filename }));
        if (!ok) return;
        try {
          await proxy.del(`media/${encodeURIComponent(filename)}/delete`);
          toast.success(t('toast.deleted'));
          ui.closeModal();
          renderView();
        } catch (err) {
          toast.error(t('toast.error', { message: err.message }));
        }
      });

      const metaList = ui.el('dl', { class: 'rr-detail-meta' }, [
        ui.el('dt', {}, t('media.filetype')), ui.el('dd', {}, info.filetype || ''),
        ui.el('dt', {}, t('media.filesize')), ui.el('dd', {}, ui.formatSize(info.filesize)),
        ui.el('dt', {}, t('media.inUse')), ui.el('dd', {}, info.is_in_use ? t('common.yes') : t('common.no')),
      ]);

      ui.openModal({
        title: filename,
        wide: true,
        body: ui.el('div', { class: 'rr-media-detail' }, [preview, metaList, form.el]),
        actions: [closeBtn, metaBtn, deleteBtn, saveBtn],
      });
    }

    await renderView();
  },
};
