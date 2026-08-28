// Central translation dictionary for the SPA. Every page module renders
// user-facing text through t(key, params) instead of hardcoding a language,
// so adding a language later is "add a key set", not "hunt through files".

const dictionaries = {
  de: {
    'nav.dashboard': 'Dashboard',
    'nav.instances': 'Instanzen',
    'nav.structure': 'Struktur',
    'nav.media': 'Medien',
    'nav.templates': 'Templates',
    'nav.modules': 'Module',
    'nav.users': 'Benutzer',
    'nav.clangs': 'Sprachen',
    'nav.metainfo': 'Metainfo-Felder',
    'nav.search': 'Suche',
    'nav.apilog': 'API-Log',
    'nav.capabilities': 'API-Fähigkeiten',

    'app.title': 'REDAXO Remote',
    'app.logout': 'Abmelden',
    'app.noInstance.title': 'Keine Instanz ausgewählt',
    'app.noInstance.body': 'Wähle links oben eine REDAXO-Instanz aus oder lege eine neue an.',
    'app.noInstance.cta': 'Zu den Instanzen',
    'app.loading': 'Lädt…',
    'app.loadError': 'Fehler beim Laden: {message}',

    'common.save': 'Speichern',
    'common.cancel': 'Abbrechen',
    'common.delete': 'Löschen',
    'common.edit': 'Bearbeiten',
    'common.new': 'Neu',
    'common.close': 'Schließen',
    'common.search': 'Suchen',
    'common.name': 'Name',
    'common.actions': 'Aktionen',
    'common.status': 'Status',
    'common.active': 'Aktiv',
    'common.inactive': 'Inaktiv',
    'common.yes': 'Ja',
    'common.no': 'Nein',
    'common.confirmDelete': '„{name}" wirklich löschen?',
    'common.confirmDeleteGeneric': 'Wirklich löschen?',
    'common.loadingList': 'Lade Liste…',
    'common.empty': 'Keine Einträge gefunden.',
    'common.page': 'Seite {page} von {pages}',
    'common.prev': 'Zurück',
    'common.next': 'Weiter',
    'common.optional': 'optional',
    'common.required': 'erforderlich',
    'common.copy': 'Kopieren',
    'common.copied': 'Kopiert!',
    'common.refresh': 'Aktualisieren',

    'toast.saved': 'Gespeichert.',
    'toast.deleted': 'Gelöscht.',
    'toast.error': 'Fehler: {message}',

    'instances.title': 'REDAXO-Instanzen',
    'instances.intro': 'Verwalte mehrere REDAXO-Präsenzen zentral. Tokens werden verschlüsselt auf dem Server abgelegt und nie an den Browser zurückgegeben.',
    'instances.new': 'Neue Instanz',
    'instances.name': 'Name',
    'instances.baseUrl': 'Basis-URL',
    'instances.baseUrlHelp': 'z.B. https://cms.example.com (ohne /api)',
    'instances.token': 'Bearer-Token',
    'instances.tokenHelp': 'Im REDAXO-Backend unter API → Token erstellen.',
    'instances.tokenKeep': 'Leer lassen, um das bestehende Token zu behalten.',
    'instances.notes': 'Notizen',
    'instances.color': 'Farbe',
    'instances.activate': 'Aktivieren',
    'instances.active': 'Aktiv',
    'instances.test': 'Verbindung testen',
    'instances.testing': 'Teste…',
    'instances.testOk': 'Erreichbar — {count} Endpunkte erlaubt.',
    'instances.testFail': 'Nicht erreichbar: {message}',
    'instances.none': 'Noch keine Instanz angelegt.',
    'instances.tokenPreview': 'Token',

    'dashboard.welcome': 'Willkommen zurück',
    'dashboard.recentArticles': 'Neueste Artikel',
    'dashboard.recentMedia': 'Neueste Medien',
    'dashboard.counts': 'Überblick',
    'dashboard.articles': 'Artikel',
    'dashboard.categories': 'Kategorien',
    'dashboard.mediaFiles': 'Mediendateien',
    'dashboard.templates': 'Templates',
    'dashboard.modules': 'Module',
    'dashboard.users': 'Benutzer',

    'structure.title': 'Struktur',
    'structure.articles': 'Artikel & Kategorien',
    'structure.parent': 'Übergeordnet',
    'structure.root': 'Wurzel',
    'structure.newArticle': 'Neuer Artikel',
    'structure.newCategory': 'Neue Kategorie',
    'structure.priority': 'Priorität',
    'structure.template': 'Template',
    'structure.clang': 'Sprache',
    'structure.slices': 'Inhaltsblöcke',
    'structure.newSlice': 'Block hinzufügen',
    'structure.module': 'Modul',
    'structure.revision': 'Revision',
    'structure.revisionLive': 'Live',
    'structure.revisionWorking': 'Arbeitsversion',
    'structure.openSlices': 'Inhalte bearbeiten',
    'structure.backToList': 'Zurück zur Liste',
    'structure.isStartArticle': 'Startartikel',
    'structure.deleteNotAllowed': 'Startartikel kann nicht gelöscht werden.',

    'media.title': 'Medien',
    'media.categories': 'Kategorien',
    'media.upload': 'Hochladen',
    'media.uploadSimple': 'Einfacher Upload',
    'media.uploadChunked': 'Zuverlässiger Upload (große Datei)',
    'media.filename': 'Dateiname',
    'media.filetype': 'Typ',
    'media.filesize': 'Größe',
    'media.category': 'Kategorie',
    'media.newCategory': 'Neue Kategorie',
    'media.searchPlaceholder': 'Dateiname oder Titel durchsuchen…',
    'media.inUse': 'In Verwendung',
    'media.notInUse': 'Nicht verwendet',
    'media.uploadProgress': 'Lade hoch… {percent}%',
    'media.uploadDone': 'Upload abgeschlossen.',
    'media.uploadResume': 'Fortsetzbarer Upload gefunden — fortsetzen?',
    'media.title.field': 'Titel',

    'templates.title': 'Templates',
    'templates.content': 'Inhalt (PHP)',
    'templates.active': 'Aktiv',
    'templates.inUse': 'Wird verwendet',
    'templates.deleteBlockedInUse': 'Template wird verwendet und kann nicht gelöscht werden.',

    'modules.title': 'Module',
    'modules.key': 'Schlüssel',
    'modules.input': 'Input (Formular)',
    'modules.output': 'Output (PHP)',

    'users.title': 'Benutzer',
    'users.roles': 'Rollen',
    'users.login': 'Login',
    'users.email': 'E-Mail',
    'users.admin': 'Administrator',
    'users.password': 'Passwort',
    'users.newUser': 'Neuer Benutzer',
    'users.newRole': 'Neue Rolle',
    'users.assignRole': 'Rolle zuweisen',
    'users.removeRole': 'Rolle entfernen',
    'users.duplicateRole': 'Rolle duplizieren',
    'users.description': 'Beschreibung',
    'users.perms': 'Berechtigungen (JSON)',

    'clangs.title': 'Sprachen',
    'clangs.code': 'Code',
    'clangs.priority': 'Priorität',
    'clangs.metainfo': 'Metainfo-Werte',

    'metainfo.title': 'Metainfo-Felddefinitionen',
    'metainfo.newField': 'Neues Feld',
    'metainfo.prefix': 'Bereich',
    'metainfo.fieldName': 'Feldname',
    'metainfo.fieldTitle': 'Titel',
    'metainfo.type': 'Typ',
    'metainfo.nameHelp': 'Muss mit art_, cat_, med_ oder clang_ beginnen, z.B. art_subtitle.',
    'metainfo.values': 'Metainfo-Werte',

    'apilog.title': 'API-Log',
    'apilog.clear': 'Log leeren',
    'apilog.empty': 'Noch keine Aufrufe in dieser Sitzung.',
    'apilog.method': 'Methode',
    'apilog.path': 'Pfad',
    'apilog.status': 'Status',
    'apilog.elapsed': 'Dauer',
    'apilog.time': 'Zeit',

    'search.title': 'Suche',
    'search.placeholder': 'Über alle Ressourcen suchen…',
    'search.noResults': 'Keine Treffer.',
    'search.resultsIn': 'Treffer in {section}',

    'capabilities.title': 'API-Fähigkeiten dieses Tokens',
    'capabilities.intro': 'Live-Auskunft über das aktive Token (GET /api/me) — zeigt genau, was es darf.',
    'capabilities.openapi': 'OpenAPI-Spezifikation laden',
    'capabilities.scopesCount': '{count} erlaubte Endpunkte',
  },

  en: {
    'nav.dashboard': 'Dashboard',
    'nav.instances': 'Instances',
    'nav.structure': 'Structure',
    'nav.media': 'Media',
    'nav.templates': 'Templates',
    'nav.modules': 'Modules',
    'nav.users': 'Users',
    'nav.clangs': 'Languages',
    'nav.metainfo': 'Metainfo fields',
    'nav.search': 'Search',
    'nav.apilog': 'API log',
    'nav.capabilities': 'API capabilities',

    'app.title': 'REDAXO Remote',
    'app.logout': 'Log out',
    'app.noInstance.title': 'No instance selected',
    'app.noInstance.body': 'Pick a REDAXO instance at the top left, or add a new one.',
    'app.noInstance.cta': 'Go to instances',
    'app.loading': 'Loading…',
    'app.loadError': 'Failed to load: {message}',

    'common.save': 'Save',
    'common.cancel': 'Cancel',
    'common.delete': 'Delete',
    'common.edit': 'Edit',
    'common.new': 'New',
    'common.close': 'Close',
    'common.search': 'Search',
    'common.name': 'Name',
    'common.actions': 'Actions',
    'common.status': 'Status',
    'common.active': 'Active',
    'common.inactive': 'Inactive',
    'common.yes': 'Yes',
    'common.no': 'No',
    'common.confirmDelete': 'Really delete "{name}"?',
    'common.confirmDeleteGeneric': 'Really delete this?',
    'common.loadingList': 'Loading list…',
    'common.empty': 'No entries found.',
    'common.page': 'Page {page} of {pages}',
    'common.prev': 'Previous',
    'common.next': 'Next',
    'common.optional': 'optional',
    'common.required': 'required',
    'common.copy': 'Copy',
    'common.copied': 'Copied!',
    'common.refresh': 'Refresh',

    'toast.saved': 'Saved.',
    'toast.deleted': 'Deleted.',
    'toast.error': 'Error: {message}',

    'instances.title': 'REDAXO instances',
    'instances.intro': 'Manage multiple REDAXO presences centrally. Tokens are stored encrypted on the server and never sent back to the browser.',
    'instances.new': 'New instance',
    'instances.name': 'Name',
    'instances.baseUrl': 'Base URL',
    'instances.baseUrlHelp': 'e.g. https://cms.example.com (without /api)',
    'instances.token': 'Bearer token',
    'instances.tokenHelp': 'Create one in the REDAXO backend under API → Token.',
    'instances.tokenKeep': 'Leave empty to keep the existing token.',
    'instances.notes': 'Notes',
    'instances.color': 'Color',
    'instances.activate': 'Activate',
    'instances.active': 'Active',
    'instances.test': 'Test connection',
    'instances.testing': 'Testing…',
    'instances.testOk': 'Reachable — {count} endpoints allowed.',
    'instances.testFail': 'Unreachable: {message}',
    'instances.none': 'No instance created yet.',
    'instances.tokenPreview': 'Token',

    'dashboard.welcome': 'Welcome back',
    'dashboard.recentArticles': 'Recent articles',
    'dashboard.recentMedia': 'Recent media',
    'dashboard.counts': 'Overview',
    'dashboard.articles': 'Articles',
    'dashboard.categories': 'Categories',
    'dashboard.mediaFiles': 'Media files',
    'dashboard.templates': 'Templates',
    'dashboard.modules': 'Modules',
    'dashboard.users': 'Users',

    'structure.title': 'Structure',
    'structure.articles': 'Articles & categories',
    'structure.parent': 'Parent',
    'structure.root': 'Root',
    'structure.newArticle': 'New article',
    'structure.newCategory': 'New category',
    'structure.priority': 'Priority',
    'structure.template': 'Template',
    'structure.clang': 'Language',
    'structure.slices': 'Content blocks',
    'structure.newSlice': 'Add block',
    'structure.module': 'Module',
    'structure.revision': 'Revision',
    'structure.revisionLive': 'Live',
    'structure.revisionWorking': 'Working version',
    'structure.openSlices': 'Edit content',
    'structure.backToList': 'Back to list',
    'structure.isStartArticle': 'Start article',
    'structure.deleteNotAllowed': 'The start article cannot be deleted.',

    'media.title': 'Media',
    'media.categories': 'Categories',
    'media.upload': 'Upload',
    'media.uploadSimple': 'Simple upload',
    'media.uploadChunked': 'Reliable upload (large file)',
    'media.filename': 'Filename',
    'media.filetype': 'Type',
    'media.filesize': 'Size',
    'media.category': 'Category',
    'media.newCategory': 'New category',
    'media.searchPlaceholder': 'Search filename or title…',
    'media.inUse': 'In use',
    'media.notInUse': 'Not in use',
    'media.uploadProgress': 'Uploading… {percent}%',
    'media.uploadDone': 'Upload complete.',
    'media.uploadResume': 'Resumable upload found — resume?',
    'media.title.field': 'Title',

    'templates.title': 'Templates',
    'templates.content': 'Content (PHP)',
    'templates.active': 'Active',
    'templates.inUse': 'In use',
    'templates.deleteBlockedInUse': 'This template is in use and cannot be deleted.',

    'modules.title': 'Modules',
    'modules.key': 'Key',
    'modules.input': 'Input (form)',
    'modules.output': 'Output (PHP)',

    'users.title': 'Users',
    'users.roles': 'Roles',
    'users.login': 'Login',
    'users.email': 'Email',
    'users.admin': 'Administrator',
    'users.password': 'Password',
    'users.newUser': 'New user',
    'users.newRole': 'New role',
    'users.assignRole': 'Assign role',
    'users.removeRole': 'Remove role',
    'users.duplicateRole': 'Duplicate role',
    'users.description': 'Description',
    'users.perms': 'Permissions (JSON)',

    'clangs.title': 'Languages',
    'clangs.code': 'Code',
    'clangs.priority': 'Priority',
    'clangs.metainfo': 'Metainfo values',

    'metainfo.title': 'Metainfo field definitions',
    'metainfo.newField': 'New field',
    'metainfo.prefix': 'Scope',
    'metainfo.fieldName': 'Field name',
    'metainfo.fieldTitle': 'Title',
    'metainfo.type': 'Type',
    'metainfo.nameHelp': 'Must start with art_, cat_, med_ or clang_, e.g. art_subtitle.',
    'metainfo.values': 'Metainfo values',

    'apilog.title': 'API log',
    'apilog.clear': 'Clear log',
    'apilog.empty': 'No calls yet in this session.',
    'apilog.method': 'Method',
    'apilog.path': 'Path',
    'apilog.status': 'Status',
    'apilog.elapsed': 'Duration',
    'apilog.time': 'Time',

    'search.title': 'Search',
    'search.placeholder': 'Search across all resources…',
    'search.noResults': 'No matches.',
    'search.resultsIn': 'Matches in {section}',

    'capabilities.title': "This token's API capabilities",
    'capabilities.intro': 'Live report for the active token (GET /api/me) — shows exactly what it may do.',
    'capabilities.openapi': 'Load OpenAPI specification',
    'capabilities.scopesCount': '{count} allowed endpoints',
  },
};

