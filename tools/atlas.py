"""Mutualise l'interface des coupes Xenium.

Les pages de docs/coupes/xenium/ portent chacune la même interface — mêmes
panneaux, mêmes commandes, même dessin — avec, en dur, les données de leur
coupe. Ce script en sort une coque unique (docs/atlas/vue-<langue>.html) et,
à côté, les données de chaque coupe (docs/atlas/<coupe>.json). La coque ne
change pas : seuls les littéraux de données y sont remplacés par des renvois
à window.ATLAS. Les pages d'origine ne sont pas touchées.

Les champs CosMx se serviront de la même coque, avec des données de même forme.
"""
import json
import re
import sys
from pathlib import Path

RACINE = Path(__file__).resolve().parent.parent
PAGES = RACINE / 'docs' / 'coupes' / 'xenium'
SORTIE = RACINE / 'docs' / 'atlas'
COUPES = ['10x', 'VR01', 'VR06', 'VR23', 'VR35']
LANGUES = ['fr', 'en']


def litteral(texte, marque):
    """Le littéral JSON qui suit « marque », et ses bornes dans le texte."""
    depart = texte.index(marque) + len(marque)
    ouvrant = texte[depart]
    ferme = {'{': '}', '[': ']'}[ouvrant]
    creux = 0
    i = depart
    while True:
        c = texte[i]
        if c == ouvrant:
            creux += 1
        elif c == ferme:
            creux -= 1
            if creux == 0:
                return json.loads(texte[depart:i + 1]), depart, i + 1
        i += 1


# Ce qui varie d'une coupe à l'autre, et devient donc une donnée.
MORCEAUX = [
    ('centre', 'const initialCenter='),
    ('atlas', 'const atlasMeta='),
    ('ici', 'const here=new Set('),
]
PHRASES = [
    ('tag', re.compile(r'<p class="tag">(.*?)</p>', re.S)),
    ('meta', re.compile(r'<p class="meta">(.*?)</p>', re.S)),
    ('titreRef', re.compile(r'data-m="ref"[^>]*>([^<]*)</button>')),
    ('labGauche', re.compile(r'lbl1\.textContent="([^"]*)"')),
    ('labDroite', re.compile(r'lbl2\.textContent="([^"]*)"')),
    ('nbTerritoires', re.compile(r'>(\d+) (?:territoires|regions)')),
    ('empreintes', re.compile(r'view\.s>POLY_S\? " · ([^"]*)"')),
]


