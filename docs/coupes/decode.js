'use strict';
async function unpack(key,ext,magic){
 const r=await fetch('data/'+key+'.'+ext+'.gz');
 if(!r.ok)throw Error(key+' '+r.status);
 const a=await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
 const n=new DataView(a).getUint32(4,true),text=new TextDecoder();
 const h=JSON.parse(text.decode(new Uint8Array(a,8,n)));
 if(text.decode(new Uint8Array(a,0,4))!==magic||h.key!==key)throw Error('Header');
 return [a,h,8+((n+3)&~3)];
}
// Un amas reunit les champs adjacents d'une lame. On en decode les contours
// et les couleurs Laminar, jamais les transcrits : seize millions de
// transcrits tiennent trois cent trente megaoctets en tableaux types, et
// l'onglet n'y survit pas. La couche des transcrits reste au champ seul.
async function decodeAmas(liste, encoded) {
 const parts = [];
 for (const f of liste.champs) {
  const [ad, dens, od] = await unpack(f.key, 'dens', 'DN01');
  dens.un = new Uint8Array(ad, od);
  if (dens.un.length !== dens.w * dens.h) throw Error('Density ' + f.key);
  const [ac, H, oc] = await unpack(f.key, 'cells', 'CL02'), c = H.columns, m = c.id.length;
  const off = new Uint32Array(ac, oc, m + 1), xy = new Float32Array(ac, oc + off.byteLength);
  if (xy.length !== 2 * H.points || off[m] !== H.points) throw Error('Geometry ' + f.key);
  let rgb = null;
  if (encoded) {
   const r = await fetch('data/' + f.key + '.rgb.json');
   if (r.ok) {
    const rang = new Int32Array(65536).fill(-1);
    c.id.forEach((v, i) => rang[v] = i);
    rgb = Array(m).fill(null);
    for (const [id, rr, gg, bb] of await r.json()) {
     const j = rang[id];
     if (j >= 0) rgb[j] = '#' + ((1 << 24) + (rr << 16) + (gg << 8) + bb).toString(16).slice(1)
    }
   }
  }
  parts.push({ f, dens, c, m, off, xy, rgb })
 }
 const m = parts.reduce((n, p) => n + p.m, 0);
 const points = parts.reduce((n, p) => n + p.off[p.m], 0);
 const cols = Object.keys(parts[0].c);
 const c = {};
 for (const k of cols) {
  const src = parts[0].c[k];
  // Les colonnes nominales restent des tableaux ordinaires ; les mesures
  // gardent le type que le champ leur donne.
  c[k] = Array.isArray(src) ? [] : new src.constructor(m);
 }
 const off = new Uint32Array(m + 1), xy = new Float32Array(2 * points);
 const ids = new Int32Array(65536).fill(-1);
 let jm = 0, jp = 0;
 for (const p of parts) {
  for (const k of cols) {
   const s = p.c[k];
   if (Array.isArray(c[k])) for (let i = 0; i < p.m; i++) c[k].push(s[i]);
   else c[k].set(s, jm)
  }
  // Le repere de l'amas : abscisse depuis son bord gauche, ordonnee depuis
  // son haut, comme le visualiseur place les champs.
  for (let i = 0; i < p.m; i++) {
   c.x[jm + i] = p.c.x[i] + p.f.ox;
   c.y[jm + i] = p.c.y[i] + p.f.oy;
   ids[p.c.id[i]] = jm + i;
   off[jm + i] = jp + p.off[i]
  }
  for (let k = 0; k < p.off[p.m]; k++) {
   xy[2 * (jp + k)] = p.xy[2 * k] + p.f.ox;
   xy[2 * (jp + k) + 1] = p.xy[2 * k + 1] + p.f.oy
  }
  jm += p.m; jp += p.off[p.m]
 }
 off[m] = points;
 const rgb = Array(m).fill(null);
 let j0 = 0;
 for (const p of parts) { if (p.rgb) for (let i = 0; i < p.m; i++) rgb[j0 + i] = p.rgb[i]; j0 += p.m }
 // Faute de transcrits, les effectifs par type comptent des cellules et non
 // des transcrits. C'est une autre mesure, pas la meme lue autrement.
 const types = { main: [0,0,0,0,0], strict: [0,0,0,0,0], rna: [0,0,0,0,0] };
 for (const k of ['main','strict','rna'])
  for (let i = 0; i < m; i++) types[k][c[k][i]]++;
 c.IGFBP7 = new Uint32Array(m); c.CALD1 = new Uint32Array(m);
 const b = parts[0].dens.b;
 const gw = Math.round(liste.largeur / b), gh = Math.round(liste.hauteur / b);
 const un = new Uint8Array(gw * gh);
 let dn = 0;
 for (const p of parts) {
  const cx = Math.round(p.f.ox / b), cy = Math.round(p.f.oy / b);
  for (let y = 0; y < p.dens.h; y++) {
   const dy = cy + y; if (dy < 0 || dy >= gh) continue;
   for (let x = 0; x < p.dens.w; x++) {
    const dx = cx + x; if (dx < 0 || dx >= gw) continue;
    un[dy * gw + dx] = p.dens.un[y * p.dens.w + x]
   }
  }
  dn += p.dens.n
 }
 const dens = { b, w: gw, h: gh, n: dn, p: 0, hi: Math.max(...parts.map(p => p.dens.hi)), un };
 const vide32 = new Uint32Array(0), videF = new Float32Array(0), vide16 = new Uint16Array(0);
 const tw = Math.max(1, Math.ceil(liste.largeur / 32)), th = Math.max(1, Math.ceil(liste.hauteur / 32));
 const bases = {};
 let rang = 0;
 for (const p of parts) { bases[p.f.key] = rang; rang += p.m }
 return {
  key: liste.nom, amas: true, m, n: 0, tw, th, bases,
  nuclearN: new Uint32Array(m), keptN: new Uint32Array(m), nuclei: Array(m).fill(null),
  dens, c, off, xy, ids, rgb,
  x: videF, y: videF, id: vide16, gene: vide16, code: new Uint8Array(0),
  genes: [], counts: vide32, comp: [0,0,0,0], zcounts: {}, types,
  tiles: new Uint32Array(tw * th + 1), order: vide32
 }
}

