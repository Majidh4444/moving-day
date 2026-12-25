'use strict';
// The app writes its own version behind the #, and this page compares it with the newest one.
(() => {
  const mine = new URLSearchParams(location.hash.slice(1)).get('v') ?? '';
  const newest = document.body.dataset.version;
  if (!/^\d+\.\d+\.\d+$/.test(mine)) return;
  const [a, b] = [mine, newest].map(v => v.split('.').reduce((sum, n) => sum * 1000 + Number(n), 0));
  const title = document.getElementById('title');
  if (a >= b) {
    title.textContent = 'You have the newest version';
    document.getElementById('lead').textContent = `Moving Day ${mine}. There is nothing to do.`;
    document.getElementById('get').className = 'try';
  } else title.textContent = `There is a newer version: ${newest}`;
})();