def decoupe(page):
    texte = page.read_text(encoding='utf-8', errors='replace')
    donnees = {}
    coque = texte

    # Les gros littéraux, du dernier au premier pour garder les positions.
    bornes = []
    for nom, marque in MORCEAUX + [('DATA', 'const DATA = ')]:
        valeur, a, b = litteral(coque, marque)
        donnees[nom] = valeur
        bornes.append((a, b, nom))
    for a, b, nom in sorted(bornes, reverse=True):
        coque = coque[:a] + f'window.ATLAS.{nom}' + coque[b:]

    # L'option cochée du menu dépend de la coupe : elle est posée à l'exécution.
    coque = coque.replace(' selected=""', '').replace(' selected>', '>')
    # Les coupes de Vérone recalculent la courte liste mise en avant.
    vr = ('here.clear();["Fibroblasts","CFTR- Tumor Cells","Tumor Cells",...KS]'
          '.filter(x=>KS.includes(x)).forEach(x=>{if(here.size<5)here.add(x)}); ')
    donnees['refaitIci'] = vr in coque
    garde = 'if(window.ATLAS.refaitIci){' + vr.rstrip() + '} '
    ancre = 'labMap={}; KS.forEach('
    if donnees['refaitIci']:
        coque = coque.replace(vr + ancre, garde + ancre)
    else:
        # La coupe initiale ne porte pas cette ligne : on l'ajoute, inactive.
        coque = coque.replace(ancre, garde + ancre, 1)

    # Les tuiles d'ARN sont cherchées à côté de la page d'origine ; la coque
    # vivant ailleurs, le chemin devient une donnée comme les autres.
    avant = "new URL('rna-v1/'+atlasMeta.id+'/'+id+'.js',document.baseURI)"
    apres = "new URL(window.ATLAS.tuiles+atlasMeta.id+'/'+id+'.js',document.baseURI)"
    if avant not in coque:
        raise SystemExit('  chemin des tuiles introuvable')
    coque = coque.replace(avant, apres)

    # Le masque est lu par pas de 8 µm. Les champs CosMx sont plus larges que
    # les coupes Xenium, donc ce pas devient une donnée, à 8 pour le Xenium.
    avant = "const u=Math.floor((atlasMeta.base[0]+x*8)/d),v=Math.floor((atlasMeta.base[1]+y*8)/d);"
    apres = ("const PAS=window.ATLAS.pas||8;"
             "const u=Math.floor((atlasMeta.base[0]+x*PAS)/d),"
             "v=Math.floor((atlasMeta.base[1]+y*PAS)/d);")
    if avant not in coque:
        raise SystemExit('  pas du masque introuvable')
    coque = coque.replace(avant, apres)

    # Les deux mentions du pas sont écrites en dur à 8 µm ; elles suivent
    # maintenant la même donnée que le masque.
    for avant, apres in (
        ("localize(' µm · pas de 8 µm',' µm · 8 µm step')",
         "localize(' µm · pas de '+(window.ATLAS.pas||8)+' µm',"
         "' µm · '+(window.ATLAS.pas||8)+' µm step')"),
        ("localize('pas de 8 µm','8 µm step')",
         "localize('pas de '+(window.ATLAS.pas||8)+' µm',"
         "(window.ATLAS.pas||8)+' µm step')"),
    ):
        if avant not in coque:
            raise SystemExit('  mention du pas introuvable')
        coque = coque.replace(avant, apres)

    # Le contour des cellules reste sombre quel que soit le thème : en clair,
    # la coque le traçait en blanc, donc invisible sur le fond du site.
    for avant, apres in (
        ("ctx.strokeStyle=light?'#21334e':'#f2f5fc'", "ctx.strokeStyle='#21334e'"),
        ('ctx.strokeStyle=pale?"rgba(255,255,255,.82)":"rgba(0,0,0,.55)"',
         'ctx.strokeStyle="rgba(0,0,0,.55)"'),
    ):
        if avant not in coque:
            raise SystemExit('  contour introuvable : ' + avant[:40])
        coque = coque.replace(avant, apres)

    # La coque ajuste la vue sur l'emprise d'une fenêtre Xenium, 2048 × 2184
    # µm, écrite en dur dans overviewFit. Les coupes CosMx sont bien plus
    # petites et n'occupaient qu'une fraction de la vue aux échelles
    # d'ensemble : le cadre devient une donnée, à 2048 × 2184 pour le Xenium.
    debut = coque.find('function overviewFit(){')
    if debut < 0:
        raise SystemExit('  overviewFit introuvable')
    fin = coque.find('function minScale(', debut)
    if fin < 0:
        raise SystemExit('  fin de overviewFit introuvable')
    corps = coque[debut:fin]
    if '2048' not in corps or '2184' not in corps:
        raise SystemExit('  cadre introuvable dans overviewFit')
    nouveau = corps.replace(
        'const {width:w,height:h}=area;',
        'const {width:w,height:h}=area;'
        'const CADRE=window.ATLAS&&window.ATLAS.cadre||[2048,2184];', 1)
    tete, reste = nouveau.split('||[2048,2184];', 1)
    coque = (coque[:debut] + tete + '||[2048,2184];'
             + reste.replace('2048', 'CADRE[0]').replace('2184', 'CADRE[1]')
             + coque[fin:])

    # La grille de transcrits de la coque est figée sur une tuile de 128 µm,
    # soit seize seaux de 8 µm. Seize colonnes sur dix-huit rangées couvrent
    # donc 2048 × 2304 µm — l'emprise d'une fenêtre Xenium. Les lames CosMx
    # réunies vont jusqu'à 4048 µm : la tuile suit désormais le pas, si bien
    # qu'à 16 µm la même grille porte 4096 × 4608 µm. Le nombre de seaux et de
    # tuiles ne change pas, seule leur taille.
    for avant, apres in (
        ("const ax=Math.max(0,Math.floor((left-baseX)/128)),"
         "bx=Math.min(15,Math.floor((right-baseX)/128));",
         "const TUILE=(window.ATLAS.pas||8)*16;"
         "const ax=Math.max(0,Math.floor((left-baseX)/TUILE)),"
         "bx=Math.min(15,Math.floor((right-baseX)/TUILE));"),
        ("const ay=Math.max(0,Math.floor((top-baseY)/128)),"
         "by=Math.min(17,Math.floor((bottom-baseY)/128));",
         "const ay=Math.max(0,Math.floor((top-baseY)/TUILE)),"
         "by=Math.min(17,Math.floor((bottom-baseY)/TUILE));"),
        ("const cx=((left+right)*.5-baseX)/128-.5,"
         "cy=((top+bottom)*.5-baseY)/128-.5;",
         "const cx=((left+right)*.5-baseX)/TUILE-.5,"
         "cy=((top+bottom)*.5-baseY)/TUILE-.5;"),
        ("const x=baseX+(id%16)*128,y=baseY+Math.floor(id/16)*128;",
         "const T=(window.ATLAS.pas||8)*16;"
         "const x=baseX+(id%16)*T,y=baseY+Math.floor(id/16)*T;"),
        ("const x=(baseX+id%16*128)*s+ox,y=(baseY+Math.floor(id/16)*128)*s+oy;",
         "const T=(window.ATLAS.pas||8)*16;"
         "const x=(baseX+id%16*T)*s+ox,y=(baseY+Math.floor(id/16)*T)*s+oy;"),
        ("const a=Math.max(0,Math.floor((x0-tile.x)/8)),"
         "b=Math.min(15,Math.floor((x1-tile.x)/8));",
         "const P=window.ATLAS.pas||8;"
         "const a=Math.max(0,Math.floor((x0-tile.x)/P)),"
         "b=Math.min(15,Math.floor((x1-tile.x)/P));"),
        ("const c=Math.max(0,Math.floor((y0-tile.y)/8)),"
         "d=Math.min(15,Math.floor((y1-tile.y)/8));",
         "const c=Math.max(0,Math.floor((y0-tile.y)/P)),"
         "d=Math.min(15,Math.floor((y1-tile.y)/P));"),
        ("const x0=atlasMeta.base[0]+8*i,y0=atlasMeta.base[1]+8*j;",
         "const Q=window.ATLAS.pas||8;"
         "const x0=atlasMeta.base[0]+Q*i,y0=atlasMeta.base[1]+Q*j;"),
        # La position d'un ARN dans son seau tient sur douze bits : 4096 pas
        # pour la largeur du seau, soit 512 par µm quand il fait 8 µm.
        ("const px=l+((a[i]|(b[i]&15)<<8)+.5)/512,"
         "py=t+((c[i]<<4|b[i]>>4)+.5)/512",
         "const F=4096/(window.ATLAS.pas||8);"
         "const px=l+((a[i]|(b[i]&15)<<8)+.5)/F,"
         "py=t+((c[i]<<4|b[i]>>4)+.5)/F"),
        ("const startX=l*s+ox,startY=t*s+oy,step=s/512",
         "const startX=l*s+ox,startY=t*s+oy,"
         "step=s/(4096/(window.ATLAS.pas||8))"),
        # La couche dense est une image de 257 cases sur la hauteur du
        # masque : son emprise en µm suit donc le pas, 2048 à 8 µm.
        ("ctx.drawImage(cellTexture?texturedLayer(layer):layer.image,"
         "x,y,2048*s,atlasMeta.height*8*s)",
         "const D=window.ATLAS.pas||8;"
         "ctx.drawImage(cellTexture?texturedLayer(layer):layer.image,"
         "x,y,256*D*s,atlasMeta.height*D*s)"),
        ("ctx.drawImage(layer.image,x,y,2048*s,atlasMeta.height*8*s)",
         "ctx.drawImage(layer.image,x,y,256*D*s,atlasMeta.height*D*s)"),
        ("const u=((x-view.ox)/view.s-baseX)/8,"
         "v=((y-view.oy)/view.s-baseY)/8",
         "const E=window.ATLAS.pas||8;"
         "const u=((x-view.ox)/view.s-baseX)/E,"
         "v=((y-view.oy)/view.s-baseY)/E"),
    ):
        if avant not in coque:
            raise SystemExit('  grille des transcrits introuvable : ' + avant[:46])
        coque = coque.replace(avant, apres)

    # L'image hors écran des empreintes de cellules était taillée au cadre
    # du Xenium, 2048 × 2184 µm : tout ce qui dépassait ce rectangle n'était
    # jamais dessiné. Un amas plus grand y perdait des champs entiers. Elle
    # suit maintenant le cadre du groupe, comme le cadrage automatique.
    #
    # Le masque des empreintes la redessine à six pixels par maille : le
    # facteur n'est 0,75 que si la trame vaut 8 µm. À 16 il vaut 0,375, sans
    # quoi les empreintes sont percées au mauvais endroit et laissent un
    # voile pâle là où les cellules devraient être nettes.
    cadre = 'window.ATLAS&&window.ATLAS.cadre||[2048,2184]'
    for avant, apres in (
        ('image.width=2048;image.height=2184;',
         f'const CAD={cadre};'
         'image.width=Math.ceil(CAD[0]);image.height=Math.ceil(CAD[1]);'),
        ('ctx.drawImage(overviewImage,view.ox,view.oy,2048*view.s,2184*view.s);',
         f'{{const CAD={cadre};'
         'ctx.drawImage(overviewImage,view.ox,view.oy,'
         'CAD[0]*view.s,CAD[1]*view.s);}'),
        ('brush.drawImage(overviewImage,-baseX*.75,-baseY*.75,1536,1638);',
         f'{{const CAD={cadre},K=6/(window.ATLAS.pas||8);'
         'brush.drawImage(overviewImage,-baseX*K,-baseY*K,'
         'CAD[0]*K,CAD[1]*K);}'),
    ):
        if coque.count(avant) != 1:
            raise SystemExit(f'  image des empreintes : {coque.count(avant)} fois')
        coque = coque.replace(avant, apres)

    # Sur un groupe dont la trame vaut 16 µm, la bande la plus fine ne montre
    # pas un voisinage de 8 µm mais la trame elle-même : elle s'appelle alors
    # « maille », pour ne pas promettre une finesse qu'elle n'a pas. Les
    # seuils du mode Auto ne bougent pas, seul le mot change.
    anglais = page.name.endswith('-en.html')
    avant = '["niche","bins8"]'
    apres = ('[(window.ATLAS&&window.ATLAS.pas||8)>8?'
             + ('"lattice":"niche"' if anglais else '"maille":"niche"')
             + ',"bins8"]')
    if avant not in coque:
        raise SystemExit('  bande la plus fine introuvable')
    coque = coque.replace(avant, apres)

    # Le menu des résolutions ne propose que des échelles qui existent. Sur
    # un groupe dont la trame vaut 16 µm, la bande de 8 µm porte exactement
    # les mêmes mailles que celle de 16 : la proposer laisserait croire à une
    # mesure plus fine qu'elle n'est.
    avant = ("ls=['bins128','bins64','bins32','bins16','bins8','cells','tx']"
             ".filter(k=>S().layers[k]);")
    apres = ("ls=['bins128','bins64','bins32','bins16','bins8','cells','tx']"
             ".filter(k=>S().layers[k]"
             "&&!(k==='bins8'&&(window.ATLAS.pas||8)>8));")
    if avant not in coque:
        raise SystemExit('  menu des résolutions introuvable')
    coque = coque.replace(avant, apres)

    # Le script de la coque attend ses données : il est rendu inerte, et
    # l'amorçage le relance une fois window.ATLAS en place.
    coque = coque.replace('<script>',
                          '<script src="boot.js"></script>'
                          '<script type="text/x-atlas" id="coque">', 1)

    for nom, motif in PHRASES:
        m = motif.search(coque)
        if not m:
            continue
        donnees[nom] = m.group(1)
        coque = coque[:m.start(1)] + f'@@{nom}@@' + coque[m.end(1):]
    return coque, donnees


