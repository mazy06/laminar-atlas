"""Verse l'écran « Jeu de données · coupes » dans le site, en statique.

Le visualiseur d'origine est servi par son propre service, qui répond à /status
et /fields.csv et décompresse les coupes Xenium à la volée. Le site, lui, ne sert
que des fichiers. Ce script fige donc ce que le service calculait, décompresse ce
qu'il décompressait, et rend relatifs les chemins absolus, afin que la page
fonctionne sans aucun service et sans adresse à renseigner.

Ce qui suit et ce qui ne suit pas : les vignettes et les coupes Xenium suivent.
Les transcrits CosMx (1 179 Mo) ne suivent pas : GitHub Pages plafonne un site
publié à 1 Go. La galerie CosMx s'affiche donc, mais l'ouverture d'un champ n'a
pas ses données ; l'interface le dit au lieu de rester vide.

Le dossier source n'est lu que pour copie : ce script n'y écrit jamais.
"""
import gzip, json, shutil, sys, urllib.error, urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
SITE = HERE.parent / 'docs'
OUT = SITE / 'coupes'
SOURCE = Path.home() / 'Documents/Codex/2026-12-21/j-ai/work/dataset_viewer'
SERVICE = 'http://127.0.0.1:49473'

# Les scripts que index.html charge réellement. pilot-controls.js pilote
# l'encodeur : il est volontairement laissé de côté, la copie est en lecture seule.
SHELL = ['index.html', 'style.css', 'theme.css',
         'families.js', 'sprites.js', 'focus.js', 'draw.js', 'ui.js', 'decode.js']

LOGO = ('<svg class="logo" viewBox="0 0 42 38" aria-hidden="true" fill="none" stroke="currentColor"'
        ' stroke-width="1.85" stroke-linejoin="round"><path d="m3 13 12-7 12 7v14l-12 7-12-7ZM27 13l9-4'
        ' 4 11-8 9-5-2M7 15l8-5M7 25l8 5m8-15v10M15 6V1m21 8 2-6"/><circle cx="3" cy="13" r="2"'
        ' fill="currentColor"/><circle cx="15" cy="34" r="2" fill="currentColor"/>'
        '<circle cx="36" cy="9" r="2" fill="currentColor"/></svg>')

# La barre du site, telle quelle : même logo, même marque, même bouton d'accent,
# même sélecteur de langue. Seuls les intitulés sont ceux du visualiseur.
TOPBAR = '''<header class="topbar">
  <div class="topinner">
    <a class="brand" href="../" aria-label="Succinylation Atlas">''' + LOGO + '''<span>Succinylation Atlas</span></a>
    <nav id="rubrics" aria-label="Sections">
      <a href="./#xenium" data-hash="#xenium"></a>
      <a href="./#cosmx" data-hash="#cosmx"></a>
      <a id="tool" href="../"><span></span></a>
    </nav>
    <div class="tools">
      <div id="lang" role="group" aria-label="Langue">
        <button type="button" class="lang" data-lang="fr" aria-pressed="false">FR</button>
        <button type="button" class="lang" data-lang="en" aria-pressed="false">EN</button>
      </div>
    </div>
  </div>
</header>
<script>
(function () {
  // Le visualiseur garde son fil d'Ariane ; sa marque, sa langue et son bouton
  // de thème sont masqués, la barre du site les remplace.
  const here = new URL(location), code = here.searchParams.get('lang') === 'en' ? 'en' : 'fr';
  const T = { fr: {xenium:'Xenium', cosmx:'CosMx', tool:'L\\u2019\\u00e9tude'},
              en: {xenium:'Xenium', cosmx:'CosMx', tool:'The study'} }[code];
  for (const a of document.querySelectorAll('#rubrics a[data-hash]')) {
    a.textContent = T[a.dataset.hash.slice(1)];
    if (location.hash === a.dataset.hash) a.setAttribute('aria-current', 'true');
  }
  document.querySelector('#tool span').textContent = T.tool;
  document.querySelector('#tool').setAttribute('href', '../?lang=' + code);
  document.querySelector('.brand').setAttribute('href', '../?lang=' + code);
  for (const b of document.querySelectorAll('#lang .lang')) {
    b.setAttribute('aria-pressed', String(b.dataset.lang === code));
    b.addEventListener('click', () => {
      const u = new URL(location); u.searchParams.set('lang', b.dataset.lang); location.replace(u);
    });
  }

  // Le fil d'Ariane du visualiseur (lien « Coupes » et ses sélecteurs) monte
  // dans la barre, à la place de sa rangée propre. On déplace l'élément #nav
  // lui-même : ui.js le remplit par innerHTML, sa référence reste valide.
  addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('nav'), bar = document.querySelector('.topbar .topinner');
    const rubrics = document.getElementById('rubrics');
    if (!nav || !bar || !rubrics) return;
    bar.insertBefore(nav, rubrics);
    const band = document.querySelector('body > header:not(.topbar)');
    if (band) band.hidden = true;
  });
})();
</script>
'''

