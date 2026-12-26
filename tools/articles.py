"""Assemble la lecture des trois articles pour docs/articles.html.

Le texte, les figures et leur moteur viennent de l'édition archivée, repris tels
quels ; seules les sections marquées « Complément » (tools/articles_ajouts) sont
nouvelles. L'archive elle-même n'est pas modifiée.

Repris du guide (docs/guide) :
  sections s5 à carina-shiau, sans les notions de base s1 à s4, écartées sur
  décision de l'investigateur du 25 décembre 2026 ;
  le moteur : lecteur du cycle, laboratoires, agrandissement, lecture par étapes ;
  les seules règles de style dont ces sections se servent.

Le guide mêle ce moteur aux données de tissu, soit 1,8 Mo sans rapport avec les
articles : on ne garde que les blocs utiles. Ses styles visent la page entière ;
ils sont limités ici au conteneur `.chapitre`.

Sorties : docs/articles/{fr,en}.html, moteur-{fr,en}.js, figures.css.
"""
import gzip
import importlib
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = ROOT / 'docs'
GUIDE = SITE / 'guide'
SORTIE = SITE / 'articles'
BLOC = re.compile(r'@@BLOC([0-9a-f]{16})@@')
sys.path.insert(0, str(ROOT / 'tools'))


def entre(texte, ouvre, ferme, depuis=0):
    """Du repère `ouvre`, inclus, au repère `ferme`, exclu."""
    a = texte.index(ouvre, depuis)
    return texte[a:texte.index(ferme, a)]


def lire(nom):
    return (GUIDE / nom).read_text(encoding='utf-8')


def corps(guide, table, ajouts):
    a = guide.index('<section id="s5"')
    b = guide.index('</section>', guide.index('id="carina-shiau"')) + len('</section>')
    texte = BLOC.sub(lambda m: table[m.group(1)], guide[a:b])
    if texte.count('<section') != texte.count('</section>'):
        raise SystemExit('Sections déséquilibrées : extraction à revoir.')
    for ident, html in ajouts.AJOUTS.items():
        fin = texte.index('</section>', texte.index(f'id="{ident}"')) + len('</section>')
        texte = texte[:fin] + '\n' + html + texte[fin:]
    ids = re.findall(r'\bid="([^"]+)"', texte)
    if len(ids) != len(set(ids)):
        raise SystemExit(f'Ancres en double : {sorted({i for i in ids if ids.count(i) > 1})}')
    # Une ancre dont la cible n'est pas ici renvoie à l'édition archivée.
    texte = re.sub(r'<a([^>]*?)href="#([^"]+)"',
                   lambda m: m.group(0) if m.group(2) in ids else f'<a{m.group(1)}href="etude-v1.html#{m.group(2)}"',
                   texte)
    return ajouts.INTRO + texte


def dessins(script, table, utiles):
    ligne = script[:script.index('\n')]
    art = json.loads(ligne[ligne.index('{'):ligne.rindex('}') + 1])
    art = {k: art[k] for k in utiles}
    return json.loads(BLOC.sub(lambda m: table[m.group(1)], json.dumps(art)))


def moteur(guide, recherche, art):
    script = entre(guide, '<script>', '</script>', guide.index('id="carina-shiau"'))[len('<script>'):].lstrip('\n')
    morceaux = [
        'const ART = ' + json.dumps(art, ensure_ascii=False) + ';\n',
        entre(script, 'const reducedMotion=', 'const $=s=>'),
        entre(script, 'const $=s=>', 'const root='),
        entre(script, 'function paintArt', 'const glossary='),
        "const zoom=$('#zoom');\n",
        entre(script, 'let magnification=', 'for(const d of [glossary'),
        "zoom.addEventListener('click',e=>{if(e.target===zoom)zoom.close()});\n"
        "zoom.addEventListener('close',resumeLabs);\n",
        entre(recherche, 'function atlasStepLoop', "(()=>{\n'use strict'"),
        entre(recherche, "(()=>{\n const figure=document.getElementById('animation-newman')", 'const data=__ATLAS'),
        # Les schémas ajoutés se lisent avec le même lecteur que la figure N1.
        "for(const figure of $$('.nw-trace.aj')){\n"
        " const stops=[...figure.querySelectorAll('[data-pas]')],gates=[...figure.querySelectorAll('.gate')];\n"
        " const player=atlasStepLoop(figure.querySelector('.aj-lire'),stops.length,8200,i=>{\n"
        "  figure.dataset.stage=String(i);\n"
        "  stops.forEach((b,j)=>b.setAttribute('aria-pressed',String(i===j)));\n"
        # Deux interrupteurs, donc quatre états : l'étape se lit en binaire.
        "  gates.forEach((b,k)=>{const off=Boolean(i>>k&1),mot=b.querySelector('[data-oui]');\n"
        "   b.setAttribute('aria-checked',String(!off));mot.textContent=off?mot.dataset.non:mot.dataset.oui;\n"
        "   figure.querySelector('.stream[data-stream=\"'+k+'\"]').classList.toggle('inactive',off)});\n"
        "  if(gates.length)figure.querySelector('.targetpool').classList.toggle('low',i===3);\n"
        " });\n"
        " gates.forEach((b,k)=>b.addEventListener('click',()=>player.select(Number(figure.dataset.stage)^(1<<k))));\n"
        " stops.forEach((b,j)=>b.addEventListener('click',()=>player.select(j)));\n"
        "}\n"]
    code = '(function(){\n' + ''.join(morceaux) + '})();\n'
    if '@@BLOC' in code or '__ATLAS' in code or '__ETUDE' in code:
        raise SystemExit('Le moteur garde un repère non résolu.')
    return code