def main():
    SORTIE.mkdir(exist_ok=True)
    coques = {}
    total = 0
    for coupe in COUPES:
        paquet = {'genre': 'xenium', 'coupe': coupe, 'langues': {}}
        for langue in LANGUES:
            page = PAGES / f'{coupe}-{langue}.html'
            if not page.exists():
                print(f'  {coupe}-{langue} absent')
                return 1
            coque, donnees = decoupe(page)
            coques.setdefault(langue, []).append((coupe, coque))
            # Les données lourdes ne dépendent pas de la langue : une seule copie.
            for cle in ('DATA', 'atlas', 'centre'):
                paquet[cle] = donnees.pop(cle)
            paquet['langues'][langue] = donnees
        fichier = SORTIE / f'{coupe}.json'
        fichier.write_text(json.dumps(paquet, separators=(',', ':'),
                                      ensure_ascii=False), encoding='utf-8')
        total += fichier.stat().st_size
        print(f"  {coupe:5} {paquet['DATA']['sections']['pl']['layers']['cells']['n']:7} "
              f"cellules · {fichier.stat().st_size / 1e6:5.2f} Mo")

    # La coque doit être la même pour toutes les coupes d'une langue.
    for langue, liste in coques.items():
        formes = {c for _, c in liste}
        if len(formes) != 1:
            print(f'\n  coques différentes en {langue} :')
            base = liste[0][1]
            for coupe, c in liste[1:]:
                if c != base:
                    print(f'    {coupe} diffère de {liste[0][0]}')
            return 1
        (SORTIE / f'vue-{langue}.html').write_text(liste[0][1], encoding='utf-8')
        print(f'  coque {langue} : {len(liste[0][1]) / 1e3:.1f} Ko')
    print(f'\n  données : {total / 1e6:.1f} Mo')
    return 0


if __name__ == '__main__':
    sys.exit(main())