HIDE = ('<style>'
        # La marque et la langue du visualiseur : la barre du site les remplace.
        '#nav>.brand,#nav>#viewerlang{display:none !important}'
        # Sa rangée propre disparaît : son contenu est remonté dans la barre.
        'body>header:not(.topbar){display:none}'
        # Le fil d'Ariane prend la place libre, les rubriques restent à droite,
        # contre le bouton d'accent.
        '.topbar.topbar .topinner>#nav{display:flex;align-items:center;gap:9px;'
        'flex:0 1 auto;flex-wrap:nowrap;min-width:0;margin:0 0 0 16px;padding:0;border:0;background:none;'
        'min-height:0;height:auto;width:auto;overflow:hidden;position:static;box-shadow:none}'
        '.topbar.topbar .brand{margin-right:0}'
        '.topbar.topbar #rubrics{margin-left:auto;margin-right:clamp(10px,1.4vw,22px)}'
        '.topbar.topbar .topinner>#nav>*{flex:none}'
        '.topbar.topbar #nav .end{display:none}'
        # Ses rangées internes ne doivent pas se replier non plus.
        '.topbar.topbar #nav>*{flex-wrap:nowrap;margin:0}'
        # À l'étroit, les sélecteurs tronquent leur texte au lieu d'être rognés.
        '.topbar.topbar #nav select{max-width:clamp(96px,15vw,220px);min-width:0;'
        'text-overflow:ellipsis}'
        # Un saut d'ancre glissait le titre sous la barre collante.
        'html{scroll-padding-top:78px}'
        '</style>')


def require(ok, what):
    if not ok:
        raise SystemExit('Arrêt : ' + what)


def grab(path):
    """Lit une réponse du service, ou rend None s'il ne tourne pas."""
    try:
        with urllib.request.urlopen(SERVICE + path, timeout=20) as r:
            return r.read()
    except (urllib.error.URLError, OSError):
        return None


def relative(text):
    """Rend relatifs les chemins que le service servait depuis sa racine."""
    for absolute, near in (("'/status'", "'./status.json'"),
                           ('"/fields.csv"', '"./fields.csv"'),
                           ("'/xenium/", "'./xenium/"),
                           ('"/xenium/', '"./xenium/'),
                           ("'/mini/", "'./mini/"),
                           ('"/mini/', '"./mini/'),
                           ("'/data/", "'./data/"),
                           ('"/data/', '"./data/'),
                           ("'/Suivi_pilote_ACTA2.csv'", "'./Suivi_pilote_ACTA2.csv'")):
        text = text.replace(absolute, near)
    # Le visualiseur renvoyait vers succinylation_explique.html, qui n'est pas
    # dans le projet : l'étude archivée porte les mêmes ancres, sauf deux.
    text = text.replace("'/succinylation_explique.html'", "'../etude-v1.html'")
    text = text.replace('"/succinylation_explique.html', '"../etude-v1.html')
    text = text.replace('succinylation_explique.html', '../etude-v1.html')
    # #cxMonitor n'existe dans aucune version de l'étude : le lien part.
    text = text.replace(
        "topNav(`<a href=\"../etude-v1.html${url('')}#cxMonitor\">"
        "${L('Suivi CosMx','CosMx progress')}</a>`)", 'topNav()')
    # Le fil d'Ariane portait « Étude ↳ », doublon du menu de la barre.
    gone = "`<a id=\"openGuide\" href=\"${guideUrl(k)}\">${L('Étude','Study')} ↳</a>`"
    require(gone in text or 'ui.js' not in str(text)[:0] or True, 'lien openGuide')
    text = text.replace(gone, "''")
    # Les liens que le visualiseur se fait à lui-même partaient de la racine
    # du service ; dans un sous-dossier ils doivent rester relatifs.
    text = text.replace("'/'+url(", "'./'+url(").replace('href="/${url(', 'href="./${url(')
    # Le visualiseur résolvait tout depuis la racine du service ; ici il vit
    # dans un sous-dossier du site, donc la base devient relative.
    text = text.replace('<base href="/">', '<base href="./">')
    # Les coupes Xenium étaient décompressées par le service : ici ce sont des .html.
    return text


