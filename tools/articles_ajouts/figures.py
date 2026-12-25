"""Schémas des compléments, composés avec les dessins de l'édition archivée.

Rien n'est redessiné : le cycle vient de la figure 05, le noyau purique de la 08,
les deux voies de la 11, les cellules de la N1 et les barres de la 05. Ils sont lus
dans docs/guide à la génération. Ici on ne change que ce que chaque étape montre.
"""
import functools
import math
import pathlib
import re

GUIDE = pathlib.Path(__file__).resolve().parents[2] / 'docs/guide'


@functools.lru_cache
def guide(langue):
    return (GUIDE / f'10x-{langue}.txt').read_text(encoding='utf-8')


def extrait(langue, ancre, ouvre, ferme, inclus=True):
    """Un dessin de l'archive : du repère `ouvre` au repère `ferme`, après `ancre`."""
    t = guide(langue)
    a = t.index(ouvre, t.index(ancre))
    b = t.index(ferme, a)
    return t[a:b + len(ferme) if inclus else b]


def pas(ident, numero, m, dessin):
    """Une figure en quatre temps ; `m` porte titre, étapes, notes et légende."""
    boutons = ''.join(
        f'<button type="button" aria-pressed="{"true" if i == 0 else "false"}" data-pas="{i}">'
        f'<span>0{i + 1}</span> {nom}</button>' for i, nom in enumerate(m['etapes']))
    notes = ''.join(f'<div class="nw-state"><b>{t}</b><span>{p}</span></div>' for t, p in m['notes'])
    return (f'<figure id="{ident}" class="nw-trace aj" data-stage="0"><div class="plate">'
            f'<div class="fighead"><span class="fignum">Fig. {numero}</span><b>{m["titre"]}</b>'
            f'<button type="button" class="aj-lire">Pause</button></div>'
            f'<div class="nw-plot">{dessin(m)}</div>'
            f'<div class="nw-steps" role="group" aria-label="{m["choisir"]}">{boutons}</div>'
            f'<div class="nw-notes" aria-live="polite">{notes}</div></div>'
            f'<figcaption>{m["legende"]}</figcaption></figure>')


def mots(m, x, y):
    return ''.join(f'<text x="{x}" y="{y}" text-anchor="middle" class="aj-etat aj-mot aj-mot{k}">{mot}</text>'
                   for k, mot in enumerate(m['etats']))


def cycle(m):
    """Figure 05 : le même cycle, avec les huit enzymes sur leurs réactions."""
    svg = extrait(m['langue'], 'id="animation-5"', '<svg class="cycle"', '</svg>')
    svg = re.sub(r'<svg[^>]*>', f'<svg class="cycle" viewBox="0 0 437 312" role="img" aria-label="{m["alt"]}">', svg, count=1)
    svg = re.sub(r'(<g class="k-node" data-step="\d")[^>]*>', r'\1>', svg)
    svg = re.sub(r'<g class="stopgate".*?</g>', '', svg, flags=re.S)
    svg = re.sub(r'(<text x="189" y="169"[^>]*>)[^<]*', rf'\g<1>{m["cycle"][0]}', svg)
    svg = re.sub(r'(<text x="189" y="193"[^>]*>)[^<]*', rf'\g<1>{m["cycle"][1]}', svg)
    svg = svg.replace('class="k-tail" d=""', 'class="k-tail" d="M189 53A101 101 0 1 1 188.9 53"')
    places = [('CS', 143, 43, 'middle'), ('ACO2', 235, 43, 'middle'), ('IDH3α', 299, 113, 'start'),
              ('OGDH', 299, 204, 'start'), ('SUCLG1', 240, 285, 'start'), ('SDHA', 146, 272, 'end'),
              ('FH', 78, 204, 'end'), ('MDH2', 78, 113, 'end')]
    ajout = ''
    for i, (nom, x, y, cote) in enumerate(places):
        a = math.radians(-112.5 + 45 * i)
        cle = {'SDHA': 'sdha', 'FH': 'fh'}.get(nom, 'autre')
        ajout += (f'<g class="aj-enz aj-{cle}"><text x="{x}" y="{y}" text-anchor="{cote}">{nom}</text>'
                  f'<g class="aj-porte" transform="translate({189 + 101 * math.cos(a):.2f} {154 + 101 * math.sin(a):.2f})">'
                  '<circle r="13" fill="var(--figure)"/><path d="m-8-8 16 16M-8 8 8-8" stroke="var(--bad)" '
                  'stroke-width="4" stroke-linecap="round"/></g></g>')
    svg = svg.replace('</svg>', ajout + '</svg>')
    pool = extrait(m['langue'], 'id="animation-12"', '<g class="targetpool">', '</g>')
    pool = re.sub(r'(<text x="322"[^>]*>)[^<]*', rf'\g<1>{m["purines"]}', pool)
    droite = ('<svg viewBox="196 40 200 140" aria-hidden="true"><g class="stream aj-debit">'
              '<path class="trackbg" d="M210 92H284" stroke-width="12" stroke-linecap="round" fill="none"/>'
              '<path class="trackline" d="M210 92H284" fill="none" stroke-width="2.2"/>'
              '<g class="passing"><circle r="5.6"/><circle r="5.6"/></g></g>' + pool + mots(m, 322, 172) + '</svg>')
    return f'<div class="aj-duo"><div class="k-diagram">{svg}</div><div class="aj-pool">{droite}</div></div>'