// Les transcrits d'un seul champ, places dans le repere de l'amas et indexes
// sur sa grille. Un champ pese une quarantaine de megaoctets en tableaux
// types ; l'amas entier en pesait plus de trois cents, d'ou ce chargement a
// la demande, champ par champ.
async function decodeTxChamp(f) {
 const [ac, H] = await unpack(f.key, 'cells', 'CL02');
 const ids = new Int32Array(65536).fill(-1);
 H.columns.id.forEach((v, i) => ids[v] = i + f.base);
 const [a, t, o] = await unpack(f.key, 'tx', 'TX02'), n = t.n;
 // dx et x partagent les memes octets : on lit l'entier avant d'y ecrire
 // le flottant, comme le fait le decodage d'un champ seul.
 const dx = new Int32Array(a, o, n), dy = new Int32Array(a, o + 4 * n, n),
       x = new Float32Array(a, o, n), y = new Float32Array(a, o + n * 4, n),
       id = new Uint16Array(a, o + 8 * n, n), gene = new Uint16Array(a, o + 10 * n, n),
       code = new Uint8Array(a, o + 12 * n, n);
 const counts = new Uint32Array(t.genes.length), comp = [0, 0, 0, 0], zcounts = {};
 const tile = new Uint32Array(n), tiles = new Uint32Array(f.tw * f.th + 1);
 let sx = 0, sy = 0;
 for (let i = 0; i < n; i++) {
  sx += dx[i]; sy += dy[i];
  x[i] = sx * .00018 + f.ox; y[i] = sy * .00018 + f.oy;
  counts[gene[i]]++; comp[id[i] ? code[i] >> 6 : 0]++;
  const z = (code[i] & 63) - 32; zcounts[z] = (zcounts[z] || 0) + 1;
  tile[i] = Math.max(0, Math.min(f.tw - 1, Math.floor(x[i] / 32)))
          + f.tw * Math.max(0, Math.min(f.th - 1, Math.floor(y[i] / 32)));
  tiles[tile[i] + 1]++
 }
 for (let i = 1; i < tiles.length; i++) tiles[i] += tiles[i - 1];
 const next = tiles.slice(), order = new Uint32Array(n);
 for (let i = 0; i < n; i++) order[next[tile[i]]++] = i;
 return { txChamp: f.key, n, x, y, id, gene, code, genes: t.genes,
          counts, comp, zcounts, tiles, order, ids }
}

