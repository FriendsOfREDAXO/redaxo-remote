import { t } from './i18n.js';

// Cached per (prefix) for the lifetime of the page — cleared when the
// Metainfo field-definitions page itself changes something.
const cache = new Map();

export async function getFieldsByPrefix(ctx, prefix) {
  if (cache.has(prefix)) return cache.get(prefix);
  const res = await ctx.proxy.get('metainfo/fields', { 'filter[prefix]': prefix, per_page: 200 });
  const data = Array.isArray(res) ? res : (res.data || []);
  cache.set(prefix, data);
  return data;
}

export function clearMetainfoFieldsCache() {
  cache.clear();
}

/**
 * Opens a modal that loads and edits the metainfo values for one owner
 * (article/category/media file/clang), driven by the field definitions
 * for the given prefix. Used inline from structure.js, media.js, clangs.js.
 *
 * @param {{prefix: 'art_'|'cat_'|'med_'|'clang_', ownerPath: string, query?: object, title: string}} opts
 */
export async function openMetainfoValuesEditor(ctx, { prefix, ownerPath, query = {}, title }) {
  const { ui, proxy, toast } = ctx;

  let fields;
  try {
    fields = await getFieldsByPrefix(ctx, prefix);
  } catch (err) {
    toast.error(err.message);
    return;
  }

  if (!fields.length) {
    ui.openModal({ title, body: ui.el('p', { class: 'rr-empty' }, t('common.empty')) });
    return;
  }

  let values = {};
  try {
    values = (await proxy.get(ownerPath, query)) || {};
  } catch (err) {
    toast.error(err.message);
    return;
  }

  const formFields = fields.map((f) => ({
    name: f.name,
    label: f.title || f.name,
    type: 'text',
    value: values[f.name] ?? '',
  }));

  const form = ui.buildForm(formFields);
  const saveBtn = ui.el('button', { class: 'rr-btn rr-btn--primary', type: 'submit' }, t('common.save'));
  const cancelBtn = ui.el('button', { class: 'rr-btn', type: 'button', onClick: () => ui.closeModal() }, t('common.cancel'));
  form.el.append(ui.el('div', { class: 'rr-form__actions' }, [cancelBtn, saveBtn]));

  form.el.addEventListener('submit', async (e) => {
    e.preventDefault();
    try {
      await proxy.put(ownerPath, form.getValues(), query);
      ui.closeModal();
      toast.success(t('toast.saved'));
    } catch (err) {
      toast.error(t('toast.error', { message: err.message }));
    }
  });

  ui.openModal({ title, body: form.el });
}
