'use strict';
// A packed point stream. Isolation uploads one snapshot on entry and changes uniforms only.
function spriteRenderer(canvas){
 const gl=canvas.getContext('webgl2',{alpha:true,preserveDrawingBuffer:true,premultipliedAlpha:true,antialias:false});
 if(!gl)return null;
 const program=gl.createProgram();
 function attach(kind,text){
  const shader=gl.createShader(kind);gl.shaderSource(shader,text);gl.compileShader(shader);
  if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader));
  gl.attachShader(program,shader);gl.deleteShader(shader)
 }
 attach(gl.VERTEX_SHADER,`#version 300 es
 precision highp float;
 layout(location=0) in vec4 pos;
 layout(location=1) in float cid;
 layout(location=2) in float gid;
 layout(location=3) in float shp;
 layout(location=4) in float family;
 layout(location=5) in vec4 rgb; layout(location=6) in float tint;
 uniform vec4 axes,screen,cam;
 uniform float focus,fade,fsz,psz,hl,distCam,drng,mid;
 uniform int hideMask,mode;
 out vec4 vc;out float vs;out float vd;
 vec3 unpackRGB(float c){int k=int(c);return vec3(k>>16,(k>>8)&255,k&255)/255.;}
 void main(){
  bool f=abs(cid-focus)<.5,lit=abs(gid-hl)<.5;
  float a=(f?1.:1.-fade)*(hl<0.||lit?1.:.1);
  if((hideMask & (1<<int(family)))!=0)a=0.;
  float z=pos.z*cam.z+pos.w*cam.w;
  vec2 r=pos.xy-cam.xy;
  float x=dot(r,vec2(axes.x,-axes.y)),y=dot(r,axes.yx);
  float w=distCam+y*axes.w-(z-mid)*axes.z;
  gl_Position=vec4(screen.x*x+screen.z,screen.y*(y*axes.z+z*axes.w)+screen.w,(w-distCam)/8000.,1.);
  vs=mode==0?shp:0.;
  gl_PointSize=(f?mix(psz,fsz,fade):psz)*(vs>6.5?.55:1.)*(hl>=0.?(lit?1.6:.45):1.);
  if(a<.01)gl_Position=vec4(3.,3.,3.,1.);
  vc=vec4(unpackRGB(mode==4?tint:rgb[min(mode,3)]),a);
  vd=clamp((w-distCam)/drng*.5+.5,0.,1.);
 }`);
 attach(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;in vec4 vc;in float vs;in float vd;out vec4 o;
 void main(){vec2 d=gl_PointCoord*2.-1.;d.y=-d.y;int k=int(vs+.5);float s;float r=length(d);
 if(k==1)s=abs(d.x)+abs(d.y);else if(k==2)s=max(abs(d.x),abs(d.y)*2.6);else if(k==3)s=min(max(abs(d.x)*3.,abs(d.y)),max(abs(d.x),abs(d.y)*3.));
 else if(k==4){float t=atan(d.y,d.x)+1.5708;s=r/(.5+.5*pow(abs(cos(2.5*t)),2.5));}else if(k==5)s=max(-d.y*2.,(.866*abs(d.x)+.5*d.y)*2.);else if(k==6)s=r<.5?1.5:r;else s=r;
 if(s>1.||vc.a<.02)discard;float rim=smoothstep(.74,.98,s);vec3 c=vc.rgb*mix(1.,.25,rim)*mix(1.,.6,vd);o=vec4(c,vc.a*mix(1.,.65,vd));}`);
 gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA);
 const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);
 let off=0;[4,1,1,1,1,4,1].forEach((size,i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,size,gl.FLOAT,false,52,off*4);off+=size});
 const u={};for(const k of 'axes screen cam focus fade fsz psz hl distCam drng mid hideMask mode'.split(' '))u[k]=gl.getUniformLocation(program,k);
 let arr=new Float32Array(0),count=0;
 const color=hex=>parseInt(hex.slice(1),16);
 return {
  destroy(){gl.deleteBuffer(b);gl.deleteProgram(program);gl.getExtension('WEBGL_lose_context')?.loseContext()},
  upload(d,ids,s,cols,fixed){
   count=ids.length;
   if(arr.length<count*13)arr=new Float32Array(count*13);
   let pos=0;
   for(const i of ids){
    const g=d.gene[i],f=d.fams[g],z=(d.code[i]&63)-32;
    arr[pos++]=d.x[i];arr[pos++]=d.y[i];arr[pos++]=z-4.5;arr[pos++]=fixed?0:s.shift(s.layer(i));
    arr[pos++]=d.id[i]||-5;arr[pos++]=f.index;arr[pos++]=f.sh;arr[pos++]=f.k;
    arr[pos++]=f.color;arr[pos++]=color(cols[g]);arr[pos++]=s.parts[d.id[i]?d.code[i]>>6:0];arr[pos++]=s.zcols[z+32];
    arr[pos++]=s.types[s.values[d.ids[d.id[i]]]??4]
   }
   if(count)gl.bufferData(gl.ARRAY_BUFFER,arr.subarray(0,count*13),fixed?gl.STATIC_DRAW:gl.DYNAMIC_DRAW);
   canvas.dataset.upload=String(1+(+canvas.dataset.upload||0))
  },
  draw(v,c,mode,f,highlight,mask,diameter){
   const ratio=canvas.width/v.w,dist=v.h/(2*v.sc*Math.tan(Math.PI*35/360));
   gl.viewport(0,0,canvas.width,canvas.height);gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform4f(u.axes,v.cs,v.sn,v.ct,v.st);gl.uniform4f(u.screen,2*v.sc/v.w,2*v.sc/v.h,2*v.ox/v.w,-2*v.oy/v.h);
   gl.uniform4f(u.cam,c.x,c.y,v.relief,v.ex);gl.uniform1i(u.mode,['fam','gene','comp','z','type'].indexOf(mode));gl.uniform1i(u.hideMask,mask);
   const fields={focus:f?.id??-1,fade:f?.fade||0,fsz:f?Math.min(30,Math.max(11,v.h/f.size/2.6))*ratio:1,psz:diameter*ratio,
    hl:highlight,distCam:dist,drng:f?Math.max(f.size*1.4,8):dist*.9,mid:v.oz};
   for(const k in fields)gl.uniform1f(u[k],fields[k]);
   if(count)gl.drawArrays(gl.POINTS,0,f?.fade===1?f.indexes.length:count)
  }
 }
}