onmessage=async({data})=>{
 const {key,encoded}=data;
 try{
 if(data.amas){postMessage(await decodeAmas(data.amas,encoded));return}
 if(data.txChamp){postMessage(await decodeTxChamp(data.txChamp));return}
 const [ad,dens,od]=await unpack(key,'dens','DN01');dens.un=new Uint8Array(ad,od);if(dens.un.length!==dens.w*dens.h)throw Error('Density');
 const [ac,H,oc]=await unpack(key,'cells','CL02'),c=H.columns,m=c.id.length;
 const off=new Uint32Array(ac,oc,m+1),xy=new Float32Array(ac,oc+off.byteLength);
 if(xy.length!==2*H.points||off[m]!==H.points)throw Error('Geometry');
 const ids=new Int32Array(65536).fill(-1);c.id.forEach((v,i)=>ids[v]=i);
 const rgb=Array(m).fill(null);
 if(encoded){
  const res=await fetch('data/'+key+'.rgb.json');if(!res.ok)throw Error('RGB');/* Les couleurs Laminar sont embarquées avec le site : plus de route servie par une machine. Même contenu que l'ancienne route. */
  for(const [id,r,g,b,n]of await res.json()){
   if(ids[id]<0||c.n[ids[id]]!==n)throw Error('RGB / n');
   rgb[ids[id]]='#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1)
  }
 }
 const [a,t,o]=await unpack(key,'tx','TX02'),n=t.n;
 const dx=new Int32Array(a,o,n),dy=new Int32Array(a,o+4*n,n),x=new Float32Array(a,o,n),y=new Float32Array(a,o+n*4,n),id=new Uint16Array(a,o+8*n,n),gene=new Uint16Array(a,o+10*n,n),code=new Uint8Array(a,o+12*n,n);
 const genes=t.genes,counts=new Uint32Array(genes.length),num=new Uint32Array(m),comp=[0,0,0,0],zcounts={},types={main:[0,0,0,0,0],strict:[0,0,0,0,0],rna:[0,0,0,0,0]};
 const ig=genes.indexOf('IGFBP7'),cal=genes.indexOf('CALD1');
 c.IGFBP7=new Uint32Array(m);c.CALD1=new Uint32Array(m);
 const tile=new Uint16Array(n),tiles=new Uint32Array(32*22+1);
 let sx=0,sy=0;
 for(let i=0;i<n;i++){
  sx+=dx[i];sy+=dy[i];x[i]=sx*.00018;y[i]=sy*.00018;
  const j=ids[id[i]],z=(code[i]&63)-32;
  if(id[i]&&j<0)throw Error('Cell ID');
  if(j>=0){
   num[j]++;
   if(gene[i]===ig)c.IGFBP7[j]++;
   if(gene[i]===cal)c.CALD1[j]++
  }
  counts[gene[i]]++;comp[id[i]?code[i]>>6:0]++;zcounts[z]=(zcounts[z]||0)+1;
  types.main[j<0?4:c.main[j]]++;types.strict[j<0?4:c.strict[j]]++;types.rna[j<0?4:c.rna[j]]++;
  tile[i]=Math.max(0,Math.min(31,Math.floor(x[i]/32)))+32*Math.max(0,Math.min(21,Math.floor(y[i]/32)));tiles[tile[i]+1]++;
 }
 if(!num.every((n,i)=>n===c.n[i]))throw Error('Cell counts');
 for(let i=1;i<tiles.length;i++)tiles[i]+=tiles[i-1];
 const next=tiles.slice(),order=new Uint32Array(n);
 for(let i=0;i<n;i++)order[next[tile[i]]++]=i;
 if(Math.abs(dens.n/n-dens.p)>1e-8)throw Error("Proportion");
 const nuclearN=new Uint32Array(m),keptN=new Uint32Array(m);
 const nuclei=nuclearEnvelopes(m,ids,x,y,id,code,nuclearN,keptN);
 const msg={key,nuclearN,keptN,nuclei,dens,c,off,xy,ids,rgb,m,n,x,y,id,gene,code,genes,counts,comp,zcounts,types,tiles,order,tw:32,th:22};
 postMessage(msg,[ad,a,ac,ids.buffer,counts.buffer,tiles.buffer,order.buffer]);
 }catch(e){postMessage({error:e.message})}
}

