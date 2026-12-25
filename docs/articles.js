// La page Articles : même barre, même typographie que l'étude.
(function () {
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch {} }
  };
  const asked = new URLSearchParams(location.search).get('lang');
  const code = [asked, store.get('succinylation-language')].find(v => v === 'fr' || v === 'en') || 'en';
  const t = window.ARTICLES[code];
  document.documentElement.lang = code;
  store.set('succinylation-language', code);

  const one = s => document.querySelector(s);
  document.title = t.title + ' · Succinylation Atlas';
  one('#eyebrow').textContent = t.eyebrow;
  one('#title').textContent = t.h1;
  one('#lede').textContent = t.lede;
  one('#back').textContent = t.back;
  one('#tool span').textContent = code === 'fr' ? 'Jeu de données' : 'Dataset';
  for (const b of document.querySelectorAll('#lang .lang')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === code));
    b.addEventListener('click', () => {
      const u = new URL(location.href);
      u.searchParams.set('lang', b.dataset.lang);
      location.href = u.toString();
    });
  }
  // Les liens internes gardent la langue choisie.
  for (const a of [one('#back'), one('#tool')]) a.href += '?lang=' + code;

  const link = (href, text, out) => {
    const a = document.createElement('a');
    a.href = href; a.textContent = text;
    if (out) { a.target = '_blank'; a.rel = 'noopener noreferrer'; }
    return a;
  };

  const box = one('#choices');
  for (const art of t.arts) {
    const el = document.createElement('article');
    const tag = document.createElement('span'); tag.textContent = art.tag;
    const h = document.createElement('h3'); h.textContent = art.t;
    const p = document.createElement('p'); p.textContent = art.p;
    const read = link(art.readh, art.readt); read.className = 'nw-read';
    const foot = document.createElement('div');
    foot.append(link(art.whoh, art.whot), document.createTextNode(' · '),
                link(art.doi, code === 'fr' ? 'Publication ↗' : 'Paper ↗', true));
    el.append(tag, h, p, read, foot);
    box.appendChild(el);
  }

  const s = t.shiau, sh = one('#shiau');
  const se = document.createElement('div'); se.className = 'eyebrow'; se.textContent = s.eyebrow;
  const sh3 = document.createElement('h3'); sh3.textContent = s.t;
  const sp = document.createElement('p'); sp.textContent = s.p;
  const nav = document.createElement('nav');
  for (const l of s.links) {
    const a = link(l.h, l.t, l.out);
    if (!l.out) a.className = 'nw-read';
    nav.appendChild(a);
  }
  sh.append(se, sh3, sp, nav);

  // Les explications, puis leur moteur, puis le lexique : chacun lit la page
  // telle que le précédent la laisse.
  const charger = src => new Promise((ok, non) => {
    const el = document.createElement('script');
    el.src = src; el.onload = ok; el.onerror = non;
    document.body.appendChild(el);
  });
  const chapitre = one('#chapitre');
  fetch('articles/' + code + '.html')
    .then(r => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
    .then(html => { chapitre.innerHTML = html; return charger('articles/moteur-' + code + '.js'); })
    .catch(() => {
      const p = document.createElement('p');
      p.append(code === 'fr' ? 'Les explications n’ont pas pu être chargées entièrement. ' : 'The explanations could not be fully loaded. ',
               link('etude-v1.html#articles', code === 'fr' ? 'Lire l’édition archivée' : 'Read the archived edition'));
      chapitre.prepend(p);
    })
    .then(() => charger('lexique.js'))
    .then(() => {
      // Le navigateur a cherché l'ancre avant que la section existe.
      const cible = location.hash && document.getElementById(location.hash.slice(1));
      if (cible) cible.scrollIntoView();
    });
})();
