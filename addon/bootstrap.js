// Configurable shortcut for Zotero Settings.
// Pattern adapted from the official Zotero make-it-red sample plugin.
// https://github.com/zotero/make-it-red/blob/main/src-2.0/bootstrap.js

var ZoteroSettingsKey;

function log(msg) {
  Zotero.debug("Zotero Settings Key: " + msg);
}

function install() {
  log("Installed 0.0.2");
}

async function startup({ id, version, rootURI }) {
  log("Starting 0.0.2");
  Zotero.PreferencePanes.register({
    pluginID: 'zotero-settings-key@hegghammer.github.io',
    src: rootURI + 'content/preferences.xhtml',
    label: '⌨️ Settings Key',
    scripts: [rootURI + 'content/preferences.js'],
  });
  Services.scriptloader.loadSubScript(rootURI + 'zotero-settings-key.js');
  ZoteroSettingsKey.init({ id, version, rootURI });
  ZoteroSettingsKey.addToAllWindows();
}

function onMainWindowLoad({ window }) {
  ZoteroSettingsKey.addToWindow(window);
}

function onMainWindowUnload({ window }) {
  ZoteroSettingsKey.removeFromWindow(window);
}

function shutdown() {
  log("Shutting down 0.0.2");
  ZoteroSettingsKey.removeFromAllWindows();
  ZoteroSettingsKey = undefined;
}

function uninstall() {
  log("Uninstalled 0.0.2");
}