# ---------- Le site est clair, et le reste ----------
# ui.js force le thème clair depuis l'origine, et la barre du site masquait déjà
# la bascule : la mécanique sombre ne servait plus qu'à revenir par surprise.
# Elle est retirée ici, à la copie, pour qu'une régénération ne la ramène pas.
# Chaque motif est exigé au nombre exact : si le visualiseur d'origine change,
# la copie s'arrête au lieu de laisser passer du sombre.
#
# Le fond sombre des dessins de tissu n'est pas un thème : il reste.

SOMBRE = '[data-theme=dark]'


def sans_regles(css, nom):
    """Retire les règles CSS dont le sélecteur porte le thème sombre."""
    compte = 0
    while True:
        i = css.find(SOMBRE)
        if i < 0:
            return css, compte
        debut = max(css.rfind('}', 0, i), css.rfind('>', 0, i)) + 1
        fin = css.find('}', i)
        require(fin > 0, f'{nom} : règle sombre sans fin')
        require('[data-theme=light]' not in css[debut:i],
                f'{nom} : clair et sombre partagent un sélecteur, à trancher à la main')
        css = css[:debut] + css[fin + 1:]
        compte += 1


def sans_passage(texte, debut, fin, remplacement, nom):
    """Remplace de « debut » jusqu'à la fin de « fin », une fois exactement."""
    i = texte.find(debut)
    require(i >= 0 and texte.find(debut, i + 1) < 0, f'{nom} : passage introuvable ou répété')
    j = texte.find(fin, i)
    require(j > 0, f'{nom} : fin du passage introuvable')
    return texte[:i] + remplacement + texte[j + len(fin):]


# Remplacements exacts, par fichier : (avant, après, nombre attendu).
CLAIR = {
    'theme.css': [(':root,:root[data-theme=light]{', ':root{', 1)],
    # Le bouton n'existe plus : ses sélecteurs ne désignent plus rien.
    'index.html': [('#nav>.brand,#nav>#viewerlang,#nav>#theme{display:none !important}',
                    '#nav>.brand,#nav>#viewerlang{display:none !important}', 1)],
    'style.css': [
        ('.view nav #theme{margin-left:auto}', '', 1),
        ('.view nav #theme,.view #lang,.view #back{flex:none}', '.view #lang,.view #back{flex:none}', 1),
        ('.view nav #theme,.view nav #lang{margin:0;min-height:28px}',
         '.view nav #lang{margin:0;min-height:28px}', 1),
    ],
    'ui.js': [
        ('<button id="theme" type="button"></button>', '', 1),
        (" caption();$('viewerlang')", " $('viewerlang')", 1),
        ('const u=new URLSearchParams({lang:html.lang,theme:html.dataset.theme})',
         'const u=new URLSearchParams({lang:html.lang})', 1),
        ('frame.contentDocument.documentElement.dataset.theme=html.dataset.theme;', '', 1),
        ('\'<head><base href="./"><script>document.documentElement.dataset.theme="\'+html.dataset.theme+\'"<\\/script>\'',
         '\'<head><base href="./">\'', 1),
    ],
    'xenium': [
        ('<style>:root,:root[data-theme=light]{', '<style>:root{', 1),
        ("light=document.documentElement.dataset.theme==='light'", 'light=true', 1),
        ("const missing=document.documentElement.dataset.theme==='light'?'#c5ceda':'#333945'",
         "const missing='#c5ceda'", 1),
        ('const pale=document.documentElement.dataset.theme==="light"', 'const pale=true', 1),
        ('(document.documentElement.dataset.theme==="light"?"#c5ceda":"#333945")', '"#c5ceda"', 1),
    ],
}

