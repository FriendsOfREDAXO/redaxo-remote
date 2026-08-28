/**
 * The extensibility point: a new page is one file matching the page-module
 * contract (see any pages/*.js for the shape) plus one entry here.
 * Nothing else in the app needs to change.
 */
export const pages = [
  { id: 'dashboard', titleKey: 'nav.dashboard', icon: 'layout-dashboard', needsInstance: true, load: () => import('./dashboard.js') },
  { id: 'instances', titleKey: 'nav.instances', icon: 'server', needsInstance: false, load: () => import('./instances.js') },
  { id: 'structure', titleKey: 'nav.structure', icon: 'folder', needsInstance: true, load: () => import('./structure.js') },
  { id: 'media', titleKey: 'nav.media', icon: 'image', needsInstance: true, load: () => import('./media.js') },
  { id: 'templates', titleKey: 'nav.templates', icon: 'layout-template', needsInstance: true, load: () => import('./templates.js') },
  { id: 'modules', titleKey: 'nav.modules', icon: 'puzzle', needsInstance: true, load: () => import('./modules.js') },
  { id: 'users', titleKey: 'nav.users', icon: 'users', needsInstance: true, load: () => import('./users.js') },
  { id: 'clangs', titleKey: 'nav.clangs', icon: 'languages', needsInstance: true, load: () => import('./clangs.js') },
  { id: 'metainfo', titleKey: 'nav.metainfo', icon: 'database', needsInstance: true, load: () => import('./metainfo.js') },
  { id: 'search', titleKey: 'nav.search', icon: 'search', needsInstance: true, load: () => import('./search.js') },
  { id: 'apilog', titleKey: 'nav.apilog', icon: 'list', needsInstance: false, load: () => import('./apilog.js') },
  { id: 'capabilities', titleKey: 'nav.capabilities', icon: 'shield-check', needsInstance: true, load: () => import('./capabilities.js') },
];

export function findPage(id) {
  return pages.find((p) => p.id === id) || null;
}

export const DEFAULT_PAGE = 'dashboard';
