/* Amorçage de la coque : il ne fait que lui apporter ses données.
   La coque elle-même est le code des pages Xenium, recopié tel quel ;
   les champs CosMx lui sont servis sous la même forme. */
(async function () {
  'use strict';
  const q = new URLSearchParams(location.search);
  const lang = ['fr', 'en'].includes(q.get('lang')) ? q.get('lang') : 'fr';
  const coupe = q.get('coupe') || 'x:10x';

  function raté(message) {
    const el = document.querySelector('.tag') || document.body;
    el.textContent = message;
  }

  let paquet;
  try {
    if (coupe.startsWith('c:')) {
      await new Promise((ok, non) => {
        const s = document.createElement('script');
        s.src = 'cosmx.js'; s.onload = ok; s.onerror = () => non(new Error('cosmx.js'));
        document.head.appendChild(s);
      });
      paquet = await window.CosMxPaquet(Number(coupe.slice(2)), lang);
    } else {
      const nom = coupe.replace(/^x:/, '');
      const r = await fetch(nom + '.json');
      if (!r.ok) throw new Error(nom + ' ' + r.status);
      paquet = await r.json();
    }
  } catch (e) {
    raté(String(e && e.message || e));
    return;
  }

  const L = paquet.langues[lang] || paquet.langues.fr;
  window.ATLAS = {
    DATA: paquet.DATA,
    atlas: paquet.atlas,
    centre: paquet.centre,
    ici: L.ici,
    refaitIci: L.refaitIci,
    // Les tuiles d'ARN restent là où l'ancienne édition les a déposées.
    cadre: paquet.cadre || null,
    tuiles: paquet.tuiles || '../rna-v1/',
    pas: paquet.pas || 8
  };

  const remplir = s => s.replace(/@@(\w+)@@/g, (m, k) => (k in L ? L[k] : m));

  // Les libellés du balisage, puis ceux que le script porte dans ses chaînes.
  const inerte = document.getElementById('coque');
  const code = remplir(inerte.textContent);
  for (const el of document.querySelectorAll('.tag, .meta')) {
    el.innerHTML = remplir(el.innerHTML);
  }

  const vrai = document.createElement('script');
  vrai.textContent = code;
  document.body.appendChild(vrai);
})();