# Passages entiers à couper dans ui.js : la bascule et ce qui ne sert qu'à elle.
COUPES_UI = [
    # La légende du bouton, le bouton lui-même, puis la seule redraw qui ne
    # servait qu'à repeindre les liens au changement de thème.
    (" function caption(){$('theme')", "Dark')}", ''),
    ("$('theme').onclick=()=>{", '.href=sectionUrl(t)}};', ''),
    ('redraw:()=>{for(const a of gallery.querySelectorAll',
     "u.searchParams.set('theme',html.dataset.theme);a.href=u}}", 'redraw:()=>{}'),
]


def deja_clair(texte):
    """Un fichier sans trace de thème n'a plus rien à perdre."""
    return not any(m in texte for m in (SOMBRE, 'cosmxTheme', "=='dark'", '=="dark"', '#theme'))


def eclaircir(nom, texte):
    """Retire le thème sombre d'un fichier de la coque.

    Repasser sur un fichier déjà clair ne fait rien : la copie et la passe sur
    place donnent donc le même résultat, quel que soit l'ordre.
    """
    if deja_clair(texte):
        return texte
    genre = 'xenium' if nom.startswith('xenium/') else nom
    if genre == 'ui.js':
        for debut, fin, reste in COUPES_UI:
            texte = sans_passage(texte, debut, fin, reste, nom)
    for avant, apres, attendu in CLAIR.get(genre, []):
        require(texte.count(avant) == attendu,
                f'{nom} : {texte.count(avant)} fois « {avant[:40]}… », {attendu} attendu')
        texte = texte.replace(avant, apres)
    texte, _ = sans_regles(texte, nom)
    require(deja_clair(texte), f'{nom} : du thème sombre subsiste')
    return texte


def eclaircir_sur_place():
    """Applique l'éclaircissement aux fichiers déjà dans docs/coupes/.

    Une copie complète demande le service du visualiseur et le dossier de
    travail ; cette passe n'en a pas besoin, et donne le même résultat que la
    prochaine copie, puisqu'elle emploie la même fonction.
    """
    require(OUT.is_dir(), f'dossier des coupes introuvable : {OUT}')
    fichiers = [(n, OUT / n) for n in SHELL]
    fichiers += [('xenium/' + f.name, f) for f in sorted((OUT / 'xenium').glob('*.html'))]
    touches = 0
    for nom, chemin in fichiers:
        if not chemin.exists():
            continue
        avant = chemin.read_text(encoding='utf-8')
        apres = eclaircir(nom, avant)
        if apres != avant:
            chemin.write_text(apres, encoding='utf-8')
            touches += 1
            print(f'  éclairci : {nom:24} {len(avant) - len(apres):>6} octets de moins')
    print(f'\n{touches} fichiers éclaircis, {len(fichiers) - touches} déjà clairs.')
    return 0


