// Main module, loaded by bootstrap.js.
// Injects a <key> element so the Edit -> Settings menu shows the shortcut,
// and registers a capturing keydown listener that actually handles Ctrl+,.
// The listener avoids relying on XUL <key> dispatch for punctuation keys.
//
// Pattern follows make-it-red's make-it-red.js.

var ZoteroSettingsKey = {
  KEY_ID: 'key_zoteroSettingsKey_toggleSettings',
  PREF_SHORTCUT: 'extensions.zoteroSettingsKey.shortcut',
  DEFAULT_SHORTCUT: 'accel+,',
  PREF_WINDOW_TYPE: 'zotero:pref',

  init({ id, version, rootURI }) {
    this.id = id;
    this.version = version;
    this.rootURI = rootURI;
  },

  addToWindow(win) {
    if (!win) return;
    const doc = win.document;

    if (!doc.getElementById(this.KEY_ID)) {
      const keyset = doc.getElementById('mainKeyset');
      if (!keyset) {
        Zotero.warn("Zotero Settings Key: mainKeyset not found in window");
      }
      else {
        const key = doc.createXULElement('key');
        key.id = this.KEY_ID;
        key.setAttribute('key', ',');
        key.setAttribute('modifiers', 'accel');
        key.setAttribute('oncommand', "Zotero.Utilities.Internal.openPreferences()");
        keyset.appendChild(key);
      }
    }

    this.addShortcutHandler(win);

    this.updateMenuKeyHint(win);

    // Attach to the existing Edit -> Settings menuitem so the shortcut hint shows.
    const menuitem = doc.getElementById('menu_EditPreferencesItem');
    if (menuitem) {
      menuitem.setAttribute('key', this.KEY_ID);
    }
  },

  addToPreferencesWindow(win) {
    this.addShortcutHandler(win);
  },

  addShortcutHandler(win) {
    if (!win || win.__zoteroSettingsKeyHandler) return;

    win.__zoteroSettingsKeyHandler = event => {
      const shortcut = this.getShortcut();
      if (!this.eventMatchesShortcut(event, shortcut)) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      this.togglePreferences(win);
    };
    win.addEventListener('keydown', win.__zoteroSettingsKeyHandler, true);
  },

  togglePreferences(win) {
    const openPrefs = Services.wm.getEnumerator(this.PREF_WINDOW_TYPE);
    if (openPrefs.hasMoreElements()) {
      openPrefs.getNext().close();
      return;
    }

    const prefWin = (win.Zotero || Zotero).Utilities.Internal.openPreferences();
    if (!prefWin) return;

    if (prefWin.document?.readyState === 'complete') {
      this.addToPreferencesWindow(prefWin);
      return;
    }

    prefWin.addEventListener('load', () => this.addToPreferencesWindow(prefWin), { once: true });
  },

  getShortcut() {
    const value = Zotero.Prefs.get(this.PREF_SHORTCUT, true) || this.DEFAULT_SHORTCUT;
    return this.parseShortcut(value) || this.parseShortcut(this.DEFAULT_SHORTCUT);
  },

  parseShortcut(value) {
    if (!value || typeof value !== 'string') return null;
    const parts = value.toLowerCase().split('+').map(part => part.trim()).filter(Boolean);
    if (!parts.length) return null;

    const shortcut = {
      raw: value,
      accel: false,
      ctrl: false,
      meta: false,
      alt: false,
      shift: false,
      key: null,
    };

    for (const part of parts) {
      if (part === 'accel') shortcut.accel = true;
      else if (part === 'ctrl' || part === 'control') shortcut.ctrl = true;
      else if (part === 'cmd' || part === 'command' || part === 'meta') shortcut.meta = true;
      else if (part === 'alt' || part === 'option') shortcut.alt = true;
      else if (part === 'shift') shortcut.shift = true;
      else if (!shortcut.key) shortcut.key = this.normaliseKey(part);
      else return null;
    }

    if (!shortcut.key) return null;
    if (!shortcut.accel && !shortcut.ctrl && !shortcut.meta && !shortcut.alt && !shortcut.shift) {
      return null;
    }
    return shortcut;
  },

  normaliseKey(key) {
    if (key === 'comma') return ',';
    if (key === 'space') return ' ';
    if (key.length === 1) return key;
    return null;
  },

  eventMatchesShortcut(event, shortcut) {
    const isMac = Services.appinfo.OS === 'Darwin';
    const expectedCtrl = shortcut.ctrl || (shortcut.accel && !isMac);
    const expectedMeta = shortcut.meta || (shortcut.accel && isMac);

    if (event.ctrlKey !== expectedCtrl) return false;
    if (event.metaKey !== expectedMeta) return false;
    if (event.altKey !== shortcut.alt) return false;
    if (event.shiftKey !== shortcut.shift) return false;

    if (shortcut.key === ',') {
      return event.key === ',' || event.code === 'Comma';
    }
    return (event.key || '').toLowerCase() === shortcut.key;
  },

  updateMenuKeyHint(win) {
    if (!win) return;
    const doc = win.document;
    const key = doc.getElementById(this.KEY_ID);
    const shortcut = this.getShortcut();
    if (key) {
      key.setAttribute('key', shortcut.key);
      key.setAttribute('modifiers', this.shortcutToXULModifiers(shortcut));
    }

    const menuitem = doc.getElementById('menu_EditPreferencesItem');
    if (menuitem) {
      menuitem.setAttribute('key', this.KEY_ID);
    }
  },

  shortcutToXULModifiers(shortcut) {
    const modifiers = [];
    if (shortcut.accel) modifiers.push('accel');
    if (shortcut.ctrl) modifiers.push('control');
    if (shortcut.meta) modifiers.push('meta');
    if (shortcut.alt) modifiers.push('alt');
    if (shortcut.shift) modifiers.push('shift');
    return modifiers.join(',');
  },

  removeFromWindow(win) {
    if (!win) return;

    if (win.__zoteroSettingsKeyHandler) {
      win.removeEventListener('keydown', win.__zoteroSettingsKeyHandler, true);
      delete win.__zoteroSettingsKeyHandler;
    }

    const existing = win.document.getElementById(this.KEY_ID);
    if (existing) existing.remove();

    const menuitem = win.document.getElementById('menu_EditPreferencesItem');
    if (menuitem && menuitem.getAttribute('key') === this.KEY_ID) {
      menuitem.removeAttribute('key');
    }
  },

  addToAllWindows() {
    const windows = Services.wm.getEnumerator('navigator:browser');
    while (windows.hasMoreElements()) {
      this.addToWindow(windows.getNext());
    }

    const prefWindows = Services.wm.getEnumerator(this.PREF_WINDOW_TYPE);
    while (prefWindows.hasMoreElements()) {
      this.addToPreferencesWindow(prefWindows.getNext());
    }
  },

  removeFromAllWindows() {
    const windows = Services.wm.getEnumerator('navigator:browser');
    while (windows.hasMoreElements()) {
      this.removeFromWindow(windows.getNext());
    }

    const prefWindows = Services.wm.getEnumerator(this.PREF_WINDOW_TYPE);
    while (prefWindows.hasMoreElements()) {
      this.removeFromWindow(prefWindows.getNext());
    }
  },
};
