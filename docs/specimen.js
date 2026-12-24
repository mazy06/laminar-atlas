// Le comparateur de la coupe 10x, repris de l'édition archivée : à gauche les
// types cellulaires, à droite la couleur Laminar, séparés par un curseur.
(function () {
  const root = document.querySelector('.specimen');
  if (!root) return;
  const french = document.documentElement.lang === 'fr';
  const pane = root.querySelector('.scope-window');
  const carriage = root.querySelector('.scope-carriage');
  const labels = root.querySelector('.labels');
  const slider = root.querySelector('.scope-control');

  let pointer = null, frameId = 0, pending = 50, lastLabel = -1;
  function paint() {
    frameId = 0;
    const v = pending, percent = Math.round(v);
    slider.value = String(v);
    carriage.style.transform = 'translate3d(' + (v - 100) + '%,0,0)';
    labels.style.transform = 'translate3d(' + (100 - v) + '%,0,0)';
    if (percent !== lastLabel) {
      lastLabel = percent;
      slider.setAttribute('aria-valuetext', french
        ? percent + ' % par type cellulaire, ' + (100 - percent) + ' % par couleur Laminar'
        : percent + '% cell types, ' + (100 - percent) + '% Laminar color');
    }
  }
  function place(value) {
    pending = Math.min(100, Math.max(0, value));
    if (!frameId) frameId = requestAnimationFrame(paint);
  }
  function track(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    const x = e.clientX - pointer.left;
    place(x <= 0 ? 0 : x >= pointer.width ? 100 : (x - pointer.offset) * 100 / pointer.width);
  }
  pane.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0 || pointer) return;
    e.preventDefault();
    const rect = pane.getBoundingClientRect();
    const dx = e.clientX - rect.left - pending * rect.width / 100;
    const dy = e.clientY - rect.top - rect.height / 2;
    pointer = { id: e.pointerId, left: rect.left, width: rect.width, offset: Math.hypot(dx, dy) <= 19 ? dx : 0 };
    pane.setPointerCapture(e.pointerId);
    slider.focus({ preventScroll: true });
    track(e);
  });
  pane.addEventListener('pointermove', track);
  function release(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (e.type === 'pointerup') track(e);
    pointer = null;
    if (pane.hasPointerCapture(e.pointerId)) pane.releasePointerCapture(e.pointerId);
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) pane.addEventListener(event, release);
  slider.addEventListener('input', () => { if (!pointer) place(slider.valueAsNumber); });
  slider.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 };
    if (!Object.prototype.hasOwnProperty.call(step, e.key) && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    place(e.key === 'Home' ? 0 : e.key === 'End' ? 100 : Math.round(pending) + step[e.key]);
    slider.value = String(pending);
  });
  paint();

  // Les deux cartes sont dessinées une fois, à la même échelle que l'original.
  fetch('coupe10x.json').then(r => {
    if (!r.ok) throw new Error('coupe10x.json HTTP ' + r.status);
    return r.json();
  }).then(d => {
    const side = d.side, scale = side / d.ref;
    const contexts = ['field', 'labels'].map(name => {
      const canvas = root.querySelector('canvas.' + name);
      canvas.height = canvas.width = side;
      const c = canvas.getContext('2d');
      c.fillStyle = '#10141c'; c.fillRect(0, 0, side, side);
      c.lineJoin = 'round'; c.lineWidth = 1.6; c.strokeStyle = '#10141c';
      return c;
    });
    for (const [x, y, p, laminar, type] of d.cells) {
      const path = new Path2D();
      for (let j = 0; j < p.length; j += 2) {
        const u = side / 2 + (x + p[j] / 2) * scale, v = side / 2 + (y + p[j + 1] / 2) * scale;
        if (j) path.lineTo(u, v); else path.moveTo(u, v);
      }
      path.closePath();
      contexts[0].fillStyle = '#' + laminar;
      contexts[1].fillStyle = '#' + type;
      for (const c of contexts) { c.fill(path); c.stroke(path); }
    }
    root.dataset.ready = '10x';
  }).catch(error => {
    root.hidden = true;
    console.warn('Aperçu de la coupe indisponible', error.message);
  });
})();
