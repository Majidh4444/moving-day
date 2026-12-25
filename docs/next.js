'use strict';
// After a press on Download. Moving Day is not signed yet, so Edge and Windows ask before they let it through:
// a strip of pictures shows what to click. A phone cannot run it, so there the button sends the link to a PC.
(() => {
  const ua = navigator.userAgent,
    buttons = [...document.querySelectorAll('.get')];
  if (/Android|iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) {
    const home = new URL('.', location.href).href;
    for (const a of buttons) {
      a.textContent = 'Send it to my PC';
      a.href = `mailto:?subject=${encodeURIComponent('Moving Day, for my PC')}&body=${encodeURIComponent(home)}`;
      a.addEventListener('click', e => {
        if (!navigator.share) return;
        e.preventDefault();
        navigator.share({ title: 'Moving Day', url: home }).catch(() => {});
      });
    }
    const fine = document.querySelector('.hero .fine');
    if (fine) fine.textContent = 'It runs on Windows, so send the link to yourself. The film below shows how it works.';
    return;
  }

  const first = /\bEdg\//.test(ua)
    ? `<h3>Edge asks</h3><p>Choose <b>Keep</b>, then <b>Show more</b> and <b>Keep anyway</b>.</p>
       <div class="pic"><div class="asks">isn’t commonly downloaded<span><b>Keep</b><i>Delete</i></span></div></div>`
    : `<h3>Open the file</h3><p>It is in your downloads. If your browser holds it back, choose <b>Keep</b>.</p>
       <div class="pic"><span class="crate">MovingDay-Setup.exe</span></div>`;
  const strip = document.createElement('section');
  strip.className = 'steps next';
  strip.tabIndex = -1;
  strip.innerHTML = `<h2>Your download has started</h2>
    <p class="lead">Moving Day is new and not signed yet, so your PC does not know it. This is what to click:</p>
    <ol>
      <li>${first}</li>
      <li><h3>Windows asks</h3><p>Choose <b>More info</b>, then <b>Run anyway</b>.</p>
        <div class="pic"><div class="asks blue">Windows protected your PC<u>More info</u><span><b>Run anyway</b></span></div></div></li>
      <li><h3>Install</h3><p>It takes a few seconds and needs no administrator rights.</p>
        <div class="pic"><img src="icon.png" alt="" width="72" height="72"></div></li>
    </ol>
    <p class="fine">Is there no “Run anyway”? Then Smart App Control is switched on, and Windows does not start new apps. Please leave it on: a signed version is planned.</p>`;
  for (const a of buttons)
    a.addEventListener('click', () => {
      const near = a.closest('.buttons') ?? document.querySelector('.buttons'),
        hero = near.closest('.hero');
      if (hero) hero.append(strip);
      else near.after(strip);
      strip.focus({ preventScroll: true });
      strip.scrollIntoView({ block: 'nearest' });
    });
})();
