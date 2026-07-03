// Loaded into the Zotero preferences window by PreferencePanes.register({ scripts }).
// Keeps shortcut validation local to the settings pane. Runtime parsing is in
// zotero-settings-key.js and falls back to accel+, if this pref is invalid.

{
  const PREF_SHORTCUT = 'extensions.zoteroSettingsKey.shortcut';
  const DEFAULT_SHORTCUT = 'accel+,';

  function normaliseKey(key) {
    if (key === 'comma') return ',';
    if (key === 'space') return ' ';
    if (key.length === 1) return key;
    return null;
  }

  function parseShortcut(value) {
    if (!value || typeof value !== 'string') return null;
    const parts = value.toLowerCase().split('+').map(part => part.trim()).filter(Boolean);
    if (!parts.length) return null;

    const shortcut = { accel: false, ctrl: false, meta: false, alt: false, shift: false, key: null };
    for (const part of parts) {
      if (part === 'accel') shortcut.accel = true;
      else if (part === 'ctrl' || part === 'control') shortcut.ctrl = true;
      else if (part === 'cmd' || part === 'command' || part === 'meta') shortcut.meta = true;
      else if (part === 'alt' || part === 'option') shortcut.alt = true;
      else if (part === 'shift') shortcut.shift = true;
      else if (!shortcut.key) shortcut.key = normaliseKey(part);
      else return null;
    }

    if (!shortcut.key) return null;
    if (!shortcut.accel && !shortcut.ctrl && !shortcut.meta && !shortcut.alt && !shortcut.shift) {
      return null;
    }
    return shortcut;
  }

  function validate() {
    const input = document.getElementById('zsk-shortcut');
    const validation = document.getElementById('zsk-validation');
    if (!input || !validation) return;

    const shortcut = parseShortcut(input.value);
    if (shortcut) {
      validation.textContent = 'Valid. Changes apply immediately in Zotero windows.';
      validation.style.color = '#38812f';
    }
    else {
      validation.textContent = 'Invalid shortcut. Runtime will fall back to accel+,.';
      validation.style.color = '#a33';
    }
  }

  function wire(tries) {
    const input = document.getElementById('zsk-shortcut');
    const reset = document.getElementById('zsk-reset');
    if (!input || !reset) {
      if ((tries || 0) < 40) window.setTimeout(() => wire((tries || 0) + 1), 50);
      return;
    }

    if (!input.value) {
      input.value = Zotero.Prefs.get(PREF_SHORTCUT, true) || DEFAULT_SHORTCUT;
    }

    input.addEventListener('input', validate);
    input.addEventListener('change', validate);
    reset.addEventListener('click', () => {
      Zotero.Prefs.set(PREF_SHORTCUT, DEFAULT_SHORTCUT, true);
      input.value = DEFAULT_SHORTCUT;
      input.dispatchEvent(new Event('change', { bubbles: true }));
      validate();
    });
    validate();
  }

  wire();
}
