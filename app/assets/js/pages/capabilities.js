import { t } from '../i18n.js';

export default {
  id: 'capabilities',
  title: 'nav.capabilities',
  needsInstance: true,

  async mount(container, ctx) {
    const { ui, proxy, toast } = ctx;

    container.append(
      ui.el('div', { class: 'rr-page-header' }, [ui.el('h1', {}, t('capabilities.title'))]),
      ui.el('p', { class: 'rr-page-intro' }, t('capabilities.intro')),
    );

    const body = ui.el('div', { class: 'rr-page-body' });
    container.append(body);
    body.append(ui.el('p', { class: 'rr-empty' }, t('common.loadingList')));

    let report;
    try {
      report = await proxy.get('me', { format: 'compact' });
    } catch (err) {
      body.innerHTML = '';
      body.append(ui.el('p', { class: 'rr-empty' }, err.message));
      return;
    }

    body.innerHTML = '';

    const auth = report.meta?.auth || {};
    const authLine = auth.type === 'bearer'
      ? `Bearer — ${auth.token_name || ''}`
      : (auth.type === 'backend_session' ? `Backend — ${auth.login || ''}` : auth.type || '');

    body.append(ui.el('div', { class: 'rr-capabilities-meta' }, [
      ui.el('div', {}, authLine),
      ui.el('div', {}, t('capabilities.scopesCount', { count: report.endpoints?.length ?? 0 })),
    ]));

    const groups = new Map();
    for (const ep of report.endpoints || []) {
      const tag = (ep.tags && ep.tags[0]) || 'default';
      if (!groups.has(tag)) groups.set(tag, []);
      groups.get(tag).push(ep);
    }

    for (const [tag, endpoints] of [...groups.entries()].sort(([a], [b]) => a.localeCompare(b))) {
      const list = ui.el('div', { class: 'rr-capability-group' }, [ui.el('h3', {}, tag)]);
      for (const ep of endpoints) {
        list.append(ui.el('div', { class: 'rr-capability-row' }, [
          ui.el('span', { class: 'rr-capability-row__methods' }, (ep.methods || []).join(', ')),
          ui.el('span', { class: 'rr-capability-row__path' }, ep.path),
          ui.el('span', { class: 'rr-capability-row__scope rr-muted' }, ep.scope),
        ]));
      }
      body.append(list);
    }

    const openapiBtn = ui.el('button', { class: 'rr-btn rr-btn--sm', type: 'button' }, t('capabilities.openapi'));
    openapiBtn.addEventListener('click', async () => {
      try {
        const spec = await proxy.get('me', { format: 'openapi' });
        ui.openModal({
          title: 'OpenAPI',
          wide: true,
          body: ui.el('pre', { class: 'rr-code-block' }, JSON.stringify(spec, null, 2)),
        });
      } catch (err) {
        toast.error(err.message);
      }
    });
    body.append(openapiBtn);
  },
};
