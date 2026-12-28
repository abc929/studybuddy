/* Browser connection signal, not proof of Wi-Fi or server reachability.
 * A native client can supply a confirmed transport later. */
(function(root) {
  'use strict';
  function canSync(connection) {
    return connection.online !== false && connection.transport !== 'none' && !(connection.wifiOnly && connection.transport === 'cellular');
  }
  function browserConnection(nav) {
    const type = nav.connection?.type;
    const wifiOnly = /iPad/.test(nav.userAgent || '') || (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1);
    return {online: nav.onLine, wifiOnly, transport: ['wifi','ethernet','cellular','none'].includes(type) ? type : 'unknown'};
  }
  const api = {canSync, browserConnection};
  if (typeof module === 'object' && module.exports) module.exports = api;
  if (!root?.document) return;
  const {document: doc, navigator: nav} = root;
  let last;
  const current = () => browserConnection(nav);
  root.CloudberryConnection = {
    canSync: () => canSync(current()),
    assertSync() {
      if (!canSync(current())) throw new Error('Cloud sync paused until an internet connection is available.');
    }
  };
  function render() {
    const allowed = canSync(current());
    const el = doc.getElementById('cloudberryOfflineAlert');
    if (el) el.hidden = allowed;
    if (last !== allowed) {
      last = allowed;
      root.dispatchEvent(new CustomEvent('cloudberry:connection', {detail: {allowed}}));
    }
  }
  root.addEventListener('online', render);
  root.addEventListener('offline', render);
  root.addEventListener('pageshow', render);
  doc.addEventListener('visibilitychange', () => {if (!doc.hidden) render()});
  nav.connection?.addEventListener?.('change', render);
  if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', render, {once:true});
  else render();
})(typeof window === 'object' ? window : null);
