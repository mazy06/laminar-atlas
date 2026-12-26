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
    // Un clic bref pendant le recentrage doit l'emporter : sans cela la barre
    // repartait vers le centre après avoir été posée.
    retour = null;
    pane.setPointerCapture(e.pointerId);
    parLaSouris = true;
    slider.focus({ preventScroll: true });
    track(e);
  });
  pane.addEventListener('pointermove', track);
  function release(e) {
    if (!pointer || e.pointerId !== pointer.id) return;
    if (e.type === 'pointerup') track(e);
    pointer = null;
    if (pane.hasPointerCapture(e.pointerId)) pane.releasePointerCapture(e.pointerId);
    relancer();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) pane.addEventListener(event, release);
  slider.addEventListener('input', () => { if (!pointer) place(slider.valueAsNumber); });
  slider.addEventListener('keydown', e => {
    const step = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageUp: 10, PageDown: -10 };
    if (!Object.prototype.hasOwnProperty.call(step, e.key) && e.key !== 'Home' && e.key !== 'End') return;
    e.preventDefault();
    clavier = true;
    retour = null;
    immobiliser();
    place(e.key === 'Home' ? 0 : e.key === 'End' ? 100 : Math.round(pending) + step[e.key]);
    slider.value = String(pending);
  });
  paint();

  // Au repos, la séparation balance doucement d'un bord à l'autre : sans cela
  // rien ne dit qu'il y a deux lectures sous le disque. Le mouvement est une
  // onde, pas un va-et-vient mécanique — il ralentit à chaque extrémité, là où
  // l'une des deux lectures se donne entière. Au survol il cesse : la barre
  // revient au centre, s'y arrête, et la main prend le relais.
  const calme = matchMedia('(prefers-reduced-motion:reduce)');
  // Période et amplitude : un aller-retour en 10,4 s sur 25 % de part et
  // d'autre du centre. Au plus vif l'onde passe 15 % par seconde, assez pour
  // se voir, trop peu pour tirer l'œil hors du texte.
  const PERIODE = 10400, AMPLITUDE = 25, RETOUR = 420;
  let battement = 0, origine = 0, retour = null, survol = false, visible = true;

  // Le curseur reçoit le focus dès qu'on le saisit à la souris : s'en tenir au
  // focus immobiliserait la barre pour toujours après un glisser, et
  // :focus-visible ne tranche pas — le navigateur le donne aussi à un focus
  // programmé. On note donc d'où vient le focus, et une touche vaut prise en
  // main même si la souris l'avait donné.
  let clavier = false, parLaSouris = false;
  // Le drapeau ne vaut que tant que le curseur a vraiment le focus : si un
  // focusout se perd, la barre ne doit pas rester figée pour toujours.
  const tenu = () => survol || pointer || (clavier && document.activeElement === slider);
  const onde = t => 50 + AMPLITUDE * Math.sin((t - origine) * 2 * Math.PI / PERIODE);

  function balancer(t) {
    battement = 0;
    if (tenu() || calme.matches || !visible || root.dataset.ready !== '10x') return;
    pending = onde(t);
    paint();
    battement = requestAnimationFrame(balancer);
  }
  function relancer() {
    if (battement || retour || tenu() || calme.matches || !visible) return;
    battement = requestAnimationFrame(t => {
      // Repartir d'où la barre se trouve, sans saut : on cale la phase de
      // l'onde sur sa position actuelle.
      const sinus = Math.max(-1, Math.min(1, (pending - 50) / AMPLITUDE));
      origine = t - Math.asin(sinus) * PERIODE / (2 * Math.PI);
      balancer(t);
    });
  }
  function immobiliser() {
    if (battement) cancelAnimationFrame(battement);
    battement = 0;
  }
  function recentrer(t) {
    if (!retour) return;
    if (pointer) { retour = null; return; }
    const k = Math.min(1, (t - retour.debut) / RETOUR);
    pending = retour.depart + (50 - retour.depart) * (1 - Math.pow(1 - k, 3));
    paint();
    if (k < 1) { requestAnimationFrame(recentrer); return; }
    // Fini : rendre la main, sinon plus rien ne relance l'onde si la souris
    // est partie pendant le recentrage.
    retour = null;
    relancer();
  }

  // Seule la souris survole : un doigt entre et ne ressort jamais, ce qui
  // figerait la barre dès la première touche. Au doigt, c'est la prise elle-même
  // qui arrête l'onde, et le relâchement qui la rend.
  pane.addEventListener('pointerenter', e => {
    if (e.pointerType !== 'mouse') return;
    survol = true;
    immobiliser();
    if (!pointer && !calme.matches && Math.abs(pending - 50) > 0.5) {
      retour = { debut: performance.now(), depart: pending };
      requestAnimationFrame(recentrer);
    }
  });
  pane.addEventListener('pointerleave', e => {
    if (e.pointerType !== 'mouse') return;
    survol = false;
    relancer();
  });
  // Au clavier aussi : la barre ne doit pas bouger sous celui qui la règle.
  root.addEventListener('focusin', () => {
    clavier = !parLaSouris;
    parLaSouris = false;
    if (clavier) retour = null;
    immobiliser();
  });
  root.addEventListener('focusout', () => { clavier = false; relancer(); });

  // Hors de l'écran ou onglet caché, rien ne tourne.
  function veiller(etat) { visible = etat; etat ? relancer() : immobiliser(); }
  document.addEventListener('visibilitychange', () => veiller(!document.hidden));
  if (window.IntersectionObserver) {
    new IntersectionObserver(e => veiller(e[0].isIntersecting && !document.hidden),
      { threshold: 0.01 }).observe(root);
  }
  if (calme.addEventListener) {
    calme.addEventListener('change', () => calme.matches ? immobiliser() : relancer());
  }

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
    relancer();
  }).catch(error => {
    root.hidden = true;
    console.warn('Aperçu de la coupe indisponible', error.message);
  });
})();