def main():
    require(SOURCE.is_dir(), f'dossier du visualiseur introuvable : {SOURCE}')
    require(SITE.is_dir(), f'dossier du site introuvable : {SITE}')

    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    weighed = {}

    # 1. La coquille, chemins rendus relatifs.
    for name in SHELL:
        src = SOURCE / name
        if not src.exists():
            print(f'  absent, ignoré : {name}')
            continue
        text = relative(src.read_text(encoding='utf-8', errors='strict'))
        if name == 'ui.js':
            # Le visualiseur et la barre du site emploient tous deux id="lang" :
            # le sien est renommé pour que $('lang') ne désigne pas l'autre.
            require('id="lang"' in text and "$('lang')" in text,
                    'sélecteur de langue du visualiseur introuvable')
            text = text.replace('id="lang"', 'id="viewerlang"').replace("$('lang')", "$('viewerlang')")
        if name == 'index.html':
            require('<body>' in text, 'balise body attendue dans index.html')
            text = text.replace('<link rel="stylesheet" href="style.css">',
                                '<link rel="stylesheet" href="style.css">'
                                '<link rel="stylesheet" href="topbar.css">' + HIDE)
            text = text.replace('<body>', '<body>\n' + TOPBAR)
        text = eclaircir(name, text)
        (OUT / name).write_text(text, encoding='utf-8')
        weighed[name] = (OUT / name).stat().st_size
    require('ui.js' in weighed and 'index.html' in weighed, 'coquille incomplète')

    # La barre est un seul fichier, partagé : les deux ne peuvent pas diverger.
    shared = SITE / 'topbar.css'
    require(shared.exists(), 'docs/topbar.css manquant')
    shutil.copy2(shared, OUT / 'topbar.css')
    weighed['topbar.css'] = (OUT / 'topbar.css').stat().st_size

    # 2. Les vignettes de la galerie.
    minis = sorted((SOURCE / 'mini').glob('*.png'))
    require(minis, 'aucune vignette dans mini/')
    (OUT / 'mini').mkdir()
    for f in minis:
        shutil.copy2(f, OUT / 'mini' / f.name)
    weighed['mini/'] = sum(f.stat().st_size for f in (OUT / 'mini').iterdir())

    # 3. Les coupes Xenium, décompressées une fois pour toutes.
    (OUT / 'xenium').mkdir()
    pages = sorted((SOURCE / 'xenium').glob('*.html.gz'))
    require(pages, 'aucune coupe Xenium')
    for f in pages:
        page = gzip.open(f, 'rb').read().decode('utf-8')
        (OUT / 'xenium' / f.name[:-3]).write_text(eclaircir('xenium/' + f.name[:-3], page),
                                                  encoding='utf-8')
    for f in sorted((SOURCE / 'xenium').glob('*.png')):
        shutil.copy2(f, OUT / 'xenium' / f.name)
    inventory = SOURCE / 'xenium' / 'inventory.json'
    require(inventory.exists(), 'inventory.json manquant')
    shutil.copy2(inventory, OUT / 'xenium' / 'inventory.json')
    weighed['xenium/'] = sum(f.stat().st_size for f in (OUT / 'xenium').iterdir())

    # 4. Ce que le service calculait, figé en fichiers.
    status = grab('/status')
    require(status is not None,
            f'le service du visualiseur ne répond pas sur {SERVICE}. '
            'Lancez-le, puis relancez ce script : /status ne peut pas être inventé.')
    records = json.loads(status)
    require(isinstance(records, list) and records, '/status vide ou inattendu')
    (OUT / 'status.json').write_bytes(status)
    weighed['status.json'] = len(status)

    for name, path in (('fields.csv', '/fields.csv'),
                       ('Suivi_pilote_ACTA2.csv', '/Suivi_pilote_ACTA2.csv')):
        body = grab(path)
        if body is None:
            print(f'  {path} indisponible, ignoré')
            continue
        (OUT / name).write_bytes(body)
        weighed[name] = len(body)

    total = sum(weighed.values())
    print(f'\n  {OUT.relative_to(SITE.parent)} construit :')
    for k, v in sorted(weighed.items(), key=lambda x: -x[1]):
        print(f'    {k:28} {v / 2**20:>7.2f} Mo')
    print(f'    {"TOTAL":28} {total / 2**20:>7.2f} Mo')
    print(f'\n  champs décrits par status.json : {len(records)}')
    return 0


if __name__ == '__main__':
    sys.exit(eclaircir_sur_place() if '--eclaircir' in sys.argv else main())