# ---------- styles ----------

def blocs_css(css):
    """Découpe une feuille en couples (prélude, contenu)."""
    i, n = 0, len(css)
    while i < n:
        o = css.find('{', i)
        if o < 0:
            return
        prelude, prof, j = css[i:o].strip(), 1, o + 1
        while prof:
            prof += {'{': 1, '}': -1}.get(css[j], 0)
            j += 1
        yield prelude, css[o + 1:j - 1]
        i = j


def selecteurs(prelude):
    out, prof, debut = [], 0, 0
    for i, c in enumerate(prelude):
        prof += (c in '([') - (c in ')]')
        if c == ',' and not prof:
            out.append(prelude[debut:i])
            debut = i + 1
    return [re.sub(r'\s+', ' ', s).strip() for s in out + [prelude[debut:]]]


def limiter(sel, vocabulaire):
    """Restreint un sélecteur au chapitre, ou None s'il n'y sert pas."""
    if re.match(r'(html|body|:root|\*|#debut|\[data-theme)', sel):
        return None
    if not all(nom in vocabulaire for nom in re.findall(r'[.#]([A-Za-z][\w-]*)', sel)):
        return None
    m = re.match(r'(main#lecture|#lecture|main)(?![\w-])\s*(.*)', sel)
    if m:
        return f'#lecture .chapitre {m.group(2)}' if m.group(2)[:1] not in ('', ':', '[') else None
    return '.chapitre ' + sel


def styles(css, vocabulaire):
    out = []
    for prelude, contenu in blocs_css(css):
        if prelude.startswith('@keyframes'):
            if prelude.split()[1] in vocabulaire:
                out.append(f'{prelude}{{{contenu}}}')
        elif prelude.startswith('@'):
            if prelude.startswith('@media print'):
                continue
            dedans = styles(contenu, vocabulaire)
            if dedans:
                out.append(f'{prelude}{{\n{dedans}\n}}')
        else:
            gardes = [s for s in (limiter(s, vocabulaire) for s in selecteurs(prelude)) if s]
            if gardes:
                out.append(f'{",".join(gardes)}{{{contenu.strip()}}}')
    return '\n'.join(out)


def feuille(debut, textes):
    css = '\n'.join(re.findall(r'<style[^>]*>(.*?)</style>', debut, re.S))
    css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
    vocabulaire = set(re.findall(r'[A-Za-z][\w-]*', textes))
    vocabulaire |= set(re.findall(r'animation(?:-name)?:\s*([\w-]+)', css))
    # La palette claire de l'archive, limitée au chapitre : ses figures gardent leurs couleurs.
    palette = re.search(r':root,:root\[data-theme=light\]\s*\{([^}]*)\}', css).group(1)
    couleurs = {k: v.strip() for k, v in re.findall(r'--([\w-]+):([^;}]+)', palette) if re.match(r'\s*(#|rgba?\()', v)}
    propres = (pathlib.Path(__file__).parent / 'articles_ajouts/figures.css').read_text(encoding='utf-8')
    return ('/* Produit par tools/articles.py : styles repris de docs/guide, limités à .chapitre. */\n'
            '.chapitre{container-type:inline-size;' + ''.join(f'--{k}:{v};' for k, v in couleurs.items()) + '}\n'
            + styles(css, vocabulaire) + '\n' + propres)


def credits(art, titre):
    vus = sorted({f"{v['by']} ({v['lic']})" for v in art.values()})
    return f'<p class="aj-credits">{titre} · ' + ' · '.join(vus) + '</p>'


def build():
    SORTIE.mkdir(exist_ok=True)
    with gzip.open(SITE / 'data/common.bin', 'rt', encoding='utf-8') as f:
        table = json.load(f)
    recherche, textes = lire('research.txt'), ''
    # L'archive marque ses liens d'un \u2197 en diagonale. Le site actuel emploie
    # la flèche à angle droit \u21b3, celle que le sommaire pose devant ses
    # sous-sections.
    fleche = lambda s: s.replace('\u2197', '\u21b3')
    for langue in ('fr', 'en'):
        guide = lire(f'10x-{langue}.txt')
        ajouts = importlib.import_module(f'articles_ajouts.{langue}')
        html = corps(guide, table, ajouts)
        script = entre(guide, '<script>', '</script>', guide.index('id="carina-shiau"'))[len('<script>'):].lstrip('\n')
        art = dessins(script, table, sorted(set(re.findall(r'data-art="([^"]+)"', html))))
        source_zoom = guide if '<dialog id="zoom"' in guide else lire(f'start-{langue}.txt')
        html += credits(art, ajouts.CREDITS) + entre(source_zoom, '<dialog id="zoom"', '</dialog>') + '</dialog>\n'
        code = moteur(guide, recherche, art)
        (SORTIE / f'{langue}.html').write_text(fleche(html), encoding='utf-8')
        (SORTIE / f'moteur-{langue}.js').write_text(fleche(code), encoding='utf-8')
        textes += re.sub(r'base64,[^"\']+', '', html + code)
    (SORTIE / 'figures.css').write_text(fleche(feuille(lire('start-fr.txt'), textes)), encoding='utf-8')
    for f in sorted(SORTIE.iterdir()):
        print(f'{f.name:14} {f.stat().st_size / 1024:7.1f} Ko')


if __name__ == '__main__':
    build()