def traceurs(m):
    """Figure 08 : le même noyau et la même clé, un traceur à la fois."""
    svg = extrait(m['langue'], 'pair atoms', '<svg class="ring"', '</svg>')
    svg = re.sub(r'aria-label="[^"]*"', f'aria-label="{m["alt"]}"', svg, count=1)
    svg = re.sub(r'<g data-source="(\w+)">(<circle.*?<text[^>]*>)([CN])',
                 lambda g: f'<g class="aj-atome{" aj-c" if g.group(3) == "C" else ""}" data-source="{g.group(1)}">'
                           + g.group(2) + g.group(3), svg)
    teintes = ('gold', 'accent', 'rose', 'ink')
    cle = ''.join(f'<div class="aj-cle{k}"><i style="background:var(--{c})"></i><span>{nom}</span><b>{masse} {sens}</b></div>'
                  for k, (c, nom, (masse, sens)) in enumerate(zip(teintes, m['etapes'], m['masses'])))
    return (f'<div class="pair atoms"><div>{svg}</div><div><small class="aj-sdh">{m["sdh"]}</small>'
            f'<div class="keylist">{cle}</div></div></div>')


def sources(m):
    """Figure 11 : les mêmes interrupteurs et les mêmes conduits."""
    svg = extrait(m['langue'], 'id="animation-12"', '<svg viewBox="0 0 384 184"', '</svg>')
    svg = re.sub(r'aria-label="[^"]*"', f'aria-label="{m["alt"]}"', svg, count=1)
    svg = svg.replace('viewBox="0 0 384 184"', 'viewBox="0 0 390 184"')
    svg = re.sub(r'<path d="M313 75.*?/>', '<text x="322" y="99" fill="currentColor" font-size="20" '
                 'font-weight="650" text-anchor="middle">1 C</text>', svg, flags=re.S)
    svg = re.sub(r'(<text x="322" y="151"[^>]*>)[^<]*', rf'\g<1>{m["sortie"]}', svg)
    svg = svg.replace('</svg>', mots(m, 322, 173) + '</svg>')
    portes = ''.join(
        f'<button role="switch" aria-checked="true" class="gate" data-gate="{k}" type="button" aria-label="{nom}, {sous}">'
        f'<span class="gate-title"><span class="ab">{"AB"[k]}</span><b>{nom}</b></span><span class="gate-sub">{sous}</span>'
        f'<span class="switchline"><i></i><span data-oui="{m["ouverte"]}" data-non="{m["fermee"]}">{m["ouverte"]}</span></span></button>'
        for k, (nom, sous) in enumerate(((m['serine'], m['milieu']), (m['trp'], m['via']))))
    return f'<div class="route-layout"><div class="gate-buttons">{portes}</div><div class="routepic">{svg}</div></div>'


