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
    if (m.error != null) p[1](Object.assign(Error(m.error), { told: true }));
    else p[0](m.data);
  });
  // An error of this page goes into the log on this PC: what kind and which line, without a name of any folder.
  let oops = 0;
  const note = (e, at) => {
    if (!web || e?.told || oops++ > 20) return;
    const text = `${e?.name ?? 'Error'} ${String(e?.message ?? '').replace(/["'“].*?["'”]|\S*[\\/]\S*/g, '…')} ${at}`;
    web.postMessage({ id: 0, what: 'oops', data: { text: text.slice(0, 300) } });
  };
  const line = s => (/([\w-]+\.js):(\d+)/.exec(s ?? '') ?? ['', '?', '?']).slice(1).join(':');
  addEventListener('error', e => note(e.error, line(`${e.filename}:${e.lineno}`)));
  addEventListener('unhandledrejection', e => note(e.reason, line(e.reason?.stack)));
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
