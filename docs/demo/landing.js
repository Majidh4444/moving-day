'use strict';
// The front door: a small pile that moves itself into a house. Sample names only, nothing from this PC.
const land = $('#land');
(() => {
  const scene = $('#scene'),
    art = svg('svg', { 'aria-hidden': 'true' }),
    line = svg('path', {});
  art.append(line);
  const PILE = [
      // top of the pile first
      ['trip pics', 'photos', 0],
      ['final_v2', 'projects', 0],
      ['Sem 4', 'college', 0],
      ['course pt 2', 'learning', 1],
      ['scan0007', 'papers', 0],
      ['New folder (3)', 'photos', 5],
      ['app test', 'projects', 1],
      ['work stuff', 'work', 0],
      ['resume NEW', 'papers', 1],
      ['old laptop', 'college', 1],
      ['notes', 'learning', 2],
      ['IMG_2041', 'photos', 1],
      ['project copy', 'projects', 2],
      ['Untitled', 'learning', 3],
      ['meeting', 'work', 1],
      ['certs', 'papers', 2],
      ['misc', 'college', 2],
    ],
    ROWS = [2, 4, 5, 6];
  const rooms = ROOMS.map(r => {
    const e = el('div', 'room');
    e.style.setProperty('--c', r.c);
    e.append(el('span', 'sign', r.name));
    return { ...r, el: e, items: [] };
  });
  const items = PILE.map(([name, id, v], i) => {
    const r = rooms.find(r => r.id === id),
      e = el('div', `box ${id} v${v}`);
    e.style.setProperty('--c', r.c);
    e.append(el('span', 'lab', name));
    const it = { e, r, i, n: r.items.length, in: false };
    r.items.push(it);
    e.onclick = () => go(it);
    return it;
  });
  scene.append(...rooms.map(r => r.el), art, ...items.map(i => i.e));
  let timer;

  function lay() {
    const W = scene.clientWidth,
      H = scene.clientHeight,
      ground = H - Math.max(34, H * 0.07),
      w = Math.min(W * 0.46, 900),
      x = W - w - W * 0.045,
      h = Math.min(H * 0.8, w * 0.84),
      top = ground - h,
      a = h * 0.27,
      m = h * 0.38,
      g = h - a - m,
      inset = w * 0.1,
      mid = top + a,
      low = mid + m;
    const at = {
      college: [x, top, w, a],
      photos: [x, mid, w * 0.44, m],
      projects: [x + w * 0.44, mid, w * 0.56, m],
      learning: [x, low, w * 0.4, g],
      papers: [x + w * 0.4, low, w * 0.35, g],
      work: [x + w * 0.75, low, w * 0.25, g],
    };
    line.setAttribute(
      'd',
      `M0 ${ground} H${W} M${x - 24} ${mid} H${x + w + 24} M${x} ${mid} L${x + inset} ${top + 1} H${x + w - inset} L${x + w} ${mid} M${x + w * 0.72} ${top} v${-h * 0.09} h${w * 0.055} v${h * 0.09}`,
    );
    for (const r of rooms) {
      const [rx, ry, rw, rh] = at[r.id],
        attic = r.id === 'college',
        pad = attic ? inset * 1.1 : 12,
        tall = { learning: 1.24, papers: 1.24 }[r.id] ?? 0.72,
        n = r.items.length,
        bw = Math.min((rw - pad * 2) / n - 7, (rh - 44) / tall, w * 0.15);
      Object.assign(r.el.style, {
        left: rx + 'px',
        top: ry + 'px',
        width: rw + 1.5 + 'px',
        height: rh + 1.5 + 'px',
        clipPath: attic ? `polygon(${inset}px 0, ${rw - inset}px 0, 100% 100%, 0 100%)` : 'none',
        borderColor: attic ? 'transparent' : '',
      });
      Object.assign(r.el.firstChild.style, { left: pad + 'px', top: '10px' });
      r.items.forEach((it, k) => {
        it.home = {
          x: rx + pad + (rw - pad * 2 - n * (bw + 7) + 7) / 2 + k * (bw + 7),
          y: ry + rh - bw * tall - 2,
          w: bw,
          h: bw * tall,
          r: 0,
        };
      });
    }
    const left = W * 0.05,
      bw = Math.min((x - left - 50) / 6.1, H * 0.145),
      bh = bw * 0.72;
    let i = 0;
    ROWS.forEach((n, row) => {
      for (let k = 0; k < n; k++, i++) {
        const q = seeded(i + 31);
        q();
        items[i].pile = {
          x: left + (6 - n) * bw * 0.42 + k * bw * 1.01 + (q() - 0.5) * bw * 0.16,
          y: ground - (ROWS.length - row) * bh * 0.93 - bh * 0.05 + (q() - 0.5) * 5,
          w: bw,
          h: bh,
          r: (q() - 0.5) * 15,
        };
      }
    });
    items.forEach(put);
  }
  function put(it) {
    const p = it.in ? it.home : it.pile,
      st = it.e.style;
    st.setProperty('--x', p.x);
    st.setProperty('--y', p.y);
    st.setProperty('--r', p.r + 'deg');
    st.width = p.w + 'px';
    st.height = p.h + 'px';
    st.zIndex = it.in ? 60 : 40 - it.i;
    const t = it.e.firstChild;
    t.style.fontSize =
      Math.min(15, (it.pile.w * 0.86 - 9) / (Math.max(...t.textContent.split(' ').map(s => s.length)) * 0.58)).toFixed(1) + 'px';
    it.e.classList.toggle('s', it.in);
  }
  function go(it) {
    if (it.in) return;
    it.in = true;
    put(it);
    setTimeout(
      () => {
        if (!it.in) return;
        it.e.classList.add('out');
        it.r.el.classList.add('lit');
      },
      still ? 0 : 860,
    );
  }
  function reset() {
    for (const it of items) {
      it.in = false;
      it.e.classList.remove('out');
      it.e.style.setProperty('--d', it.i * 25 + 'ms');
      put(it);
    }
    rooms.forEach(r => r.el.classList.remove('lit'));
    setTimeout(() => items.forEach(it => it.e.style.setProperty('--d', '0ms')), 1500);
  }
  function play() {
    clearTimeout(timer);
    if (land.hidden) return;
    const it = items.find(i => !i.in);
    if (it) {
      go(it);
      timer = setTimeout(play, 620);
    } else
      timer = setTimeout(() => {
        reset();
        timer = setTimeout(play, 3200);
      }, 7000);
  }
  function open() {
    land.hidden = false;
    land.classList.remove('leave');
    for (const e of [$('header'), stage, $('footer')]) e.inert = true;
    if (still) {
      items.forEach(i => {
        i.in = true;
      });
      lay();
      items.forEach(i => {
        i.e.classList.add('out');
        i.r.el.classList.add('lit');
      });
      return;
    }
    items.forEach(i => {
      i.in = false;
      i.e.classList.remove('out');
    });
    rooms.forEach(r => r.el.classList.remove('lit'));
    lay();
    clearTimeout(timer);
    timer = setTimeout(play, 1500);
  }
  async function begin() {
    if (S.busy || T.busy) return;
    clearTimeout(timer);
    if (!INFO.asked) await askNames();
    for (const e of [$('header'), stage, $('footer')]) e.inert = false;
    land.classList.add('leave');
    const gone = wait(600).then(() => {
      land.hidden = true;
    });
    await arrive();
    await gone;
  }
  $('#begin').onclick = begin;
  $('#front').onclick = () => {
    if (!S.busy && !T.busy) open();
  };
  addEventListener('resize', () => {
    if (!land.hidden) lay();
  });
  open();
  // the page shows the button before it works, and before the settings are known: it waits for both
  const ready = () => ($('#begin').disabled = false);
  ask('start').then(d => {
    INFO = { ...INFO, ...d };
    if (INFO.old && INFO.site) {
      const b = el('button', 'newer', 'This version is more than a week old. Is there a newer one?');
      b.onclick = () => ask('link', { to: 'update' });
      land.querySelector('.pitch').append(b);
    }
    ready();
    if (window.DEMO?.now) begin();
  }, ready);
})();