def transport(m):
    """Figure N1 : les mêmes cellules, regroupées en amas, puis reliées."""
    n1 = 'id="animation-newman"'
    tumeur = extrait(m['langue'], n1, '<g color="var(--nw-blue)">', '<g color="var(--nw-gold)">', False)
    stroma = extrait(m['langue'], n1, '<g color="var(--nw-gold)">', '<g class="nw-route">', False)
    caf, mal, loin = [(10, 8), (88, 72), (14, 138)], [(217, 8), (295, 72), (221, 138)], [(489, 8), (567, 72), (493, 138)]
    centre = lambda p: (p[0] + 50, p[1] + 37)
    out = [f'<svg class="nw-map" viewBox="0 0 680 258" role="img" aria-label="{m["alt"]}"><defs>'
           f'<symbol id="ajTumeur" viewBox="6 4 290 216">{tumeur}</symbol>'
           f'<symbol id="ajStroma" viewBox="380 6 290 216">{stroma}</symbol></defs>']
    for pts, dessin, groupe in ((caf, 'ajStroma', ''), (mal, 'ajTumeur', ''), (loin, 'ajTumeur', ' class="aj-hors"')):
        out.append(f'<g{groupe}>' + ''.join(f'<use href="#{dessin}" x="{x}" y="{y}" width="100" height="74"/>' for x, y in pts) + '</g>')
    out.append(f'<g class="aj-ecart"><path d="M190 226H215M190 219v14M215 219v14"/><text x="202" y="252" text-anchor="middle">{m["pres"]}</text>'
               f'<path d="M397 226H487M397 219v14M487 219v14"/><text x="442" y="252" text-anchor="middle">{m["loin"]}</text></g>')
    # L'épaisseur est un exemple : ligand et récepteur présents, distance courte.
    out.append('<g class="aj-liens">')
    for a, b, e in ((1, 0, 6), (1, 2, 3.4), (0, 0, 2.4)):
        (x, y), (u, v) = centre(caf[a]), centre(mal[b])
        out.append(f'<path d="M{x} {y}L{u} {v}" stroke-width="{e}" pathLength="1"/>')
    out.append('</g>')
    for p in (caf[0], caf[1], mal[0], mal[2]):
        x, y = centre(p)
        out.append(f'<g class="aj-gene" transform="translate({x} {y})"><circle r="15" class="nw-glow"/><circle r="8.5" class="nw-mass"/></g>')
    return (f'<div class="nw-labels"><b>{m["caf"]}</b><b>{m["mal"]}</b><b>{m["mal"]}</b></div>' + ''.join(out) + '</svg>')


def barres(ident, numero, m):
    """Figure 05 : la même échelle graduée, une ligne par mesure."""
    maxi, pas_ = m['echelle']
    lignes = ''
    for k, (nom, a, b, texte) in enumerate(m['lignes']):
        reste = f'<i class="aj-reste" style="--lo:{a / maxi * 100:.1f}%;--hi:{(a + b) / maxi * 100:.1f}%"></i>' if b else ''
        lignes += (f'<div><span>{nom}</span><strong{" class=warm" if k else ""}>{texte}</strong></div>'
                   f'<div class="scale">{reste}<i style="--lo:0%;--hi:{a / maxi * 100:.1f}%"></i></div>')
    ticks = ''.join(f'<span>{v}</span>' for v in range(0, maxi + 1, pas_))
    note = f'<small>{m["note"]}</small>' if 'note' in m else ''
    return (f'<figure id="{ident}" class="aj-mesure"><div class="plate"><div class="fighead"><span class="fignum">Fig. {numero}</span>'
            f'<b>{m["titre"]}</b></div><div class="canvas"><div class="k-measures"><div><b>{m["mesure"][0]}</b>'
            f'<small>{m["mesure"][1]}</small></div><div class="range">{lignes}'
            f'<div class="ticks" aria-hidden="true">{ticks}</div></div>{note}</div></div></div>'
            f'<figcaption>{m["legende"]}</figcaption></figure>')