let currentLocale = 'de';
const listeners = new Set();

export function initI18n() {
  const meta = document.querySelector('meta[name="rr-locale"]');
  const fromServer = meta ? meta.getAttribute('content') : null;
  const saved = localStorage.getItem('rr_locale');

  if (saved && dictionaries[saved]) {
    currentLocale = saved;
  } else if (fromServer && dictionaries[fromServer]) {
    currentLocale = fromServer;
  } else {
    const nav = (navigator.language || 'de').slice(0, 2);
    if (dictionaries[nav]) currentLocale = nav;
  }

  document.documentElement.lang = currentLocale;
}

export function getLocale() {
  return currentLocale;
}

export function availableLocales() {
  return Object.keys(dictionaries);
}

export function setLocale(locale) {
  if (!dictionaries[locale] || locale === currentLocale) return;
  currentLocale = locale;
  localStorage.setItem('rr_locale', locale);
  document.documentElement.lang = locale;
  document.cookie = `rr_lang=${locale}; path=/; max-age=31536000`;
  listeners.forEach((fn) => fn(locale));
}

export function onLocaleChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function t(key, params = {}) {
  const dict = dictionaries[currentLocale] || dictionaries.de;
  let str = dict[key] ?? dictionaries.de[key] ?? key;
  for (const [k, v] of Object.entries(params)) {
    str = str.replaceAll(`{${k}}`, String(v));
  }
  return str;
}
