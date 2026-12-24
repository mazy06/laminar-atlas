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
onmessage=async({data:{key,encoded}})=>{
 try{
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
 const msg={key,nuclearN,keptN,nuclei,dens,c,off,xy,ids,rgb,m,n,x,y,id,gene,code,genes,counts,comp,zcounts,types,tiles,order};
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
