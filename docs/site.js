/* Rend l'article depuis content.js et pilote barre, thème et rail. Aucune dépendance. */
(function () {
  const C = window.CONTENT, root = document.documentElement;
  const one = s => document.querySelector(s), all = s => [...document.querySelectorAll(s)];
  const store = {
    get(k){ try { return localStorage.getItem(k); } catch { return null; } },
    set(k,v){ try { localStorage.setItem(k,v); } catch {} }
  };

  /* ---- blocs de l'article ---- */
  // [1] devient un appel en exposant qui pointe vers la bibliographie.
  const cite = s => s.replace(/\[(\d{1,2})\]/g,
    (m, n) => '<a class="cit" href="#references" aria-label="Reference ' + n + '">' + n + '</a>');

  function block(b) {
    const out = [];
    if (b.p)    { const p = document.createElement('p'); p.innerHTML = cite(b.p); out.push(p); }
    if (b.note) { const p = document.createElement('p'); p.className = 'note'; p.innerHTML = b.note; out.push(p); }
    if (b.h3) {
      if (b.tag) {
        const d = document.createElement('div');
        d.innerHTML = '<span class="tag"></span>';
        d.firstChild.textContent = b.tag[0];
        if (b.tag[1]) d.firstChild.dataset.state = b.tag[1];
        d.style.marginTop = '1.9em';
        out.push(d);
      }
      const h = document.createElement('h3');
      h.textContent = b.h3;
      if (b.id) h.id = b.id;
      if (b.tag) h.style.marginTop = '.45em';
      out.push(h);
    }
    if (b.statement) {
      // Un filet signale la famille ; plein quand le passage établit quelque
      // chose, pointillé quand il pose une limite.
      const q = document.createElement('div');
      q.className = 'statement' + (b.statement.k === 'portee' ? ' portee' : '');
      q.innerHTML = '<b></b><span></span>';
      q.querySelector('b').textContent = b.statement.t;
      q.querySelector('span').innerHTML = b.statement.p;
      out.push(q);
    }
    // Une formule, sans dépendance : l'expression en HTML, puis la liste des
    // symboles. Plusieurs lignes quand une même règle se lit dans deux sens.
    if (b.eq) {
      const f = document.createElement('div'); f.className = 'eq';
      const n = document.createElement('span'); n.className = 'eqnum'; f.appendChild(n);
      const e = document.createElement('div'); e.className = 'expr';
      for (const line of [].concat(b.eq.expr)) {
        const d = document.createElement('div'); d.innerHTML = line; e.appendChild(d);
      }
      f.appendChild(e);
      if (b.eq.where) {
        const dl = document.createElement('dl');
        for (const [sym, def] of b.eq.where) {
          const dt = document.createElement('dt'); dt.innerHTML = sym;
          const dd = document.createElement('dd'); dd.textContent = def;
          dl.append(dt, dd);
        }
        f.appendChild(dl);
      }
      out.push(f);
    }
    if (b.table) {
      const w = document.createElement('div'); w.className = 'tablewrap';
      const head = b.table.head.map(h => '<th scope="col">' + h + '</th>').join('');
      const rows = b.table.rows.map(r =>
        '<tr><th scope="row">' + r[0] + '</th>' + r.slice(1).map(c => '<td>' + c + '</td>').join('') + '</tr>').join('');
      w.innerHTML = '<table><caption></caption><thead><tr>' + head + '</tr></thead><tbody>' + rows + '</tbody></table>';
      w.querySelector('caption').textContent = b.table.caption;
      out.push(w);
    }
    if (b.refs) {
      const ol = document.createElement('ol'); ol.className = 'refs';
      for (const r of b.refs) {
        const li = document.createElement('li');
        li.innerHTML = r.h ? '<a href="' + r.h + '" rel="noopener">' + r.t + '</a>' : r.t;
        ol.appendChild(li);
      }
      out.push(ol);
    }
    return out;
  }

  function render(code) {
    const t = C[code];
    root.lang = t.lang;
    store.set('succinylation-language', code);
    document.title = t.title + ' · Succinylation Atlas';

    one('#eyebrow').textContent = t.eyebrow;
    one('#title').textContent = t.title;
    one('#lede').textContent = t.lede;
    one('#tool span').textContent = t.tool;
    one('#tool').title = t.tool;
    one('#contents-label').textContent = t.contents;
    one('#pin').setAttribute('aria-label', t.pin);
    one('#shut').setAttribute('aria-label', t.close);
    one('#menu').setAttribute('aria-label', t.open);

    const meta = one('#meta'); if (meta) { meta.textContent = '';
    for (const pair of t.meta) {
      const d = document.createElement('div');
      d.innerHTML = '<dt></dt><dd></dd>';
      d.querySelector('dt').textContent = pair[0];
      d.querySelector('dd').textContent = pair[1];
      meta.appendChild(d);
    } }

    one('#abstract h2').textContent = t.abstractTitle;
    const ab = one('#abstract .body'); ab.textContent = '';
    for (const p of t.abstract) { const el = document.createElement('p'); el.textContent = p; ab.appendChild(el); }

    for (const key of ['question', 'methodes', 'resultats', 'limites', 'references']) {
      const s = document.getElementById(key);
      s.querySelector('h2').textContent = t.h[key];
      const body = s.querySelector('.body'); body.textContent = '';
      for (const b of t[key]) for (const node of block(b)) body.appendChild(node);
    }

    const rub = one('#rubrics'), tool = one('#tool');
    rub.textContent = '';   // le lien d'accès est remis après, il fait partie du menu
    for (const r of C.rubrics) {
      const a = document.createElement('a');
      a.href = '#' + r.id; a.textContent = r[code]; a.dataset.section = r.id;
      rub.appendChild(a);
    }
    if (tool) rub.appendChild(tool);   // le lien d'accès ferme le groupe de menus

    // Le bandeau des équipes de recherche, repris de l'édition archivée.
    const cap = document.getElementById('specimen-cap');
    const hint = document.getElementById('specimen-hint');
    // La légende dit d'abord ce qu'on regarde et qu'on peut l'actionner ; le lien suit.
    if (hint) hint.textContent = code === 'fr'
      ? 'Une même zone, deux lectures. Glissez pour comparer.'
      : 'One zone, two readings. Drag to compare.';
    if (cap) cap.textContent = code === 'fr' ? 'Ouvrir la coupe 10x ↳' : 'Open the 10x section ↳';
    if (cap) cap.href = 'champ.html?lang=' + code;
    // En mobile la légende disparaît : le disque lui-même ouvre la coupe.
    const open = document.getElementById('specimen-open');
    if (open) {
      open.href = 'champ.html?lang=' + code;
      open.setAttribute('aria-label', code === 'fr' ? 'Ouvrir la coupe 10x' : 'Open the 10x section');
    }
    const labT = document.getElementById('lab-types'), labL = document.getElementById('lab-laminar');
    if (labT) labT.textContent = code === 'fr' ? 'Types cellulaires' : 'Cell types';
    if (labL) labL.textContent = code === 'fr' ? 'Couleur Laminar' : 'Laminar color';
    const og = t.origin;
    if (og) {
      const ot = document.getElementById('origin-title');
      const ol = document.getElementById('origin-link');
      const oi = document.getElementById('origin-intro');
      const oc = document.getElementById('origin-cell');
      if (oc && og.alt) oc.alt = og.alt;
      if (ot) ot.textContent = og.title;
      if (oi) oi.textContent = og.intro;
      if (ol) { ol.textContent = og.link + ' \u21b3'; ol.href = og.href; }
    }
    const phases = one('#phases');
    if (phases && t.phases) {
      phases.textContent = '';
      for (const ph of t.phases) {
        const a = document.createElement('a');
        a.href = ph.h;
        const tag = document.createElement('span'); tag.textContent = ph.tag;
        const ttl = document.createElement('strong'); ttl.textContent = ph.t;
        const note = document.createElement('small'); note.textContent = ph.s;
        a.append(tag, ttl, note);
        phases.appendChild(a);
      }
    }
    // L'horizon : ce que le protocole ne tranchera pas, posé sous l'échelle des phases.
    const hz = t.horizon, hzT = document.getElementById('horizon-t'),
          hzP = document.getElementById('horizon-p'), hzS = document.getElementById('horizon-s');
    if (hz && hzT && hzP) { hzT.textContent = hz.t; hzP.textContent = hz.p; }
    // Le second paragraphe dit ce qu'un résultat favorable ne permettrait pas côté soin.
    if (hz && hzS) { hzS.textContent = hz.s || ''; }

    const track = one('#people-track');
    const people = C[code] && C[code].people;
    if (track && people) {
      track.textContent = '';
      for (const q of people) {
        const card = document.createElement('div');
        card.dataset.person = q.name;
        card.setAttribute('role', 'group');
        card.setAttribute('aria-label', q.name);
        const head = document.createElement('a');
        head.className = 'paper-portrait'; head.href = q.profil;
        if (q.img) {
          const im = document.createElement('img');
          im.src = q.img; im.width = 46; im.height = 46; im.alt = ''; im.loading = 'lazy';
          head.appendChild(im);
        } else {
          const mono = document.createElement('span');
          mono.className = 'nw-monogram'; mono.setAttribute('aria-hidden', 'true');
          mono.textContent = q.mono || '';
          head.appendChild(mono);
        }
        const who = document.createElement('span');
        who.textContent = q.name;
        const org = document.createElement('small');
        org.textContent = q.org; who.appendChild(org);
        head.appendChild(who);
        const line = document.createElement('p'); line.textContent = q.text;
        const read = document.createElement('a');
        read.className = 'nw-read'; read.href = q.href; read.textContent = q.read;
        card.append(head, line, read);
        track.appendChild(card);
      }
      // Trois fiches pour trois visibles : il n'en reste aucune pour entrer
      // dans le cadre. On double le jeu pour que le défilement reste continu.
      const wanted = 2 * people.length;
      const originals = Array.from(track.children);
      while (track.children.length < wanted) {
        for (const src of originals) {
          if (track.children.length >= wanted) break;
          const copy = src.cloneNode(true);
          copy.setAttribute('aria-hidden', 'true');
          for (const a of copy.querySelectorAll('a')) a.tabIndex = -1;
          track.appendChild(copy);
        }
      }
      window.startPeople && window.startPeople();
    }

    const nav = document.createElement('nav');
    nav.setAttribute('aria-label', t.contents);
    for (const item of C.nav) {
      if (item.sep) { nav.appendChild(document.createElement('hr')).className = 'railsep'; continue; }
      const a = document.createElement('a');
      a.href = item.href || ('#' + item.id);
      if (item.href) a.rel = 'noopener';
      // Le sommaire d'un article numéroté se repère à ses numéros : un seul
      // repère par ligne, visible aussi quand le rail est replié.
      a.innerHTML = '<span class="num" aria-hidden="true"></span><span class="label"></span>';
      a.querySelector('.num').textContent = item.num;
      a.querySelector('.label').textContent = item[code];
      a.setAttribute('aria-label', item[code]);
      nav.appendChild(a);
    }
    const panel = one('#panel'), old = panel.querySelector('nav');
    old ? panel.replaceChild(nav, old) : panel.appendChild(nav);

    const ends = one('#ends'); ends.textContent = '';
    for (const e of t.ends) {
      const a = document.createElement('a');
      a.href = e.h; a.textContent = e.t;
      if (/^https?:/.test(e.h)) a.rel = 'noopener';
      ends.appendChild(a);
    }
    for (const b of all('.lang')) b.setAttribute('aria-pressed', String(b.dataset.lang === code));
    spy();
  }

  /* ---- rail ---- */
  const pin = one('#pin');
  function setPin(on) {
    root.classList.toggle('rail-pinned', on);
    pin.setAttribute('aria-pressed', String(on));
    store.set('succinylation-rail', on ? 'pinned' : 'auto');
  }
  setPin(store.get('succinylation-rail') === 'pinned');
  pin.addEventListener('click', () => setPin(!root.classList.contains('rail-pinned')));

  const drawer = one('#drawer'), railHost = one('#rail'), menu = one('#menu');
  menu.addEventListener('click', () => {
    drawer.appendChild(one('#panel')); drawer.showModal();
    menu.setAttribute('aria-expanded', 'true');
  });
  drawer.addEventListener('close', () => {
    railHost.appendChild(one('#panel')); menu.setAttribute('aria-expanded', 'false');
  });
  one('#shut').addEventListener('click', () => drawer.close());
  drawer.addEventListener('click', e => { if (e.target === drawer || e.target.closest('a')) drawer.close(); });
  matchMedia('(min-width:861px)').addEventListener('change', e => { if (e.matches && drawer.open) drawer.close(); });

  /* ---- barre de progression et section courante ---- */
  const bar = one('#progress');
  addEventListener('scroll', () => {
    const max = document.body.scrollHeight - innerHeight;
    bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, scrollY / max) : 0) + ')';
  }, { passive: true });

  let watcher;
  function spy() {
    watcher?.disconnect();
    const marks = all('section[id], #abstract, h3[id]');
    const seen = new Set();
    watcher = new IntersectionObserver(entries => {
      for (const e of entries) e.isIntersecting ? seen.add(e.target) : seen.delete(e.target);
      let here = null;
      for (const m of marks) if (seen.has(m)) here = m;   // ordre de document : le plus précis gagne
      for (const a of all('#panel a[href^="#"]')) {
        a.setAttribute('aria-current', String(!!here && a.getAttribute('href') === '#' + here.id));
      }
      const top = here && (here.closest('section') || here);
      for (const a of all('#rubrics a')) {
        a.setAttribute('aria-current', String(!!top && a.dataset.section === top.id));
      }
    }, { rootMargin: '-14% 0px -74% 0px' });
    marks.forEach(m => watcher.observe(m));
  }

  const asked = new URLSearchParams(location.search).get('lang');
  const code = [asked, store.get('succinylation-language')].find(v => v === 'fr' || v === 'en') || 'en';
  for (const b of all('.lang')) b.addEventListener('click', () => render(b.dataset.lang));
  render(code);
})();
