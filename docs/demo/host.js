'use strict';
// Talks to the Windows side of Moving Day. The website's demo puts its own make-believe side in window.DEMO.
const Host = (() => {
  const web = window.chrome?.webview,
    open = new Map(),
    on = {};
  let n = 0;
  web?.addEventListener('message', e => {
    const m = e.data;
    if (m.event) return on[m.event]?.(m.data);
    const p = open.get(m.id);
    if (!p) return;
    open.delete(m.id);
    if (m.error != null) p[1](Error(m.error));
    else p[0](m.data);
  });
  return {
    ask: (what, data = {}) =>
      web
        ? new Promise((ok, no) => {
            open.set(++n, [ok, no]);
            web.postMessage({ id: n, what, data });
          })
        : window.DEMO.ask(what, data, (e, d) => on[e]?.(d)),
    on: (event, f) => {
      on[event] = f;
    },
  };
})();
const ask = Host.ask;
