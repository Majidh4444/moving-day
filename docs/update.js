'use strict';
// The app writes its own version behind the #, and this page compares it with the newest one.
(() => {
  const mine = new URLSearchParams(location.hash.slice(1)).get('v') ?? '';
  const newest = document.body.dataset.version;
  if (!/^\d+\.\d+\.\d+$/.test(mine)) return;
  const [a, b] = [mine, newest].map(v => v.split('.').reduce((sum, n) => sum * 1000 + Number(n), 0));
  const title = document.getElementById('title'),
    lead = document.getElementById('lead'),
    stop = JSON.parse(document.body.dataset.stop || '{}')[mine];
  if (stop) {
    title.textContent = `Please read this: version ${mine} has a serious problem`;
    lead.textContent = stop;
    lead.classList.add('stop');
    return;
  }
  if (a >= b) {
    title.textContent = 'You have the newest version';
    lead.textContent = `Moving Day ${mine}. There is nothing to do.`;
    const get = document.getElementById('get');
    if (get) get.className = 'try';
  } else title.textContent = `There is a newer version: ${newest}`;
})();