// Andrew's monotone chain on observed Nuclear RNA positions, in original field coordinates.
// The slice interval comes from those same transcripts, never from the cell centroid.
function nuclearEnvelopes(m,ids,x,y,id,code,nuclearN,keptN){
 const offset=new Uint32Array(m+1);
 for(let i=0;i<id.length;i++)if(id[i]&&(code[i]>>6)===1)offset[ids[id[i]]+1]++;
 for(let j=1;j<=m;j++)offset[j]+=offset[j-1];
 const ix=new Uint32Array(offset[m]),cursor=offset.slice();
 for(let i=0;i<id.length;i++)if(id[i]&&(code[i]>>6)===1)ix[cursor[ids[id[i]]]++]=i;
 const cross=(a,b,c)=>(x[b]-x[a])*(y[c]-y[a])-(y[b]-y[a])*(x[c]-x[a]);
 function chain(a){
  const out=[];for(const i of a){while(out.length>1&&cross(out.at(-2),out.at(-1),i)<=0)out.pop();out.push(i)}
  out.pop();return out
 }
 return Array.from({length:m},(_,j)=>{
  const raw=ix.subarray(offset[j],offset[j+1]);nuclearN[j]=raw.length;
  if(!raw.length)return null;
  const median=v=>{v.sort();const i=v.length>>1;return v.length%2?v[i]:(v[i-1]+v[i])/2};
  const u=median(Float64Array.from(raw,i=>x[i])),v=median(Float64Array.from(raw,i=>y[i]));
  const radius=i=>Math.hypot(x[i]-u,y[i]-v);
  const limit=2*median(Float64Array.from(raw,radius));
  // Discard only from the estimated envelope. The measured transcript arrays remain unchanged.
  const a=raw.filter(i=>radius(i)<=limit);keptN[j]=a.length;
  if(a.length<8)return null;
  a.sort((i,k)=>x[i]-x[k]||y[i]-y[k]);const hull=chain(a).concat(chain(a.reverse()));
  if(hull.length<3||hull.every(i=>cross(hull[0],hull[1],i)===0))return null;
  const z=Int8Array.from(a,i=>(code[i]&63)-32).sort();
  const percentile=p=>{const t=(a.length-1)*p,b=Math.floor(t);return z[b]+(z[Math.ceil(t)]-z[b])*(t-b)};
  const l=percentile(.1),h=percentile(.9),pad=Math.max(0,1-h+l)/2;
  return {xy:hull.map(i=>[x[i],y[i]]),z0:l-pad,z1:h+pad,n:a.length}
 })
}
