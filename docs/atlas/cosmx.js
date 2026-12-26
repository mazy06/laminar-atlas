/* Prépare un groupe de champs CosMx dans la forme exacte qu'attend la coque
   des coupes Xenium. Rien n'est dessiné ici : la coque fait tout le rendu. */
window.CosMxPaquet = (function () {
  'use strict';

  const NOMS = {
    fr: ['Autres', 'PanCK élevé', 'Immunitaire', 'Fibroblastique'],
    en: ['Other', 'PanCK high', 'Immune', 'Fibroblast-like']
  };
  const W = 985, H = 657;
  const GRIS = '747b88';   // le gris « inconnu » de la coque, en thème clair            // emprise d'un champ, en micromètres
  const cache = new Map();
  let groupes = null, tuiles = null;

  async function champ(cle) {
    if (cache.has(cle)) return cache.get(cle);
    const p = (async () => {
      const r = await fetch('../coupes/data/' + cle + '.cells.gz');
      if (!r.ok) throw new Error(cle + ' ' + r.status);
      const buf = await new Response(
        r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
      const texte = new TextDecoder();
      if (texte.decode(new Uint8Array(buf, 0, 4)) !== 'CL02') throw new Error('CL02 ' + cle);
      const n = new DataView(buf).getUint32(4, true);
      const tete = JSON.parse(texte.decode(new Uint8Array(buf, 8, n)));
      const o = 8 + ((n + 3) & ~3), c = tete.columns, m = c.id.length;
      const off = new Uint32Array(buf, o, m + 1);
      const xy = new Float32Array(buf, o + off.byteLength, 2 * tete.points);
      // Couleurs Laminar du champ, là où l'encodage en a produit.
      // Même fichier que le visualiseur des coupes : [id, r, g, b, n].
      const brutes = await fetch('../coupes/data/' + cle + '.rgb.json')
        .then(r => r.ok ? r.json() : null).catch(() => null);
      const teintes = brutes && Object.fromEntries(brutes.map(
        ([id, r, v, b]) => [id, ((1 << 24) + (r << 16) + (v << 8) + b)
          .toString(16).slice(1)]));
      return { m, off, xy, main: c.main, x: c.x, y: c.y, rna: c.rna,
               act: c.act, id: c.id, teintes };
    })();
    cache.set(cle, p);
    return p;
  }

  // Les cases suivent le masque, dans l'ordre même où grid() les reconstruit
  // dans la coque : une case du masque par pas, puis regroupement par taille.
  // Couleur d'une maille sans chevauchement : celle que Laminar donne à la
  // somme des états de la maille, lue dans le champ reconstruit. La fenêtre
  // de d µm est ancrée sur la maille, donc le pixel de son coin la décrit
  // exactement. Aucune moyenne de RGB par cellule n'intervient.
  function teinteMaille(champ, d, u, v, trame) {
    // Une fenêtre plus fine que la trame n'existe pas : on lit alors la
    // première qui existe, celle du pas lui-même.
    const c = champ && (champ[d] || champ[trame]);
    if (!c) return null;
    const px = u * d / trame, py = v * d / trame;
    const i = (py * 257 + px) * 3;
    if (i < 0 || i + 2 >= c.length) return null;
    if (!c[i] && !c[i + 1] && !c[i + 2]) return null;
    return [c[i], c[i + 1], c[i + 2]]
      .map(x => x.toString(16).padStart(2, '0')).join('');
  }

  function cases(cellules, pas, support, hauteur, d, champ, trame) {
    // Une bande ne peut pas être plus fine que la trame : sous le pas, elle
    // ne ferait que redécouper les mêmes mailles en carrés plus petits,
    // séparés par du vide. Elle est alors ramenée au pas lui-même.
    d = Math.max(d, pas);
    const vus = new Set();
    for (let x = 0; x < 256; x++) for (let y = 0; y < hauteur; y++) {
      if (support[y * 256 + x]) vus.add(Math.floor(x * pas / d) * 65536 + Math.floor(y * pas / d));
    }
    const ordre = [...vus].sort((p, q) => p - q);
    const rang = new Map(); ordre.forEach((k, i) => rang.set(k, i));
    const compte = ordre.map(() => [0, 0, 0, 0]), total = ordre.map(() => 0);
    const teinte = ordre.map(() => [0, 0, 0, 0]);
    for (let i = 0; i < cellules.n; i++) {
      const sx = Math.min(255, Math.floor(cellules.x[i] / pas));
      const sy = Math.min(hauteur - 1, Math.floor(cellules.y[i] / pas));
      const k = Math.floor(sx * pas / d) * 65536 + Math.floor(sy * pas / d);
      const r = rang.get(k); if (r === undefined) continue;
      compte[r][cellules.li[i]]++; total[r]++;
      const h = cellules.c[i];
      if (h && h !== GRIS) {
        const v = parseInt(h, 16);
        teinte[r][0] += v >> 16; teinte[r][1] += (v >> 8) & 255;
        teinte[r][2] += v & 255; teinte[r][3]++;
      }
    }
    const li = compte.map(c => c.indexOf(Math.max(...c)));
    const c = ordre.map((k, r) => teinteMaille(champ, d, k >> 16, k & 65535, trame)
      || (teinte[r][3]
        ? [0, 1, 2].map(j => Math.round(teinte[r][j] / teinte[r][3])
            .toString(16).padStart(2, '0')).join('')
        : GRIS));
    return { n: ordre.length, size: d, x: ordre.map(() => 0), y: ordre.map(() => 0),
             c, t: total, lk: cellules.lk, li };
  }

  // Masque d'occupation, une case par pas, comme celui des coupes Xenium.
  function masque(cellules, pas, hauteur) {
    const m = new Uint8Array(256 * hauteur);
    for (let i = 0; i < cellules.n; i++) {
      const sx = Math.min(255, Math.max(0, Math.floor(cellules.x[i] / pas)));
      const sy = Math.min(hauteur - 1, Math.max(0, Math.floor(cellules.y[i] / pas)));
      m[sy * 256 + sx] = 1;
    }
    let s = ''; for (let i = 0; i < m.length; i++) s += String.fromCharCode(m[i]);
    return { support: m, b64: btoa(s) };
  }

  async function paquet(indice, langue) {
    if (!groupes) groupes = await (await fetch('../cosmx-groupes.json')).json();
    if (!tuiles) tuiles = await fetch('../rna-cosmx/index.json')
      .then(r => r.ok ? r.json() : {}).catch(() => ({}));
    const g = groupes.groups[indice];
    // Les transcrits ne sont embarqués que pour une partie des groupes.
    const rna = tuiles['g' + indice] || null;
    const lk = NOMS[langue === 'en' ? 'en' : 'fr'];
    const xs = g.fields.map(f => f.x), ys = g.fields.map(f => f.y);
    const x0 = Math.min(...xs), y1 = Math.max(...ys);
    const morceaux = await Promise.all(g.fields.map(f => champ(f.k)));

    const x = [], y = [], li = [], p = [], c = [], t = [];
    morceaux.forEach((d, idx) => {
      const ox = g.fields[idx].x - x0, oy = y1 - g.fields[idx].y;
      for (let i = 0; i < d.m; i++) {
        const cx = ox + d.x[i], cy = oy + (H - d.y[i]);
        x.push(cx); y.push(cy); li.push(d.main[i]); t.push(d.rna ? d.rna[i] : 0);
        c.push((d.teintes && d.teintes[d.id[i]]) || GRIS);
        // La coque dessine les polygones à ×0,5 : comme les coupes Xenium,
        // les écarts au centre sont donc stockés en demi-micromètres.
        const a = d.off[i], b = d.off[i + 1], poly = [];
        for (let q = a; q < b; q++) {
          poly.push(Math.round((ox + d.xy[2 * q] - cx) * 20) / 10,
                    Math.round((oy + (H - d.xy[2 * q + 1]) - cy) * 20) / 10);
        }
        p.push(poly);
      }
    });

    const cellules = { n: x.length, size: null, x, y, c, t, lk, li, r: 5, p };
    // La segmentation ne rend pas toujours une surface : sous trois points, le
    // contour est incomplet, comme le dit déjà le détail d'une cellule. Le pied
    // de page les compte, plutôt que d'annoncer des contours tous mesurés.
    const incomplets = p.reduce((s, poly) => s + (poly.length < 6 ? 1 : 0), 0);
    const spanX = Math.max(...xs) - x0 + W, spanY = y1 - Math.min(...ys) + H;
    // Le masque compte 256 cases de large et la grille de tuiles 16 × 18 :
    // à 8 µm elles couvrent 2048 × 2304 µm, l'emprise d'une fenêtre Xenium.
    // Un groupe réuni qui la dépasse, en largeur comme en hauteur, passe à
    // 16 µm, où la même grille porte 4096 × 4608 µm.
    const pas = (spanX <= 2048 && spanY <= 2304) ? 8 : 16;
    const hauteur = Math.ceil(spanY / pas) + 1;
    let m = masque(cellules, pas, hauteur);

    // Champ d'embeddings reconstruit hors ligne par tools/champ.py : somme
    // glissante des états à 1 024 dimensions, fenêtres de 8 à 128 µm au pas de
    // 8 µm, couleur par la carte affine distribuée avec les poids Laminar.
    const brut = await fetch('../champs/g' + indice + '.json')
      .then(r => r.ok ? r.json() : null).catch(() => null);
    // Le champ est bâti sur la trame du groupe : il n'est lu que si elle est
    // bien celle du masque, sans quoi les mailles ne se correspondraient pas.
    const laminar = {};
    const pasChamp = brut ? (brut.pas || 8) : 0;
    if (brut && pasChamp === pas) {
      for (const d of [8, 16, 32, 64, 128]) {
        if (brut[d]) laminar[d] = Uint8Array.from(atob(brut[d][0]), v => v.charCodeAt(0));
      }
    }

    // Le support vient du champ quand il existe : les sites où il y a des
    // transcrits, et non les seuls centres de cellules, sinon le champ dense
    // est découpé en confettis entre les cellules.
    if (brut && brut.support && pasChamp === pas) {
      const s = Uint8Array.from(atob(brut.support), v => v.charCodeAt(0));
      if (s.length === 256 * hauteur) m = { support: s, b64: brut.support };
    }

    const couches = { cells: cellules };
    // Toutes les bandes de l'ancienne version. Quand le groupe dépasse
    // l'emprise d'une coupe Xenium, la trame passe à 16 µm : la bande 8 µm
    // reste offerte, mais montre alors la trame, et l'annonce.
    for (const d of [8, 16, 32, 64, 128])
      couches['bins' + d] = cases(cellules, pas, m.support, hauteur, d,
                                  laminar, pas);
    couches.tx = { n: rna ? rna.total : 0, size: null };

    const total = g.fovs.length;
    const titre = (langue === 'en' ? 'slide ' : 'lame ') + g.slide
      + ' · ' + Math.round(spanX) + ' × ' + Math.round(spanY) + ' µm';
    const nb = new Intl.NumberFormat(langue === 'en' ? 'en-US' : 'fr-FR');

    return {
      genre: 'cosmx',
      // La coque ajuste la vue sur l'emprise d'une fenêtre Xenium ; un groupe
      // CosMx est plus petit et doit donner son propre cadre, sans quoi il
      // n'occupe qu'une fraction de la vue aux échelles d'ensemble.
      cadre: [spanX, spanY],
      tuiles: rna ? '../rna-cosmx/' : '',
      pas: pas,
      DATA: { sections: { pl: { title: titre, layers: couches } }, results: {} },
      centre: [spanX / 2, spanY / 2],
      // Atlas des transcrits : aucun pour ces champs, donc aucune tuile à demander.
      atlas: {
        id: rna ? 'g' + indice : 'cosmx-' + g.slide, origin: [0, 0], base: [0, 0],
        total: rna ? rna.total : 0, encoded: rna ? rna.retained.reduce((p, q) => p + q, 0) : 0,
        central: 0, centralEncoded: 0,
        labels: lk, genes: rna ? rna.genes : [], controls: [],
        counts: rna ? rna.counts : lk.map(() => 0),
        retained: rna ? rna.retained : lk.map(() => 0),
        sizes: rna ? rna.sizes : new Array(288).fill(0),
        sha256: '', bytes: rna ? rna.bytes : 0,
        height: hauteur, mask: m.b64, edges: [0, 0, spanX, spanY],
        // Mêmes clés que les coupes Xenium : la coque y lit l'image dense
        // des vues d'ensemble et compartiment. Vides si le champ manque.
        layers: {
          // Fenêtres de deux et quatre fois la trame, le rapport que décrit
          // make.py. À 8 µm ce sont celles de 16 et 32, comme pour le Xenium ;
          // à 16 µm, celles de 32 et 64, sans quoi la plus fine serait la
          // trame elle-même, donc pas lissée du tout.
          16: (brut && pasChamp === pas && brut[2 * pas]) || ['', ''],
          32: (brut && pasChamp === pas && brut[4 * pas]) || ['', '']
        }
      },
      langues: {
        [langue]: {
          ici: lk.slice(0, 4),
          refaitIci: false,
          tag: (langue === 'en' ? 'Slide ' : 'Lame ') + g.slide + ' · '
            + total + (langue === 'en' ? (total > 1 ? ' adjacent fields' : ' field')
                                       : (total > 1 ? ' champs adjacents' : ' champ')),
          meta: '<b>' + nb.format(cellules.n) + '</b> '
            + (langue === 'en' ? 'cells' : 'cellules') + ' · <b>' + lk.length + '</b> '
            + (langue === 'en' ? 'families' : 'familles') + '<br>'
            + (langue === 'en'
               ? 'CosMx · fields ' + g.fovs.join('/')
                 + (rna ? ' · ' + nb.format(rna.total) + ' transcripts'
                        : ' · no transcripts bundled')
               : 'CosMx · champs ' + g.fovs.join('/')
                 + (rna ? ' · ' + nb.format(rna.total) + ' transcrits'
                        : ' · transcrits non embarqués')),
          titreRef: langue === 'en' ? 'estimated types' : 'types estimés',
          labGauche: langue === 'en' ? 'estimated cell types' : 'types cellulaires estimés',
          labDroite: langue === 'en' ? 'embedding field' : "champ d'embeddings",
          nbTerritoires: String(lk.length),
          empreintes: (langue === 'en' ? 'measured outlines' : 'contours mesurés')
            + (incomplets
               ? (langue === 'en'
                  ? ' · ' + nb.format(incomplets)
                    + (incomplets > 1 ? ' incomplete' : ' incomplete')
                  : ' · ' + nb.format(incomplets)
                    + (incomplets > 1 ? ' incomplets' : ' incomplet'))
               : '')
        }
      }
    };
  }

  return paquet;
})();
