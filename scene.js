/* 3B sahne. Ölçüler gerçek (mm). Her makine bir parça listesidir.
   İki ana levha (gövde ve ekran) hiç kaybolmaz: kart telefonun gövdesine, çip ekranına, telefon robotun yüzüne, yüz monitöre dönüşür.
   Diğer bütün parçalar o levhanın yüzeyine eriyip karışır; yeni makinenin parçaları aynı yüzeyden büyüyerek çıkar. */
function scene3d(robot,speaker,yuz,faceCanvas,calm,onProject,phone,onFace,studio,skin,rooms,onPc,onAux,onBoard,onAsk){
const L10=q=>self.L?self.L(q):q;
const T=THREE,PI=Math.PI,H=PI/2,clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,ease=t=>t*t*t*(t*(6*t-15)+10),glide=t=>.5*(ease(t)+.5-.5*Math.cos(Math.PI*t));
/* Gölge: cisme yakınken keskin, uzaklaştıkça yumuşak (gerçek bir softbox gibi) */
{const C='shadowmap_pars_fragment',c=T.ShaderChunk[C],a=c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )'),b=c.indexOf('#elif defined( SHADOWMAP_TYPE_VSM )');
 if(a>0&&b>a)T.ShaderChunk[C]=c.slice(0,a)+`#elif defined( SHADOWMAP_TYPE_PCF_SOFT )
  vec2 texel=vec2(1.0)/shadowMapSize;float turn=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),near=0.0,cnt=0.0;turn+=6.2832*fract(shadowBias*6180339.887);
  if(shadowRadius<-6.0){vec2 uvp=shadowCoord.xy*shadowMapSize-.5,f0=fract(uvp),b0=(floor(uvp)+.5)*texel;shadow=mix(mix(texture2DCompare(shadowMap,b0,shadowCoord.z),texture2DCompare(shadowMap,b0+vec2(texel.x,0.0),shadowCoord.z),f0.x),mix(texture2DCompare(shadowMap,b0+vec2(0.0,texel.y),shadowCoord.z),texture2DCompare(shadowMap,b0+texel,shadowCoord.z),f0.x),f0.y);}else if(shadowRadius<0.0){vec2 uvp=shadowCoord.xy*shadowMapSize+.5,f0=fract(uvp),b0=(floor(uvp)-.5)*texel;vec3 wx=vec3(1.0-f0.x,1.0,f0.x),wy=vec3(1.0-f0.y,1.0,f0.y);shadow=0.0;for(int y=0;y<3;y++)for(int x=0;x<3;x++)shadow+=wx[x]*wy[y]*texture2DCompare(shadowMap,b0+vec2(float(x-1),float(y-1))*texel,shadowCoord.z);shadow*=.25;shadow=mix(.24,1.0,shadow);}else{
  for(int i=0;i<7;i++){float q=float(i),an=q*2.39996+turn;float dep=unpackRGBAToDepth(texture2D(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt((q+.5)/7.0)*shadowRadius*texel));if(dep<shadowCoord.z){near+=dep;cnt+=1.0;}}
  if(cnt>0.0){float wide=clamp((shadowCoord.z-near/cnt)*9.0,.07,1.0)*shadowRadius;shadow=0.0;for(int i=0;i<12;i++){float q=float(i),an=q*2.39996+turn;shadow+=texture2DCompare(shadowMap,shadowCoord.xy+vec2(cos(an),sin(an))*sqrt((q+.5)/12.0)*wide*texel,shadowCoord.z);}shadow/=12.0;}}
 `+c.slice(b)}
const cv=document.querySelector('#gl'),R=new T.WebGLRenderer({canvas:cv,alpha:true,antialias:true,powerPreference:'high-performance'});
R.outputEncoding=T.sRGBEncoding;R.toneMapping=T.ACESFilmicToneMapping;R.toneMappingExposure=.72;R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const S=new T.Scene(),W=new T.Group(),cam=new T.PerspectiveCamera(24,1,10,12000);

/* ---- Işık: gerçek bir fotoğraf stüdyosunun küresel ışık kaydı (Poly Haven, CC0) ---- */
{const w=studio.width,h=studio.height,c=document.createElement('canvas');c.width=w;c.height=h;const k=c.getContext('2d');k.drawImage(studio,0,0);const d=k.getImageData(0,0,w,h).data,o=new Uint8Array(w*h*4),q=Math.log1p(480);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=(y*w+x)*4,n=((h-1-y)*w+x)*4,v=[0,1,2].map(m=>Math.expm1(d[i+m]/255*q)/8),m=Math.max(...v,1e-6),e=Math.ceil(Math.log2(m)),f=255/Math.pow(2,e);for(let z=0;z<3;z++)o[n+z]=Math.min(255,v[z]*f);o[n+3]=e+128}
 const t=new T.DataTexture(o,w,h,T.RGBAFormat,T.UnsignedByteType);t.encoding=T.RGBEEncoding;t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.mapping=T.EquirectangularReflectionMapping;t.needsUpdate=true;
 const P=new T.PMREMGenerator(R);S.environment=P.fromEquirectangular(t).texture;P.dispose();t.dispose()}
const grainT=new T.Texture(skin);grainT.wrapS=grainT.wrapT=T.RepeatWrapping;grainT.anisotropy=4;grainT.needsUpdate=true;
S.add(W);
const bounce=new T.HemisphereLight(0xffffff,0x888888,.22);bounce.layers.enable(1);S.add(bounce);
/* ---- Arka plan: her makinenin kendi odası. Kareler, taranmış gerçek ahşap, taş ve mobilyalarla (Poly Haven, CC0) aynı kamera açısından ışın izlemeyle çekildi ---- */
const blank=new T.DataTexture(new Uint8Array([20,24,24,255]),1,1,T.RGBAFormat);blank.needsUpdate=true;let night=false;const plate0=[[28,34,28],[74,38,22],[70,58,48],[206,186,168]].map(c=>{const t=new T.DataTexture(new Uint8Array([...c,255]),1,1,T.RGBAFormat);t.needsUpdate=true;return t}),GROUND=[[13,28,25],[38,17,13],[17,28,46],[240,240,236]].map(c=>new T.Vector3(...c).divideScalar(255));
const roomU={tA:{value:blank},tB:{value:blank},mixv:{value:0},blur:{value:0},lens:{value:new T.Vector2(1,1)},off:{value:new T.Vector2()},sc:{value:new T.Vector2(1,1)},half0:{value:new T.Vector2(.19,.3)},bg:{value:new T.Vector3()},wideF:{value:0},open0:{value:0}};
const room=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:roomU,depthTest:false,depthWrite:false,vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,1.,1.);}',fragmentShader:`uniform sampler2D tA,tB;uniform float mixv,blur,wideF,open0;uniform vec2 lens,off,sc,half0;uniform vec3 bg;varying vec2 u;
 vec3 pic(sampler2D t,float s){vec2 q=((u*2.-1.)+off)*lens*s/half0*.5+.5;if(blur<.02)return texture2D(t,q).rgb;vec3 c=vec3(0.);for(int i=0;i<5;i++){float k=float(i),a=k*2.39996;c+=texture2D(t,q+vec2(cos(a),sin(a)*half0.x/half0.y)*sqrt((k+.5)/5.)*.05*blur,blur*4.6).rgb;}return c/5.;}
 void main(){vec3 c=mixv<=0.?pic(tA,sc.x):mixv>=1.?pic(tB,sc.y):mix(pic(tA,sc.x),pic(tB,sc.y),mixv);float g;
  if(wideF>.5)g=max(max(smoothstep(.66,.3,u.x)*.95,smoothstep(.13,.0,u.y)),smoothstep(.76,.92,u.y)*.78);else g=max(smoothstep(.47,.27,u.y)*mix(1.,.72,open0),smoothstep(.72,.9,u.y)*.74);
  gl_FragColor=vec4(mix(c,bg,g),1.);}`}));room.frustumCulled=false;room.renderOrder=-1000;S.add(room);
let form='';function loadRooms(){const f=wide?'d':'m';if(f===form)return;form=f;rooms(f,night).forEach((q,i)=>q.then(im=>{if(f!==form)return;const t=new T.Texture(im);t.minFilter=T.LinearMipmapLinearFilter;t.anisotropy=4;t.needsUpdate=true;R.initTexture(t);plate0[i].dispose();plate0[i]=t;last='';dirty=true}).catch(()=>{}))}
const sun=new T.DirectionalLight(0xfff1e0,1.55);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);sun.shadow.radius=23;sun.shadow.bias=-.0004;sun.layers.enable(1);sun.shadow.autoUpdate=false;S.add(sun,sun.target);
/* Gök ışığı: rengi yok, yalnızca çevre ışığının nerelere ulaşamadığını bulur (köşe ve temas gölgeleri) */
const dome=new T.DirectionalLight(0xffffff,0);dome.castShadow=true;dome.shadow.mapSize.set(512,512);dome.shadow.radius=13;dome.shadow.bias=-.0006;dome.shadow.autoUpdate=false;dome.layers.enable(1);S.add(dome,dome.target);
{const C='lights_fragment_begin';T.ShaderChunk[C]+=`
#if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 1
 float skyV=getShadow(directionalShadowMap[1],directionalLightShadows[1].shadowMapSize,directionalLightShadows[1].shadowBias,directionalLightShadows[1].shadowRadius,vDirectionalShadowCoord[1]);
 if(directionalLightShadows[1].shadowRadius<0.0)skyV=mix(.5,.72,skyV);
 float reach=mix(.62,skyV,smoothstep(-.12,.4,dot(geometry.normal,directionalLights[1].direction)));
 float ambient=mix(.16,1.0,reach);
#else
 float ambient=1.0;
#endif
`;T.ShaderChunk.lights_fragment_end=`
#if defined( RE_IndirectDiffuse )
 irradiance*=ambient;iblIrradiance*=ambient;
#endif
#if defined( RE_IndirectSpecular )
 radiance*=mix(ambient,1.0,.25);clearcoatRadiance*=mix(ambient,1.0,.25);
#endif
`+T.ShaderChunk.lights_fragment_end}
/* Zemin: saten stüdyo zemini. Gölgeyi tutar, üstündekini hafif bulanık yansıtır. */
const mirror=new T.WebGLRenderTarget(4,4,{encoding:T.sRGBEncoding}),camR=new T.PerspectiveCamera(24,1,10,12000),floorU={mir:{value:mirror.texture},res:{value:new T.Vector2(1,1)},gloss:{value:1},fade:{value:new T.Vector2(0,.01)},seed:{value:0}};
const floor=new T.Mesh(new T.PlaneGeometry(9000,9000),new T.ShadowMaterial({opacity:.5}));floor.rotation.x=-H;floor.receiveShadow=true;S.add(floor);
floor.material.onBeforeCompile=q=>{Object.assign(q.uniforms,floorU);q.vertexShader=q.vertexShader.replace('void main() {','varying vec3 vP;void main() {').replace('#include <fog_vertex>','#include <fog_vertex>\n vP=(viewMatrix*worldPosition).xyz;');
 q.fragmentShader=q.fragmentShader.replace('void main() {','uniform sampler2D mir;uniform vec2 res,fade;uniform float gloss,seed;varying vec3 vP;\nvoid main() {').replace('gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );',`
  float sh=opacity*(1.0-getShadowMask());vec2 u=gl_FragCoord.xy/res;u.y=1.0-u.y;float an=seed==0.0?0.0:6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))+seed);vec4 m=vec4(0.0);
  for(int i=0;i<9;i++){float q=float(i),t=q*2.39996+an;m+=texture2D(mir,u+vec2(cos(t),sin(t)*1.9)*sqrt((q+.5)/9.0)*.011);}m/=9.0;
  float cosT=clamp(normalize(-vP).y*0.0+dot(normalize(-vP),normalize((viewMatrix*vec4(0.0,1.0,0.0,0.0)).xyz)),0.0,1.0),f=gloss*smoothstep(fade.x,fade.y,1.0-u.y)*mix(.07,.5,pow(1.0-cosT,3.0));
  float a=m.a*f+sh*(1.0-m.a*f);gl_FragColor=vec4(m.rgb*f/max(a,.001),a);`)};
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const texOf=(c,srgb=true)=>{const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=Math.min(8,R.capabilities.getMaxAnisotropy());return t};
const blobC=canvas(256,256);{const c=blobC.getContext('2d'),g=c.createRadialGradient(128,128,10,128,128,127);g.addColorStop(0,'rgba(0,0,0,.75)');g.addColorStop(.45,'rgba(0,0,0,.4)');g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,256,256)}
const blob=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:new T.CanvasTexture(blobC),transparent:true,depthWrite:false,toneMapped:false}));blob.rotation.x=-H;blob.position.y=.4;W.add(blob);

/* ---- Geometri: köşesi ve kenarı yuvarlatılmış levha; kare de olur, silindir de ---- */
function slab(w,h,d,r,e,N=9,B=4,P,Nn){
 w/=2;h/=2;d/=2;r=Math.min(r,w,h);e=Math.min(e,d,w*.9,h*.9);const M=4*N,p=P||[],n=Nn||[],x=[],L=2*B+4;let o=0;
 for(let i=0;i<L;i++){const z=i<=B+1?-1:1,out=i===0||i===L-1?0:1,a=!out?0:i<=B+1?(i-1)/B:(L-2-i)/B,an=a*H,ins=e*(1-Math.sin(an)),f=out?Math.sin(an):0,Z=z*(d-e*(1-Math.cos(an)));
  for(let k=0;k<M;k++){const q=k/N|0,th=(q+(k%N)/(N-1))*H,cx=Math.cos(th),cy=Math.sin(th),sx=q===0||q===3?1:-1,sy=q<2?1:-1,rr=Math.max(r-ins,0),ex=r-ins<0?r-ins:0;
   p[o]=out*(sx*(w-r+ex)+cx*rr);n[o++]=cx*f;p[o]=out*(sy*(h-r+ex)+cy*rr);n[o++]=cy*f;p[o]=Z;n[o++]=z*Math.sqrt(1-f*f)}}
 if(P)return;
 for(let i=0;i<L-1;i++)for(let k=0;k<M;k++){const a=i*M+k,b=i*M+(k+1)%M;x.push(a,b,a+M,b,b+M,a+M)}
 return{p,n,x}}
const Q=(x=0,y=0,z=0)=>new T.Quaternion().setFromEuler(new T.Euler(x,y,z));
/* birçok küçük parçayı tek ağda toplar: [geometri, x,y,z, dönüş] */
function join(list){const p=[],n=[],x=[],v=new T.Vector3();for(const[g,a,b,c,q]of list){const o=p.length/3;for(let i=0;i<g.p.length;i+=3){v.set(g.p[i],g.p[i+1],g.p[i+2]);if(q)v.applyQuaternion(q);p.push(v.x+a,v.y+b,v.z+c);v.set(g.n[i],g.n[i+1],g.n[i+2]);if(q)v.applyQuaternion(q);n.push(v.x,v.y,v.z)}for(const i of g.x)x.push(i+o)}return{p,n,x}}
/* ağı birim kutuya sığdırır; her nokta için "erimiş" karşılığını da hesaplar */
function unit(g){
 const P=g.p,L=[1e9,1e9,1e9],U=[-1e9,-1e9,-1e9];for(let i=0;i<P.length;i++){L[i%3]=Math.min(L[i%3],P[i]);U[i%3]=Math.max(U[i%3],P[i])}
 const c=L.map((l,i)=>(l+U[i])/2),h=L.map((l,i)=>Math.max((U[i]-l)/2,.01)),p=new Float32Array(P.length),n=new Float32Array(P.length);
 for(let i=0;i<P.length;i+=3){let l=0;for(let k=0;k<3;k++){p[i+k]=(P[i+k]-c[k])/h[k];n[i+k]=g.n[i+k]*h[k];l+=n[i+k]**2}l=Math.sqrt(l)||1;for(let k=0;k<3;k++)n[i+k]/=l}
 return{geo:melt(p,n,g.x),h,c}}
function melt(p,n,x){const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(n,3));g.setIndex(x);return g}

/* ---- Malzeme: erime miktarı k ekran kartında uygulanır ---- */
function meltable(m,mm){m.vertexColors=true;m.onBeforeCompile=s=>{s.uniforms.mm={value:mm};s.uniforms.grainT={value:grainT};
 s.vertexShader='attribute vec3 mrv;varying vec3 vMrv;varying vec3 vMm;varying vec3 vNo;uniform vec3 mm;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vMm=position*mm;vNo=normal/mm;vMrv=mrv;');
 s.fragmentShader=s.fragmentShader.replace('void main() {',`varying vec3 vMrv;varying vec3 vMm;varying vec3 vNo;uniform vec3 mm;uniform mat3 normalMatrix;uniform sampler2D grainT;
 void main() {vec4 g1=vec4(.5),g2=vec4(.5);vec3 gn=vec3(0.0);bool still=true;
 #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
 still=directionalLightShadows[0].shadowRadius>=0.0;
 #endif
 if(still){vec3 no=abs(vNo);vec2 gq=no.z>no.x&&no.z>no.y?vMm.xy:no.x>no.y?vMm.yz:vMm.xz;g1=texture2D(grainT,gq/34.0);g2=texture2D(grainT,gq/210.0+.37);vec2 gs=(g1.xy-.5)+(g2.xy-.5)*.12;vec3 gv=no.z>no.x&&no.z>no.y?vec3(gs,0.0):no.x>no.y?vec3(0.0,gs):vec3(gs.x,0.0,gs.y);gn=normalMatrix*(gv*mm);gn*=length(gv)/max(length(gn),1e-6);}`)
  .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMrv.y*(.9+.2*g2.b)+.05*(g1.b-.5),.03,1.0);')
  .replace('#include <metalnessmap_fragment>','float metalnessFactor=vMrv.x;')
  .replace('#include <lights_physical_fragment>','#include <lights_physical_fragment>\n material.clearcoat=vMrv.z;')
  .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n if(still)normal=normalize(normal+gn*(.006+.075*vMrv.y*(1.0-vMrv.x*.55)));')};return m}
const MAT={ // [renk, metallik, pürüz, vernik]
 mask:['#071d38',0,.66,.05],black:['#121315',.02,.48,0],rubber:['#1b1c1d',0,.88,0],chip:['#17181b',.05,.55,0],steel:['#9da1a6',1,.3,0],alu:['#8b9097',1,.38,0],dark:['#25272b',.85,.36,0],petrol:['#1a5f66',.85,.33,0],gold:['#d9a648',1,.3,0],
 fr4:['#8d7b45',0,.7,0],lens:['#0b1020',.2,.04,1],coat:['#3a2d6b',.6,.08,1],pane:['#0a0d10',0,.05,1,.2],shell:['#474b52',.3,.42,.08],deck:['#35383e',.4,.45,.05],mobo:['#10231c',.1,.5,.2],copper:['#b4683a',1,.3,0],sky:['#2a6fd6',.1,.4,.2],green:['#4bb36a',0,.4,.2],pink:['#e27a9b',0,.4,.2],
 glass:['#050607',.1,.06,1],white:['#ecebe6',0,.42,.15],cream:['#dfd8c8',0,.5,.12],orange:['#dc5508',0,.45,.15],tan:['#b98f63',0,.6,0],red:['#c22a20',0,.3,.5],led:['#ffd9a0',0,.25,.6],blue:['#1f57a8',0,.42,.3],grey:['#54585e',.05,.55,0],strip:['#3a3350',0,.3,.3,0,'#8b6cff']};
const conv=c=>new T.Color(c).convertSRGBToLinear();
/* üç boyutlu bir eğri boyunca kablo */
const cable=(pts,rad)=>{const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p))),110,rad,9),n=[...g.index.array];return{p:[...g.attributes.position.array],n:[...g.attributes.normal.array],x:n}};
/* detay etiketleri: noktası, baktığı yön, adı, açıklaması */
const tags=[[],[],[],[]],tag=(l,p,n,t,d)=>tags[l].push({p:new T.Vector3(...(p.toArray?p.toArray():p)),n:new T.Vector3(...(n.toArray?n.toArray():n)).normalize(),t,d});
function part(g,mat,x,y,z,q,o={}){const u=g.geo?g:unit(g),v=new T.Vector3(...u.c).applyQuaternion(q||(q=new T.Quaternion())),m=typeof mat==='string'?MAT[mat]:mat;
 return Object.assign({geo:u.geo,h:new T.Vector3(...u.h),pos:new T.Vector3(x,y,z).add(v),q,mat:{c:conv(m[0]),m:m[1],r:m[2],v:m[3],o:m[4],e:m[5]}},o)}
/* ana levhalar: tek ağ, her karede ölçüsüyle yeniden kurulur; bu yüzden aralarında hiç kesinti yoktur */
const plate=(role,w,h,d,r,e,mat,x,y,z,q)=>({role,dim:[w,h,d,r,e],pos:new T.Vector3(x,y,z),q,h:new T.Vector3(w/2,h/2,d/2),mat:{c:conv(MAT[mat][0]),m:MAT[mat][1],r:MAT[mat][2],v:MAT[mat][3]}});

/* ================= 1. Geliştirme kartı (84 x 60 mm). Özgün yerleşim, var olan bir kartın kopyası değil ================= */
const flat=Q(-H),B=[],KX=[[-5,10,26.2],[22.6,8,26.2],[2,8,-26.2],[24.5,6,-26.2]]; // pin sıraları: orta x, adet, y
{const qb=Q(-.2),mid=new T.Vector3(0,38.5,0),loc=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(qb).add(mid),dir=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(qb),turnY=Q(0,PI),
 on=(g,m,x,y,lift=0)=>{const v=loc(x,y,.8+lift);B.push(part(g,m,v.x,v.y,v.z,qb))},under=(g,m,x,y,lift=0)=>{const v=loc(x,y,-.8-lift);B.push(part(g,m,v.x,v.y,v.z,qb.clone().multiply(turnY)))};
 const chip=loc(14,-11,6.1);B.push(plate('frame',84,60,1.6,3.4,.25,'mask',0,38.5,0,qb),plate('glass',35.6,7.4,3.4,.5,.45,'chip',chip.x,chip.y,chip.z,qb));
 on(slab(84.3,60.3,1,3.5,.05),'fr4',0,0,-.8);
 /* pin yuvaları */
 for(const[cx,n,y]of KX){const l=[];for(let i=0;i<n;i++){const x=(i-(n-1)/2)*2.54;for(const k of[-1,1])l.push([slab(2.54,.75,8.5,.05,.12,2,1),x,k*.88,4.25],[slab(.9,1.1,8.5,.05,.12,2,1),x+k*.82,0,4.25]);l.push([slab(1.2,1.2,2,.05,.05,2,1),x,0,1])}on(join(l),'black',cx,y)}
 /* soketli çip */
 on(slab(37,10.4,2.6,.5,.3),'black',14,-11,1.6);{const l=[];for(let i=0;i<14;i++)for(const k of[-1,1])l.push([slab(1.3,.5,3.2,.1,.1,2,1),(i-6.5)*2.54,k*4,4.1],[slab(1.3,1,.5,.1,.1,2,1),(i-6.5)*2.54,k*3.8,5.5]);on(join(l),'steel',14,-11)}
 /* USB: metal kasa, ağzı solda */
 on(slab(17,12.4,11,.6,.5),'steel',-38.5,12,5.7);const side=Q(0,-H);on(join([[slab(8.4,8.8,.5,1.2,.1,3,1),-47.1,12,5.7,side]]),'black',0,0);on(join([[slab(3.2,5.4,1,.4,.2,2,1),-47.2,12,5.9,side]]),'white',0,0);
 /* güç girişi */
 on(slab(13.6,9.2,11,1,.5),'black',-36.2,-15,5.7);on(join([[slab(9,9,2.4,4.4,.5,12),-43.6,-15,6.2,side]]),'black',0,0);on(join([[slab(6.4,6.4,.4,3.2,.1,12),-44.9,-15,6.2,side]]),['#050505',0,.9,0],0,0);on(join([[slab(2,2,1.2,1,.3,8),-45,-15,6.2,side]]),'steel',0,0);
 /* kondansatörler, kristal, regülatör, USB çipi */
 for(const y of[-19.5,-10.5]){on(join([[slab(6.8,6.8,7,3.4,.6,14,3),0,0,4.6],[slab(7.1,7.1,.9,1.1,.2,4,1),0,0,.45]]),['#1b1d24',.1,.35,.5],-22,y);on(slab(5.9,5.9,.2,2.95,.08,14,1),'alu',-22,y,8.15)}
 on(slab(11,4.4,3.4,2.2,.6),'steel',-10,-4.5,1.7);on(slab(6.6,3.6,1.7,.2,.15),'chip',-24,-.5,.95);on(join([[slab(3,1.8,.4,.1,.1,2,1),0,2.6,.3],...[-2.3,0,2.3].map(x=>[slab(.8,1.6,.4,.1,.1,2,1),x,-2.5,.3])]),'steel',-24,-.5);
 on(slab(7,7,1.1,.3,.2),'chip',-20,12.5,.6);{const l=[];for(let i=0;i<8;i++)for(const k of[-1,1])l.push([slab(1.2,.35,.2,.05,.05,2,1),k*4,(i-3.5)*.8,.2],[slab(.35,1.2,.2,.05,.05,2,1),(i-3.5)*.8,k*4,.2]);on(join(l),'steel',-20,12.5)}
 /* sıfırlama düğmesi */
 on(slab(6,6,3.5,.4,.25),'steel',-27,24,1.75);on(slab(3.4,3.4,1.6,1.7,.3,8,2),'orange',-27,24,4.2);B[B.length-1].btn=true;
 /* kablosuz modül */
 on(slab(19,14,1,.4,.15),['#14181d',.05,.5,.3],28,7.5,.5);on(slab(11.5,11.6,2.2,.6,.4),'steel',25.2,7.5,2);{const a=[];for(let i=0;i<5;i++)a.push([slab(.7,2.6,.12,.1,.03,2,1),32.4+i*1.1,7.5+(i%2?2.4:-2.4),0],[slab(1.1,.6,.12,.1,.03,2,1),32.9+i*1.1,7.5+(i%2?3.7:-3.7),0]);on(join(a.map((q,i)=>i%2?q:[slab(.6,7.8,.12,.1,.03,2,1),32.4+(i/2)*1.1,7.5,0])),'gold',0,0,1.05)}
 /* programlama pinleri */
 on(slab(5,7.6,2.4,.3,.2),'black',38,-10,1.2);{const l=[];for(const x of[-1.27,1.27])for(const y of[-2.54,0,2.54])l.push([slab(.7,.7,8.4,.1,.15,2,1),x,y,4.2]);on(join(l),'gold',38,-10)}
 /* ışıklar ve küçük parçalar */
 [['#7dff8a',15],['#ffd24a',12],['#ff5a3c',9]].forEach(([c,y],i)=>{on(slab(1.7,1,.9,.1,.15),[c,0,.25,.6],-10,y,.45);B[B.length-1].led=i});
 const res=[],end=[];for(const[x,y,v]of[[-6.4,15],[-6.4,12],[-6.4,9],[0,15,1],[3,15,1],[6,15,1],[9,15,1],[13,3],[8,3],[3,3],[-13.5,4,1],[-13.5,19,1],[-16.5,19,1],[-29,5,1],[-16,-20,1],[-13,-20,1],[-10,-16],[14,18],[38,-19],[38,16]]){const w=v?Q(0,0,H):Q(),o=v?[0,.95]:[.95,0];res.push([slab(1.3,1.1,.8,.08,.1,2,1),x,y,.45,w]);for(const k of[-1,1])end.push([slab(.5,1.15,.85,.08,.1,2,1),x+k*o[0],y+k*o[1],.45,w])}on(join(res),'tan',0,0);on(join(end),'steel',0,0);
 /* arka yüz: lehimler ve bellek */
 const sol=[],dot=(x,y,d=1.9)=>sol.push([slab(d,d,1.5,d/2,.7,5,3),-x,y,.6],[slab(.6,.6,2.4,.3,.1,3,1),-x,y,1.1]);for(const[cx,n,y]of KX)for(let i=0;i<n;i++)dot(cx+(i-(n-1)/2)*2.54,y);for(let i=0;i<14;i++)for(const k of[-1,1])dot(14+(i-6.5)*2.54,-11+k*3.8);for(const x of[-1.27,1.27])for(const y of[-2.54,0,2.54])dot(38+x,-10+y,1.7);for(const[x,y]of[[-30,17.6],[-30,6.4],[-27,10.5],[-27,13.5],[-31,-15],[-36,-15],[-34,-19.5],[-12.4,-4.5],[-7.6,-4.5],[-29.6,26],[-24.4,26],[-29.6,22],[-24.4,22]])dot(x,y,2.4);under(join(sol),'steel',0,0);
 under(slab(9,14,1.4,.4,.2),'chip',-14,6,.7);{const l=[];for(let i=0;i<8;i++)for(const k of[-1,1])l.push([slab(1.8,.7,.4,.1,.08,2,1),k*5.2,(i-3.5)*1.6,.2]);under(join(l),'steel',-14,6)}
 {const l=[],e=[];for(let i=0;i<8;i++){const x=(i-3.5)*4.4-20,y=14;l.push([slab(1.5,2,.9,.1,.12,2,1),x,y,.45]);for(const k of[-1,1])e.push([slab(1.6,.6,.95,.1,.12,2,1),x,y+k,.45])}under(join(l),'tan',0,0);under(join(e),'steel',0,0)}
 /* takılı USB kablosu ve jumper kablolar */
 {const plugs=n=>B.slice(-n),w=(p,c,rad=.75,pl=[])=>{const path=new T.CatmullRomCurve3(p.map(q=>q.clone()));for(const q of pl)Object.assign(q,{wv:'plug',path});B.push(part(cable(p.map(q=>[q.x,q.y,q.z]),rad),[c,0,.42,.25],0,0,0,undefined,{wv:'cable',path}))},V=(x,y,z)=>new T.Vector3(x,y,z);on(join([[slab(8,10,13,1.6,1,5,2),0,0,0,Q(0,H,0)]]),'black',-53.6,12,5.7);on(join([[slab(5,5,7,2.4,.8,8,2),0,0,0,Q(0,H,0)]]),'rubber',-63,12,5.7);
  w([loc(-66,12,6.5),loc(-76,10,6),V(-83,26,-12),V(-80,7,-38),V(-58,2.6,-66),V(-22,2.6,-92),V(6,2.6,-125),V(24,2.6,-175)],'#16181b',2.1,plugs(2));
  [['#c8261d',-3.7],['#e2a80f',-1.2],['#1c7a3e',1.3],['#1d56b8',3.9]].forEach(([c,x],i)=>{on(slab(2.3,2.3,9,.5,.3,3,1),'black',x,26.2,12);w([loc(x,26.2,16),loc(x+.5,29,22+i*.8),loc(x+2+i*1.2,37+i*1.2,16),loc(x+4+i*1.6,38+i*1.2,2),loc(x+5+i*1.8,29,-13),V(x+7+i*3,24,-36),V(x+13+i*4,4,-60),V(x+24+i*5,1.5,-92),V(x+46+i*6,1.4,-150)],c,.75,plugs(1))})}
 for(const x of[-34,37])B.push(part(slab(5,14,32,2.4,1.8),'black',x,7,0,undefined,{wv:'foot'}));
 B.push(part(slab(35.6,7.4,3.4,.5,.45),'chip',chip.x,chip.y,chip.z,qb,{clone:true,chip:true}),part(slab(84,60,1.6,3.4,.25,8,3),'mask',0,38.5,0,qb,{clone:true}));
 tag(0,loc(14,-11,8),dir(0,0,1),'Mikrodenetleyici','Dokun, yüklediğim program çalışsın');tag(0,loc(25,7.5,4),dir(0,0,1),'Bluetooth modülü','Dokun, kutunun kilidi açılsın');tag(0,loc(-5,26,9),dir(0,.5,1),'Dijital pinler','Kilit, LCD ekran ve sensörler');
 tag(0,loc(-47,12,6),dir(-1,0,.4),'USB girişi','Kod yükleme ve besleme');tag(0,loc(-45,-15,6),dir(-1,0,.4),'Güç girişi','Bilgisayardan ayrıyken buradan beslenir');tag(0,loc(38,-10,8),dir(1,0,.3),'Programlama pinleri','Çipe doğrudan erişim');tag(0,loc(37,7.5,2),dir(1,.1,.3),'Anten','Kablosuz bağlantı');
 tag(0,loc(2,-26,-3),dir(0,0,-1),'Lehim noktaları','Pinler karta burada bağlanır');tag(0,loc(-14,6,-2),dir(0,0,-1),'Bellek','Kapanınca da silinmeyen kayıtlar');
}
/* ================= 2. Telefon (165,8 x 76,7 x 8,8 mm) ================= */
const F=[];
{const up=Q(-.09,0,0).multiply(Q(0,0,H)),mid=new T.Vector3(0,89.4,0),at=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(up).add(mid),add=(g,m,x,y,z,o,q)=>{const v=at(x,y,z);F.push(part(g,m,v.x,v.y,v.z,q?up.clone().multiply(q):up,o))};
 const g=at(0,0,4.35);F.push(plate('frame',165.8,76.7,8.4,10.5,3.1,'petrol',mid.x,mid.y,mid.z,up),plate('glass',161.6,72.5,.9,8.6,.35,'glass',g.x,g.y,g.z,up));
 add(slab(25,1.6,2.6,.8,.7),'petrol',22,-38.7,0,{role:'b1'});add(slab(13,1.6,2.6,.8,.7),'petrol',46,-38.7,0,{role:'b2'});
 add(slab(27,27,2.2,7,.9,16),['#0b0d11',.15,.12,1],60,0,-5);add(slab(27.8,27.8,1,7.4,.4,16),'alu',60,0,-4.6);
 /* alüminyum telefon standı */
 F.push(Object.assign(part(slab(72,66,4,12,1.2,10,3),'alu',0,2,-11.5,Q(-H)),{wv:'std'}));
 /* dayanak, raf ve ön dudak telefonun kendi eğimiyle kurulur: arkası dayanağa, altı rafa, ön yüzü dudağa değer */
 add(slab(67,46,4,9,1.4,10,3),'alu',-53.5,0,-7.35,{wv:'std'});add(slab(60,40,.7,7,.3,8,2),'rubber',-51,0,-5.05,{wv:'std'});
 add(slab(4,46,19.4,1.2,.8,6,3),'alu',-85.4,0,.35,{wv:'std'});add(slab(8.6,46,3,1.6,1,6,3),'alu',-83.1,0,6.5,{wv:'std'});add(slab(.7,42,9,.3,.2,3,2),'rubber',-83.15,0,.1,{wv:'std'});
 add(slab(.7,9,2.9,1.4,.3),'black',-82.8,0,0,{role:'u'});
 const hole=[];for(let i=0;i<6;i++)hole.push([slab(.5,1.4,1.4,.7,.1,4,1),-82.9,14+i*2.7,0]);hole.push([slab(.5,1.1,1.1,.5,.1,4,1),-82.9,-13,0]);add(join(hole),'black',0,0,0);
 add(slab(.4,1.8,1.8,.9,.1,4,1),'black',83,14,0);add(slab(18,.3,2.6,1.2,.1),'alu',50,38.45,0);add(slab(1.1,1,1.1,.5,.1,4,1),'black',42.6,38.6,0);
 add(join([-71,71].map(x=>[slab(1.2,76.95,6.2,.4,.2,2,1),x,0,0])),'grey',0,0,0,{late:true});
 /* arka kapak ve kamera */
 add(slab(.7,13,.5,.3,.1,4,1),'black',81.3,0,4.55,{late:true});
 /* yalnızca kurulurken görünen iç parçalar: kasa çerçevesi ve pil */
 {const rr2=(c,a,b,q)=>{a/=2;b/=2;c.moveTo(-a+q,-b);c.lineTo(a-q,-b);c.absarc(a-q,-b+q,q,-H,0,false);c.lineTo(a,b-q);c.absarc(a-q,b-q,q,0,H,false);c.lineTo(-a+q,b);c.absarc(-a+q,b-q,q,H,PI,false);c.lineTo(-a,-b+q);c.absarc(-a+q,-b+q,q,PI,1.5*PI,false);return c},sh=rr2(new T.Shape(),163.4,74.3,9.3);sh.holes.push(rr2(new T.Path(),162.4,73.3,8.8));
  const g=new T.ExtrudeGeometry(sh,{depth:5.6,bevelEnabled:true,bevelThickness:1.4,bevelSize:1.2,bevelSegments:4,curveSegments:10}),n=g.attributes.position.count;add({p:[...g.attributes.position.array],n:[...g.attributes.normal.array],x:Array.from({length:n},(_,i)=>i)},'petrol',0,0,-2.8,{clone:true,ring:true});
  const bt=(g,m,x,y,z)=>add(g,m,x,y,z,{clone:true,bat:true});bt(slab(56,60,3.8,3,.9,10,4),['#26282d',.25,.42,.25],-49,0,.7);bt(slab(4,56,3,1,.4,4,2),['#15161a',0,.55,0],-19.6,0,.6);bt(slab(22,9,.5,1,.2,4,1),['#c9772c',.3,.4,.2],-9,-14,2.3);bt(slab(7,11,1.4,1,.4,4,2),'black',2,-14,2.6)}
 add(slab(163.4,74.3,1,9.4,.5,12),['#0f6f78',.5,.2,1],0,0,-3.95);
 const cams=[[65.6,5.6],[54.4,5.6],[65.6,-5.6],[54.4,-5.6]];add(join(cams.map(([x,y])=>[slab(9.8,9.8,1.1,4.9,.35,18),x,y,-6.5])),'alu',0,0,0);add(join(cams.map(([x,y])=>[slab(8.2,8.2,.5,4.1,.2,18),x,y,-7.12])),'black',0,0,0);
 add(join(cams.map(([x,y],i)=>[slab(i?4.6:5.8,i?4.6:5.8,.5,2.9,.25,16),x,y,-7.38])),'lens',0,0,0);add(join(cams.map(([x,y])=>[slab(2.2,2.2,.3,1.1,.12,12),x,y,-7.6])),'coat',0,0,0);add(slab(3,7,.5,1.5,.2,8),['#fff1c9',0,.3,.6],42.6,0,-4.7);
 const d=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(up);tag(1,at(-70,0,5),d(0,0,1),'Uygulamalarım','Tanıtımı için bir simgeye dokun');tag(1,at(78,0,5),d(0,0,1),'Ön kamera','Robotta yüzleri bununla izleyecek');tag(1,at(22,-39.5,0),d(0,-1,0),'Ses tuşları','');tag(1,at(46,-39.5,0),d(0,-1,0),'Güç tuşu','');tag(1,at(50,39,0),d(0,1,0),'SIM yuvası','');tag(1,at(-60,39,0),d(0,1,0),'Metal çerçeve','165,8 mm boy, 8,8 mm kalınlık');
 tag(1,at(60,0,-8),d(0,0,-1),'Dörtlü kamera','Ana, geniş açı, makro, derinlik');tag(1,at(12,-22,-5),d(0,0,-1),'Arka kapak','Robotun gövdesine bu yüz oturuyor');}
/* ================= 3. Kendi robotu: CAD dosyasındaki parçalar ================= */
const G=[];
const bin=(s,A)=>{const b=atob(s),u=new Uint8Array(b.length);for(let i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return new A(u.buffer)};
{const tilt=Q(.1745),paint={f1ece1:'cream',f28a2e:'orange','666b73':'grey','5a5b5e':'rubber',b9bdc2:'alu',c9ccd1:'alu','5c6067':'black','4a4f57':'black',d6372c:'red',f2c230:['#e8b41f',0,.4,.3],'6fb7d6':'glass'};
 G.push(plate('frame',165.8,76.7,8.8,9,1.5,'dark',0,95.18,189.26,tilt),plate('glass',161.6,72.6,.9,7.6,.3,'glass',0,94.44,193.44,tilt));
 G.push(part(slab(165.8,76.7,8.8,9,1.5,16,6),'dark',0,95.18,189.26,tilt,{ghost:true,clone:true}),part(slab(161.6,72.6,.9,7.6,.3,16,4),'glass',0,94.44,193.44,tilt,{ghost:true,clone:true}));
 /* yüz çerçevesinin sağ dudağı: telefonun kenarı açıkta kalmasın */
 {const lp=new T.Vector3(82.9,0,5.9).applyQuaternion(tilt).add(new T.Vector3(0,95.18,189.26));G.push(part(slab(5.6,54,2.4,1,.6,5,3),'orange',lp.x,lp.y,lp.z,tilt))}
 const roles={'1.0':'h1','9.0':'b1','9.1':'b2','16.0':'u','10.0':'w1','10.1':'w2','10.2':'w3','10.3':'w4'};
 for(const m of robot){const p=Float32Array.from(bin(m.p,Int16Array),v=>v/32767),n=Float32Array.from(bin(m.n,Int8Array),v=>v/127),geo=melt(p,n,[...bin(m.x,Uint16Array)]);
  m.c.forEach(([r,t,c],k)=>{const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,0,0,0,1));
   G.push(part({geo,h:m.h,c:[0,0,0]},paint[c]||'grey',t[0],t[1],t[2],q,{role:roles[m.i+'.'+k],g:m.j||(m.i===9?'21'[k]:m.i===10||m.i===22?'w'+k:m.i===51?'22331111'[k]:({18:'4',34:'4',19:'5',54:'5',21:'T',23:'T',26:'T',24:'3'})[m.i])}))})}}
/* getireceği şey: kola kutusu */
{const x=262,z=96,lt=T.LatheGeometry&&((p,seg=48)=>{const g=new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),seg);return{p:[...g.attributes.position.array],n:[...g.attributes.normal.array],x:[...g.index.array]}});
 G.push(part(lt([[0,60],[30,60]],24),'black',x,0,z),part(lt([[0,12],[30,12]],24),'black',x,0,z),part(lt([[26,1.5],[30,4],[33,10],[33,98],[31,105],[27,110]]),['#b5170f',.55,.26,.8],x,0,z),part(lt([[24,3],[26,.4],[27.5,.4],[27,2]]),'steel',x,0,z),part(lt([[27,110],[27.6,112.4],[26.6,113],[25.4,111],[24.6,109],[0,109]]),'steel',x,0,z),part(slab(15,22,.9,7,.3,8,2),'steel',x,109.8,z+4,Q(-H)),part(lt([[33.12,50],[33.12,66]]),['#ece7de',.4,.3,.8],x,0,z))}
for(const q of G.slice(-7))q.g='can';
/* öteki eşyalar: elma ve bardak */
{const lt=(p,seg=44)=>{const g=new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),seg);return{p:[...g.attributes.position.array],n:[...g.attributes.normal.array],x:[...g.index.array]}};
 const ap=[];for(let i=0;i<=22;i++){const a=-H+PI*i/22,c=Math.cos(a),y=Math.sin(a);ap.push([Math.max(0,31.5*Math.pow(Math.max(0,c),.72)*(1+.07*y)),30+28*y-9*Math.exp(-c*c*9)*(y>0?1:-.55)])}
 G.push(part(lt(ap),['#b3211c',.05,.3,.75],262,0,-24),part(cable([[0,46,0],[1,58,0],[5,68,2]],1.3),['#4a2f1a',0,.8,0],262,0,-24),part(slab(20,9,.8,4.4,.3,8,2),['#4f8a2c',0,.5,.2],273,65,-22,Q(-1.1,.3,.35)),part(lt([[0,14],[26,14]],20),'black',262,0,-24));for(const q of G.slice(-4))q.g='elma';
 G.push(part(lt([[0,1],[25,1],[27.5,3],[31.5,84],[32.4,87],[31.6,88.5],[29.8,87],[26,8],[0,6]],56),['#e9e4d8',0,.34,.55],262,0,236),part(lt([[29.7,38],[30.75,62]],56),['#2a6f8f',0,.36,.5],262,0,236),part(lt([[0,40],[27.5,40]],24),'black',262,0,236));for(const q of G.slice(-3))q.g='bardak'}
tag(2,[0,95,196],[0,-.17,1],'Yüzü bir telefon','Dokun, animasyonlarını göstersin');tag(2,[0,149,210],[0,.3,1],'Mesafe sensörü','Önündeki engeli ölçer');
tag(2,[100,216,98],[1,.2,0],'Robot kolu','Kola kutusunu kavrayacak');tag(2,[158,65,108],[1,0,0],'Motorlu teker','12 volt, dakikada 110 devir');tag(2,[106,230,-88],[1,.1,0],'Hazne tutamağı','Hazne elle kaldırılıp çıkar');
tag(2,[-158,65,108],[-1,0,0],'Motorlu teker','Dört tekerin dördü de çekiyor');tag(2,[-106,230,-88],[-1,.1,0],'Hazne','En az 2,5 litre eşya alır');tag(2,[-90,264,98],[-1,.3,0],'Katlanan kol','Yolda güvertenin üstüne yatar');
tag(2,[0,112,-204],[0,0,-1],'Acil durdurma','Basınca robotu durdurur');tag(2,[-36,112,-191],[-.1,0,-1],'Ana anahtar','Bütün robotu açıp kapatır');tag(2,[36,112,-189],[.1,0,-1],'Şarj girişi','İçeride 11,1 voltluk batarya var');
/* ================= 4. Oyun laptopu (354 x 262 mm, 16 inç). Özgün çizim ================= */
const legend=[],C=[],DECK=24.2,PAD=[0,79,136,78]; // güverte yüksekliği; dokunmatik alan: x, z, en, boy
{const add=(g,m,x,y,z,q)=>C.push(part(g,m,x,y,z,q)),lean=Q(-.3),hinge=new T.Vector3(0,23,-88),lid=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(lean).add(hinge),L=(g,m,x,y,z,q)=>{const v=lid(x,y,z);add(g,m,v.x,v.y,v.z,q?lean.clone().multiply(q):lean);C[C.length-1].lid=true},lv=lid(0,122,-3.5),gv=lid(0,124.5,.2),turn=Q(0,PI);
 C.push(plate('frame',352,238,7,11,2.4,'shell',lv.x,lv.y,lv.z,lean),plate('glass',344,219,.9,7,.3,'glass',gv.x,gv.y,gv.z,lean));
 /* gövde: güverte, alt kasa, arkadaki havalandırma çıkıntısı */
 add(slab(354,222,6,13,1.4,18,6),'deck',0,21.2,20,flat);add(slab(350,216,15,11,5,14,6),'black',0,11.5,20,flat);
 add(slab(312,44,17,12,3.5,12,5),'shell',0,13.5,-108,flat);add(slab(296,12,3,5,1,8,3),'black',0,22.2,-93,flat);
 {const l=[];for(const k of[-1,1])for(let i=0;i<22;i++)l.push([slab(3.2,11,3,1.2,.5,3,1),k*(34+i*5),0,0]);add(join(l),'black',0,13.5,-129.4,turn)}
 add(join([[slab(20,8,3,1.2,.5,3,1),-13,0,0],[slab(12,6,3,1.4,.5,3,1),13,0,0]]),'steel',0,13.5,-129.6,turn);
 for(const k of[-1,1])add(slab(15,15,64,7.5,1.5,12),'dark',k*112,22,-88,Q(0,H));
 /* klavye */
 add(slab(312,112,1.2,5,.4),['#0a0b0e',0,.6,0],0,DECK-.2,-17,flat);
 {const key=[],K=(x,z,w,h=16.2)=>{legend.push([x,z,w,h]);key.push([slab(w-1.9,h,2.6,2.2,.8,4,2),x,-z,0])};const rows=[[13,1,1,1,1,1,1,1,1,1,1,1,1,1.6],[1.5,1,1,1,1,1,1,1,1,1,1,1,1,1.1],[1.8,1,1,1,1,1,1,1,1,1,1,1,1.8],[2.3,1,1,1,1,1,1,1,1,1,1,2.3],[1.3,1,1.2,1.2,5.6,1.2,1,1.1]];
  for(let i=0;i<15;i++)K(-143+i*20.45,-66.5,19.6,9);rows[0][0]=1;rows.forEach((r,n)=>{const W0=304,sum=r.reduce((a,b)=>a+b,0),u=W0/(n===4?sum+3.1:sum);let x=-W0/2;for(const k of r){K(x+k*u/2,-51+n*18,k*u);x+=k*u}if(n===4)for(const[d,z]of[[0,25.4],[1,25.4],[2,25.4],[1,16.8]])K(W0/2-u*2.5+d*u,z,u,7.6)});
  {const l=[];for(let i=0;i<5;i++)l.push([slab(17.6,7,1.6,1.6,.5,4,2),-143+i*20.45,79.5,0]);l.push([slab(20,7.6,1.6,1.8,.5,4,2),142,79.5,0]);add(join(l),['#1a1c20',.2,.45,.1],0,DECK+.3,0,flat);add(slab(8,1,.4,.4,.1,4,1),['#dfe6ff',0,.3,0,0,'#cfd8ff'],142,DECK+1.2,-79.5,flat)}
  add(join(key),['#15171a',0,.55,.06],0,DECK+1.1,0,flat)}
 /* dokunmatik yüzey */
 add(slab(PAD[2]+1.6,PAD[3]+1.6,.6,6.6,.2),'alu',PAD[0],DECK,PAD[1],flat);add(slab(PAD[2],PAD[3],.8,6,.2),['#23262c',.1,.28,.4],PAD[0],DECK+.15,PAD[1],flat);
 /* ön ışık çizgisi, hoparlör ızgaraları, ayaklar */
 {const l=[];for(const k of[-1,1])for(let i=0;i<9;i++)l.push([slab(2.2,13,1,1,.3,4,1),k*(88+i*4.2),-116,0]);add(join(l),'black',0,DECK-.3,0,flat)}
 add(join([-140,140].flatMap(x=>[-60,105].map(z=>[slab(46,8,4.4,3.6,1,5,2),x,-z,0]))),'rubber',0,2.2,0,flat);
 /* yan portlar */
 const lf=Q(0,-H),rt=Q(0,H),sd=(k,w,h,z,m='black',y=13)=>add(slab(w,h,1.4,Math.min(1.6,h/2),.3,4,1),m,k*175.2,y,z,k<0?lf:rt);
 sd(-1,16,12.5,-62);sd(-1,12,3,-62,'steel',16);sd(-1,15.6,6,-36);sd(-1,13,3.4,-36,'steel');sd(-1,9.4,3.6,-14);sd(-1,9.4,3.6,4);sd(-1,5.6,5.6,24);sd(1,14.6,7,-6);sd(1,11.6,2.4,-6,'sky',14.2);sd(1,14.6,7,18);sd(1,11.6,2.4,18,'sky',14.2);
 {const l=[];for(let i=0;i<13;i++)l.push([slab(3,9,1.4,1.2,.4,3,1),i*4.6-27.6,0,0]);add(join(l),'black',175.2,13,-56,rt)}
 /* kapağın arkası: çapraz pah çizgisi ve ince kabartma; kamera */
 L(slab(1.2,250,.5,.5,.15,4,1),'black',38,122,-7.05,Q(0,0,-.32));L(slab(300,1.6,1,.8,.3,5,2),'strip',0,6,-7.3);
 {const l=[];for(let i=0;i<34;i++)l.push([slab(8.4,.5,.3,.2,.1,2,1),0,i*3.4-56,0,Q(0,0,.9)]);L(join(l),'black',128,150,-7.03)}
 L(join([-1,1].map(k=>[slab(20,5,.8,2,.3,4,1),k*120,0,0])),'rubber',0,3,.6);L(slab(26,2.4,.5,1,.15,5,1),['#0c0d0f',0,.5,.2],0,234.6,.25);L(slab(3,3,.4,1.5,.1,8),'lens',0,237-2.6+.2,.4);
 /* kendi hoparlörü: CAD dosyasındaki parçalar */
 {const at=new T.Vector3(309,0,-34),yq=Q(0,-.42),paint={f1f1ee:['#efefeb',0,.42,.15],e4e5e3:'white',b9bdc2:'alu',dfe1df:'white','14161a':'glass','34383d':['#2c3035',0,.75,0],'565c64':['#4c525a',.2,.4,.2],eef1f5:['#eef1f5',0,.5,0],e7a33c:['#e08a1c',0,.5,0],'23262b':'black',d9dce0:'steel','2a2d31':'black',a8adb3:'steel'};
  const c0=C.length;for(const m of speaker){const geo=melt(Float32Array.from(bin(m.p,Int16Array),v=>v/32767),Float32Array.from(bin(m.n,Int8Array),v=>v/127),[...bin(m.x,Uint16Array)]);for(const[r,t,c]of m.c){const q=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().set(r[0],r[3],r[6],0,r[1],r[4],r[7],0,r[2],r[5],r[8],0,0,0,0,1)),v=new T.Vector3(...t).applyQuaternion(yq).add(at);C.push(part({geo,h:m.h,c:[0,0,0]},paint[c]||'white',v.x,v.y,v.z,yq.clone().multiply(q)))}}
  for(const q of C.slice(c0))q.spk=true;const sp=(x,y,z)=>new T.Vector3(x,y,z).applyQuaternion(yq);tag(3,sp(0,50,46).add(at),sp(0,.2,1),'Ekranlı hoparlör','Kendi tasarımım. Dokun, çalsın');tag(3,sp(0,50,-46).add(at),sp(0,0,-1),'Hoparlörün arkası','Tip-C girişi ve güç anahtarı')}
 /* kahve kupası */
 {const x=246,z=204,lt=(p,seg=56)=>{const g=new T.LatheGeometry(p.map(q=>new T.Vector2(...q)),seg);return{p:[...g.attributes.position.array],n:[...g.attributes.normal.array],x:[...g.index.array]}},mug=['#23474a',0,.3,.55];
  C.push(part(lt([[0,50],[34,50]],24),mug,x,0,z),part(lt([[0,9],[31,9]],24),mug,x,0,z),part(lt([[0,1],[27,1],[31,3],[36,12],[39,34],[40,88],[39.3,90.6],[37.6,91],[36.4,89.6],[36,60]]),mug,x,0,z),part(lt([[36.3,74],[0,74]]),['#2a1408',0,.12,.7],x,0,z),part(cable([[37,72,0],[52,74,0],[63,62,0],[62,42,0],[50,30,0],[36,27,0]],4.6),mug,x,0,z,Q(0,.6)));for(const q of C.slice(-5))q.mug=true}
 tag(3,[0,DECK+1,PAD[1]],[0,1,.5],'Touchpad','Sağı sonraki, solu önceki proje');tag(3,lid(0,150,1),[0,.3,.95],'Ekran','Dokun, proje ayrıntıları büyüsün');tag(3,[-60,DECK+3,-20],[-.2,.8,.4],'Bilgisayarım','Core Ultra 7 255HX, 8 GB ekran kartı');
 tag(3,[-176,13,-36],[-1,0,.1],'Sol portlar','Ağ, HDMI, iki Tip-C ve kulaklık');tag(3,[176,13,6],[1,0,.1],'Sağ portlar','İki USB ve hava çıkışı');tag(3,[60,13.5,-131],[0,0,-1],'Hava çıkışları','Yerel yapay zekâ çalışınca ısınan yer');tag(3,lid(-60,130,-8),[0,-.2,-1],'Kapak','Kendi imzam');}
const models=[B,F,G,C];

/* ---- Nesneleri kur ---- */
/* Birlikte hareket eden parçalar tek ağda toplanır: renk ve malzeme köşelere yazılır, yüzlerce çizim birkaç taneye iner */
function joinRigid(list,li){const f=list.find(p=>p.role==='frame'&&p.dim),inv=new T.Matrix4().compose(f.pos,f.q,new T.Vector3(1,1,1)).invert(),out=[],by=new Map(),M=new T.Matrix4(),N=new T.Matrix3(),a=new T.Vector3();let base=null;
 for(const p of list){if(p.dim){out.push(p);continue}M.compose(p.pos,p.q,p.h).premultiply(inv);p.zr=M.elements[14];if(p.wv==='std'&&!base){base=p;out.push(p);continue}
  if(p.wv&&p.wv!=='std'||p.led!==undefined||p.mat.o||p.chip){out.push(p);continue}
  const under=li===0&&!p.clone&&p.zr<-1,rear=li===1&&!p.clone&&p.zr<-4.4,k=[p.wv,p.g,p.lid,p.spk,p.mug,p.clone,p.ring,p.bat,p.late,p.ghost,under,rear,p.mat.e?p.mat.e:0].join('|');if(!by.has(k))by.set(k,[]);by.get(k).push(p)}
 for(const ps of by.values()){let nv=0,ni=0;for(const p of ps){nv+=p.geo.attributes.position.count;ni+=p.geo.index.count}const P=new Float32Array(nv*3),Nn=new Float32Array(nv*3),C=new Float32Array(nv*3),D=new Float32Array(nv*3),I=nv>65535?new Uint32Array(ni):new Uint16Array(ni);let v0=0,i0=0;
  for(const p of ps){M.compose(p.pos,p.q,p.h);N.getNormalMatrix(M);const gp=p.geo.attributes.position.array,gn=p.geo.attributes.normal.array,gi=p.geo.index.array,n=gp.length/3;for(let i=0;i<n;i++){const o=(v0+i)*3;a.fromArray(gp,i*3).applyMatrix4(M).toArray(P,o);a.fromArray(gn,i*3).applyMatrix3(N).normalize().toArray(Nn,o);C[o]=p.mat.c.r;C[o+1]=p.mat.c.g;C[o+2]=p.mat.c.b;D[o]=p.mat.m;D[o+1]=p.mat.r;D[o+2]=p.mat.v}for(let i=0;i<gi.length;i++)I[i0+i]=gi[i]+v0;v0+=n;i0+=gi.length}
  const g=melt(P,Nn,new T.BufferAttribute(I,1));g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('mrv',new T.BufferAttribute(D,3));const p0=ps[0];out.push({...p0,role:undefined,geo:g,pos:new T.Vector3(),q:new T.Quaternion(),h:new T.Vector3(1,1,1),zr:p0.zr,joined:ps.length})}
 list.splice(0,list.length,...out)}
models.forEach(joinRigid);
const slots=models.map((list,li)=>list.map(p=>{if(p.dim)return p;if(!p.joined){const n=p.geo.attributes.position.count,C=new Float32Array(n*3),D=new Float32Array(n*3),g=new T.BufferGeometry();for(let i=0;i<n;i++){C.set([p.mat.c.r,p.mat.c.g,p.mat.c.b],i*3);D.set([p.mat.m,p.mat.r,p.mat.v],i*3)}g.setAttribute('position',p.geo.attributes.position);g.setAttribute('normal',p.geo.attributes.normal);g.setIndex(p.geo.index);g.setAttribute('color',new T.BufferAttribute(C,3));g.setAttribute('mrv',new T.BufferAttribute(D,3));p.geo=g}
 const m=meltable(new T.MeshPhysicalMaterial({emissive:p.mat.e?conv(p.mat.e):0,envMapIntensity:1,clearcoat:1,clearcoatRoughness:.12,transparent:!!p.mat.o,opacity:p.mat.o||1,depthWrite:!p.mat.o}),p.h);
 p.mesh=new T.Mesh(p.geo,m);p.mesh.castShadow=p.mesh.receiveShadow=!p.mat.o;p.mesh.frustumCulled=false;p.mesh.visible=false;p.mesh.matrixAutoUpdate=false;if(!p.joined&&p.h.length()<[4,3,24,14][li])p.mesh.layers.set(3);W.add(p.mesh);return p}));/* ufak parçalar yansımada çizilmez */
cam.layers.enable(3);S.traverse(o=>{if(o.isLight)o.layers.enable(3)});
const plates={};for(const r of['frame','glass']){const g=slab(1,1,1,.1,.1,20,8),b=new T.BufferGeometry();b.setAttribute('position',new T.BufferAttribute(new Float32Array(g.p),3));b.setAttribute('normal',new T.BufferAttribute(new Float32Array(g.n),3));b.setIndex(g.x);
 const m=new T.Mesh(b,new T.MeshPhysicalMaterial({clearcoatRoughness:.04,envMapIntensity:1}));m.castShadow=m.receiveShadow=true;m.frustumCulled=false;W.add(m);plates[r]={m,of:models.map(l=>l.find(p=>p.role===r&&p.dim))}}
/* her parçanın ana gövdeye göre yeri ve uzaklık sırası: yakın olan önce büyür */
models.forEach(l=>{const f=l.find(p=>p.role==='frame'),inv=new T.Matrix4().compose(f.pos,f.q,new T.Vector3(1,1,1)).invert();let far=0;
 for(const p of l)if(!p.dim){p.rel=new T.Matrix4().compose(p.pos,p.q,p.h).premultiply(inv);p.d=p.pos.distanceTo(f.pos);far=Math.max(far,p.d)}for(const p of l)p.d/=far});

/* ---- Ekran görüntüleri ve baskılar ---- */
const f7="700 ",sc=" 'Saira Condensed',sans-serif",sa=" Saira,sans-serif";
const rr=(c,x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()},tx=(c,s,x,y,f,col,al)=>{c.font=f;c.fillStyle=col;c.textAlign=al||'left';c.fillText(L10(s),x,y)};
const pcbC=canvas(2000,1428),pcbM=canvas(1000,714),uiC=phone.canvas,pcC=canvas(1440,900);
const PK=2000/84,pX=x=>1000+x*PK,pY=y=>714-y*PK;
function drawPcb(){
 const c=pcbC.getContext('2d'),m=pcbM.getContext('2d'),X=pX,Y=pY,w='#eef2f5',hh=pcbC.height;c.clearRect(0,0,2000,hh);m.fillStyle='rgb(0,160,8)';m.fillRect(0,0,1000,hh/2);c.lineJoin='round';c.lineCap='round';
 const line=(p,W=5)=>{c.strokeStyle='#2a63a0';c.lineWidth=W;c.beginPath();p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.stroke()};
 const pad=(x,y,R,h)=>{c.fillStyle='#d3a24a';c.beginPath();c.arc(X(x),Y(y),R*PK,0,7);c.fill();c.fillStyle='#050d18';c.beginPath();c.arc(X(x),Y(y),h*PK,0,7);c.fill();m.fillStyle='rgb(0,70,255)';m.beginPath();m.arc(X(x)/2,Y(y)/2,R*PK/2,0,7);m.fill()};
 c.fillStyle='rgba(42,99,160,.13)';for(const p of[[[-41,-7],[-27,-7],[-17,-24],[-17,-29],[-41,-29]],[[18,16],[40,16],[40,22],[12,22],[12,18]],[[-41,20],[-31,20],[-31,29],[-41,29]]]){c.beginPath();p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.fill()}
 for(let i=0;i<14;i++){const x=14+(i-6.5)*2.54;if(i<8){const h=2+(i-3.5)*2.54;line([[x,-15],[x,-17-(8-i)*.55],[h+(x-h)*.15,-20.5-(8-i)*.2],[h,-24]])}else{const h=24.5+(i-8-2.5)*2.54;line([[x,-15],[x,-18-(i-8)*.5],[h,-22],[h,-24]])}
  const t=i<7?-5+(i+1-4.5)*2.54:22.6+(i-7-3.5)*2.54;line([[x,-7],[x,-3-Math.abs(i-6.5)*.35],[x-(i<7?4:-1),1+i*.5],[t+(i<7?2.2:-1),17+i%4*.9],[t,22],[t,24]])}
 line([[-20,8],[-20,3],[-14,-2],[-4,-6],[-4,-8.6]],6);for(let i=0;i<4;i++)line([[-24,11+i],[-30,11+i]],6);line([[-29,-15],[-26,-15],[-22,-13]],16);line([[-22,-7],[-24,-4]],16);line([[-24,3],[-24,6],[-12,6],[-12,21]],9);
 let s=11;const rnd=()=>(s=s*16807%2147483647)/2147483647;for(let i=0;i<90;i++)pad(rnd()*78-39,rnd()*42-21,.38,.17);for(const x of[-38.4,38.4])for(const y of[-26.4,26.4])pad(x,y,2.7,1.6);for(const[cx,n,y]of KX)for(let i=0;i<n;i++)pad(cx+(i-(n-1)/2)*2.54,y,.95,.45);
 c.strokeStyle=w;c.lineWidth=4;for(const[cx,n,y]of KX)c.strokeRect(X(cx-n*1.27-.4),Y(y+1.8),(n*2.54+.8)*PK,3.6*PK);for(const y of[-19.5,-10.5]){c.beginPath();c.arc(X(-22),Y(y),4.1*PK,0,7);c.stroke()}c.strokeRect(X(18),Y(15),20*PK,15*PK);c.strokeRect(X(-24.8),Y(17.3),9.6*PK,9.6*PK);
 const F=(z,b=600)=>b+' '+z+'px'+sc,num=(cx,n,y,l)=>l.forEach((q,i)=>tx(c,q,X(cx+(i-(n-1)/2)*2.54),Y(y),F(32),w,'center'));
 num(-5,10,22.2,['SDA','SCL','REF','G','13','12','11','10','9','8']);num(22.6,8,22.2,['7','6','5','4','3','2','1','0']);num(2,8,-23.4,['','REF','RST','3V','5V','G','G','VIN']);num(24.5,6,-23.4,['A0','A1','A2','A3','A4','A5']);
 tx(c,'GÖKHAN KART',X(5.5),Y(9.6),F(92,700),w,'center');tx(c,'Gökhan Arda, sürüm 1.0',X(5.5),Y(7),F(42,500),w,'center');tx(c,'SIFIRLA',X(-27),Y(19.6),F(32),w,'center');tx(c,'GÜÇ',X(-12),Y(14.5),F(30),w,'right');tx(c,'VERİ',X(-12),Y(11.5),F(30),w,'right');tx(c,'L',X(-12),Y(8.5),F(30),w,'right');tx(c,'7-12V',X(-27.6),Y(-23),F(36),w,'center')}
const drawUi=()=>phone.redraw();
/* Laptop ekranındaki projeler */
const work=[
 {t:'TanıKode',d:'Kod asistanı ve bitirme projemiz',m:'C#, Roslyn, WPF',bg:'#0d1626',a:'#39c5ee',f(c,x,y,w,h){rr(c,x,y,w,h,24,'#14213a');rr(c,x,y+138,w,62,0,'#1f3d63');const L=[['var ara = sepet.','Topla','();'],['var indirim = ','IndirimBul','(uye);'],['return ara - indirim;','','']];L.forEach((l,i)=>{c.font='500 31px ui-monospace,Menlo,Consolas,monospace';c.textAlign='left';let q=x+36;l.forEach((s,k)=>{c.fillStyle=k===1?'#ffd479':'#d7e3f5';c.fillText(s,q,y+100+i*80);q+=c.measureText(s).width})});rr(c,x+30,y+h-190,w-60,160,18,'#0a1220');tx(c,'Değişirse ne etkilenir?',x+58,y+h-126,'600 38px'+sa,'#39c5ee');tx(c,'3 yer bulundu, kanıtlı',x+58,y+h-68,'500 36px'+sa,'#7fe0b0')}},
 {t:'Fiksera',d:'Fikirleri toplulukla geliştiren platform',m:'React, ASP.NET Core',bg:'#f6e7d2',ink:'#2a1a12',a:'#d9541e',f(c,x,y,w,h){[['Mahalle takas dolabı',128,'#d9541e'],['Sessiz çalışma haritası',94,'#2f7f79'],['Ders notu arşivi',71,'#8a4fb0']].forEach((q,i)=>{const Y=y+i*(h/3);rr(c,x,Y,w,h/3-24,24,'#fff');rr(c,x+26,Y+34,96,h/3-92,18,q[2]);tx(c,'▲',x+74,Y+86,'600 34px'+sa,'#fff','center');tx(c,String(q[1]),x+74,Y+128,'700 40px'+sc,'#fff','center');tx(c,q[0],x+150,Y+92,'600 40px'+sa,'#2a1a12');rr(c,x+150,Y+118,(w-190)*q[1]/150,16,8,q[2])})}},
 {t:'CrewUp',d:'Arkadaşlarla etkinlik planlama',m:'Flutter, Supabase',bg:'#4a22b8',a:'#ffc36b',f(c,x,y,w,h){c.save();c.beginPath();c.rect(x,y-70,w,h+140);c.clip();c.translate(x+w/2,y+h/2+70);c.rotate(.1);const H1=h*1.32,k=H1/1430;rr(c,-320*k-14,-H1/2-14,640*k+28,H1+28,52,'#0b0d10');c.beginPath();c.roundRect(-320*k,-H1/2,640*k,H1,40);c.clip();c.drawImage(phone.crew,-320*k,-H1/2,640*k,H1);c.restore()}},
 {t:'Getir götür robotu',d:'Gören, giden, getiren ev robotu',m:'Android, Qwen, ESP32',bg:'#173f8f',a:'#ff8a3c',f(c,x,y,w,h){const H1=w*.45,Y=y+(h-H1)/2;rr(c,x-14,Y-14,w+28,H1+28,54,'#e85f0c');c.save();c.beginPath();c.roundRect(x+6,Y+6,w-12,H1-12,36);c.clip();c.drawImage(faceCanvas,x+6,Y+6,w-12,H1-12);c.restore()}},
 {t:'Ekranlı hoparlör',d:'3,5 inç dokunmatik ekranlı, kendi tasarımım',m:'3B tasarım, Bluetooth',bg:'#d8dcdf',ink:'#15191d',a:'#c56d10',f(c,x,y,w,h){const H1=w*.46,Y=y+(h-H1)/2;rr(c,x,Y,w,H1,34,'#f7f7f4');for(const k of[0,1]){rr(c,x+24+k*(w*.735),Y+34,w*.2,H1-68,20,'#2c3035');for(let i=0;i<5;i++)for(let j=0;j<7;j++){c.fillStyle='#565c64';c.beginPath();c.arc(x+48+k*w*.735+i*(w*.035),Y+66+j*(H1-130)/6,5,0,7);c.fill()}}rr(c,x+w*.285,Y+34,w*.43,H1-68,14,'#14161a');rr(c,x+w*.32,Y+78,w*.15,w*.15,10,'#e7a33c');for(let i=0;i<3;i++)rr(c,x+w*.5,Y+92+i*32,w*(.17-i*.04),12,6,'#eef1f5')}},
 {t:'Kutu',d:'Telefondan açılan Bluetooth kutu',m:'.NET MAUI, Arduino',bg:'#06423c',a:'#f0c26a',f(c,x,y,w,h){const bx=x+w*.1,by=y+h*.3,bw=w*.8,bh=h*.6;rr(c,bx,by-70,bw,96,26,'#d9a648');rr(c,bx,by,bw,bh,26,'#f0c26a');rr(c,bx+bw*.15,by+46,bw*.7,104,12,'#12352f');tx(c,'KİLİT AÇIK',x+w/2,by+118,'600 58px'+sc,'#8ff0c8','center');c.strokeStyle='#4a3410';c.lineWidth=16;c.beginPath();c.arc(x+w/2,by+bh*.66,34,Math.PI,2.3*Math.PI-Math.PI*.3);c.stroke();rr(c,x+w/2-52,by+bh*.66,104,82,14,'#4a3410');c.strokeStyle='#fff';c.lineWidth=9;for(const q of[40,72,104]){c.beginPath();c.arc(x+w*.86,y+h*.12,q,-.9,.9);c.stroke()}}},
 {t:'Yüz tanıyan turnike',d:'Canlılık kontrollü giriş sistemi',m:'Python, InsightFace, OpenCV',bg:'#10262b',a:'#5fe3b1',f(c,x,y,w,h){const X=x+w/2,Y=y+h/2,k=h*.42;c.fillStyle='#e9c3a0';c.beginPath();c.ellipse(X,Y,k*.62,k*.8,0,0,7);c.fill();c.fillStyle='#3a261c';c.beginPath();c.ellipse(X,Y-k*.5,k*.66,k*.42,0,Math.PI,0);c.fill();c.fillStyle='#22160f';for(const d of[-1,1]){c.beginPath();c.arc(X+d*k*.24,Y-k*.06,13,0,7);c.fill()}c.strokeStyle='#22160f';c.lineWidth=9;c.lineCap='round';c.beginPath();c.arc(X,Y+k*.22,k*.2,.3,2.84);c.stroke();c.strokeStyle='#5fe3b1';c.lineWidth=12;for(const a of[-1,1])for(const b of[-1,1]){c.beginPath();c.moveTo(X+a*k*.92,Y+b*k*.6);c.lineTo(X+a*k*.92,Y+b*k);c.lineTo(X+a*k*.52,Y+b*k);c.stroke()}rr(c,X-150,Y+k*1.04,300,66,33,'#5fe3b1');tx(c,'Canlı, geçebilir',X,Y+k*1.04+45,'600 34px'+sa,'#0c2a22','center')}},
 {t:'SmartCapture',d:'Kısayolla ekran görüntüsü aracı',m:'C#, .NET MAUI',bg:'#20242c',a:'#ff9d5c',f(c,x,y,w,h){const g=c.createLinearGradient(x,y,x+w,y+h);g.addColorStop(0,'#2f7f9c');g.addColorStop(1,'#d9825a');rr(c,x,y+20,w,h-40,22,g);c.fillStyle='rgba(8,10,14,.55)';c.beginPath();c.roundRect(x,y+20,w,h-40,22);c.rect(x+w*.22,y+h*.26,w*.56,h*.46);c.fill('evenodd');c.setLineDash([18,12]);c.strokeStyle='#fff';c.lineWidth=6;c.strokeRect(x+w*.22,y+h*.26,w*.56,h*.46);c.setLineDash([]);for(const a of[.22,.78])for(const b of[.26,.72]){c.fillStyle='#fff';c.fillRect(x+w*a-11,y+h*b-11,22,22)}rr(c,x+w*.56,y+h*.76,w*.22,52,12,'#fff');tx(c,'Kopyala',x+w*.67,y+h*.76+37,'600 30px'+sa,'#20242c','center')}}];
let cur=0,askQ=-1,askT=0,askD=0;const pageC=[canvas(1440,900),canvas(1440,900)];
const more=[
 ['Kodunu dışarıya veremeyen ekipler için, tamamen kendi bilgisayarında çalışan kod asistanı. Hâlâ geliştiriliyor.',['“Bunu değiştirirsem ne bozulur?” sorusuna kanıtlı cevap','Yerel yapay zekâ cevaplar, derleyici verisi denetler','Üç kişilik bitirme projesi ekibi'],'C#, .NET 10, Roslyn, WPF, SQLite'],
 ['Fikirlerin toplulukla birlikte bulunduğu, değerlendirildiği ve geliştirildiği web platformu.',['Yazılım mühendisliği tasarım projesi','Üç kişilik ekip'],'React, TypeScript, ASP.NET Core'],
 ['Kim geliyor, kim ne getiriyor, kim kime ne kadar borçlu: hepsi tek yerde.',['Fişin fotoğrafından tutar ve mağaza kendiliğinden dolar','Görev paylaşımı, oylama, mesajlaşma ve albüm','İki kişilik ekiple geliştirildi'],'Flutter, Riverpod, Supabase, Gemini'],
 ['Evde bir şeyi görüp gidip getirecek robot. Beyni ve yüzü, gövdeye gömülü bir telefon.',['İlk hedef: kola kutusunu kavrayıp haznesine koymak','Şu an telefon uygulaması ve yüz animasyonları yapılıyor','Yapay zekâ modeli: Qwen 3.5 4B'],'Android, Qwen, ESP32'],
 ['Kasasını kendim tasarladığım Bluetooth hoparlör.',['Ortasında 3,5 inç dokunmatik ekran var','İki yanda birer hoparlör','Arkada Tip-C girişi ve güç anahtarı'],'3B tasarım, Bluetooth'],
 ['Telefondan yönetilen gerçek bir kutu. Android uygulaması Bluetooth ile Arduino’ya bağlanır.',['Kilidi açıp kapatır, şifreyi değiştirir','LCD ekrana mesaj yollar','Sensör verilerini gösterir'],'.NET MAUI, Arduino, HC-05 / HC-06'],
 ['Yüzünü tanıdığı kişiyi geçiren giriş kontrol sistemi.',['Göz kırpmayı izler: fotoğraf değil, canlı biri mi?','Yüz karşılaştırması vektörel hesaplanır','Kayıtlar arka planda yazılır, görüntü beklemez'],'Python, InsightFace, MediaPipe, OpenCV, SQLite'],
 ['Kısayol tuşuyla ekranın istediğin bölümünü yakalayan ekran görüntüsü aracı.',['Kısayol tuşuyla hemen açılır','Yalnızca seçtiğin bölümü alır','Kaynak kodu GitHub’da açık'],'C#, .NET MAUI']];
/* ayrıntı sayfası: telefonda da okunsun diye yazılar iri */
function drawMore(n,c,ink){const p=work[n],[about,li,tech]=more[n],dk=!p.ink,wrap=(txt,x,y,max,lh)=>{let l='';for(const q of txt.split(' ')){if(l&&c.measureText(l+' '+q).width>max){c.fillText(l,x,y);y+=lh;l=q}else l=l?l+' '+q:q}c.fillText(l,x,y);return y+lh};
 c.save();c.translate(1058,44);c.scale(.5,.5);p.f(c,0,0,620,600);c.restore();
 tx(c,p.t,60,136,'700 '+(p.t.length>14?100:120)+'px'+sc,ink);c.font='500 47px'+sa;c.fillStyle=ink;let y=wrap(L10(about),62,212,940,58);y=Math.max(y+22,436);
 for(const q of li){rr(c,62,y-31,24,24,7,p.a);c.font='600 48px'+sa;c.fillStyle=ink;y=wrap(L10(q),112,y,1270,60)+12}
 c.font='600 40px'+sa;const w1=c.measureText(L10(tech)).width+56;rr(c,60,714,w1,68,34,dk?'rgba(255,255,255,.13)':'rgba(0,0,0,.09)');tx(c,tech,88,762,'600 40px'+sa,ink);
 tx(c,'‹  '+(n+1)+' / '+work.length+'  ›',1384,764,'700 52px'+sa,ink,'right')}
function drawWork(n,cv2){const c=cv2.getContext('2d'),p=work[n],ink=p.ink||'#fff';c.setTransform(1,0,0,1,0,0);rr(c,0,0,1440,900,0,p.bg);c.font='700 124px'+sc;const lines=[],put=(txt,font,max)=>{c.font=font;let l='';const out=[];for(const q of txt.split(' ')){if(l&&c.measureText(l+' '+q).width>max){out.push(l);l=q}else l=l?l+' '+q:q}out.push(l);return out};
 if(detail&&askQ>=0&&n===0)DENE.draw(c,askQ,askT);else if(detail)drawMore(n,c,ink);else{const T1=put(L10(p.t),'700 124px'+sc,600),D1=put(L10(p.d),'500 46px'+sa,580),hh=T1.length*120+D1.length*60+90;let y=416-hh/2+96;for(const q of T1){tx(c,q,70,y,'700 124px'+sc,ink);y+=120}y-=44;for(const q of D1){tx(c,q,72,y,'500 46px'+sa,ink);y+=60}tx(c,p.m,72,y+26,'600 38px'+sa,p.a);c.save();p.f(c,740,96,620,600);c.restore();work.forEach((_,i)=>rr(c,720-work.length*22+i*44,790,i===n?34:16,16,8,i===n?p.a:'rgba(128,140,150,.55)'))}
 const dk=!p.ink;rr(c,0,842,1440,58,0,dk?'rgba(6,9,14,.72)':'rgba(255,255,255,.78)');const fg=dk?'#e8edf4':'#23272e';rr(c,520,851,40,40,10,p.a);tx(c,'GA',540,881,'700 26px'+sc,dk?'#0b0f16':'#fff','center');rr(c,578,857,32,28,5,'#e9b44c');rr(c,578,853,16,10,3,'#c98f2b');rr(c,628,853,36,36,8,'#2f6fd0');tx(c,'‹›',646,879,'700 26px'+sa,'#fff','center');rr(c,682,853,36,36,8,'#20242b');tx(c,'>_',700,879,'700 20px'+sa,'#8ff0c8','center');rr(c,736,853,36,36,18,'#3fa36b');rr(c,746,863,16,16,8,'#fff');for(let i=0;i<3;i++)rr(c,1196+i*9,876-i*6,6,8+i*6,2,fg);rr(c,1236,862,34,18,5,fg);tx(c,phone.saat?phone.saat():new Date().toTimeString().slice(0,5).replace(':','.'),1412,880,'600 28px'+sa,fg,'right');}
function drawPc(){drawWork(cur,pageC[0]);pcC.getContext('2d').drawImage(pageC[0],0,0)}
/* proje değişimi: ekranda yana kayar */
let slide=null,detail=false;function step(d){if(askQ>=0){askQ=-1;onAsk(-1)}const n=(cur+d+work.length)%work.length;drawWork(cur,pageC[0]);drawWork(n,pageC[1]);cur=n;slide={d,t:0};press={d,t:0};onProject(work[n],n,work.length);live()}
function sliding(dt){if(!slide)return;slide.t=Math.min(1,slide.t+dt/420);const q=calm?1:ease(slide.t),c=pcC.getContext('2d'),x=Math.round(-slide.d*q*1440);if(slide.fade){c.drawImage(pageC[0],0,0);c.globalAlpha=q;c.drawImage(pageC[1],0,0);c.globalAlpha=1}else{c.drawImage(pageC[0],x,0);c.drawImage(pageC[1],x+slide.d*1440,0)}T_pc.needsUpdate=true;live();if(slide.t>=1)slide=null}
const pcbB=canvas(2000,1428),phB=canvas(1640,740);
function drawBacks(){
 const c=pcbB.getContext('2d'),X=x=>pX(-x),Y=pY;c.clearRect(0,0,2000,1428);c.lineJoin='round';c.lineCap='round'; // arkadan bakıldığı için x ters
 let s=5;const rnd=()=>(s=s*16807%2147483647)/2147483647;c.strokeStyle='#2a63a0';c.lineWidth=5;const line=p=>{c.beginPath();p.forEach((q,i)=>i?c.lineTo(X(q[0]),Y(q[1])):c.moveTo(X(q[0]),Y(q[1])));c.stroke()};
 for(let i=0;i<14;i++){const x=14+(i-6.5)*2.54,t=i<7?-5+(i+3-4.5)*2.54:22.6+(i-7-3.5)*2.54;line([[x,-7.2],[x,-2+i%5*.8],[t,6+i%4],[t,26]])}for(let i=0;i<6;i++){const x=24.5+(i-2.5)*2.54;line([[x,-26],[x,-20+i*.6],[36,-17+i*.7],[40,-12+i*.8]])}for(let i=0;i<5;i++)line([[-8.8,3+i*1.6],[-4,3+i*1.6],[-2+i,-6],[-2+i,-22],[2+(i-3.5)*2.54,-26]]);
 c.fillStyle='rgba(42,99,160,.12)';c.fillRect(X(-18),Y(-8),20*PK,20*PK);for(let i=0;i<80;i++){const x=X(rnd()*76-38),y=Y(rnd()*42-21);c.fillStyle='#d3a24a';c.beginPath();c.arc(x,y,9,0,7);c.fill();c.fillStyle='#050d18';c.beginPath();c.arc(x,y,4,0,7);c.fill()}
 for(const x of[-38.4,38.4])for(const y of[-26.4,26.4]){c.fillStyle='#d3a24a';c.beginPath();c.arc(X(x),Y(y),2.7*PK,0,7);c.fill();c.fillStyle='#050d18';c.beginPath();c.arc(X(x),Y(y),1.6*PK,0,7);c.fill()}
 tx(c,'GÖKHAN KART',X(20),Y(7),f7+'112px'+sc,'#eef2f5','center');tx(c,'Tasarım: Gökhan Arda',X(20),Y(3.6),'500 54px'+sc,'#eef2f5','center');tx(c,'İstanbul, 2026',X(20),Y(.9),'500 46px'+sc,'#eef2f5','center');
 const p=phB.getContext('2d'),Wd=740;p.setTransform(1,0,0,1,0,0);p.clearRect(0,0,1640,740);p.setTransform(0,-1,1,0,0,Wd);{const q=lidC.getContext('2d');q.clearRect(0,0,1420,960);tx(q,'GA',1060,520,f7+'190px'+sc,'rgba(214,226,236,.85)','center');tx(q,'Gökhan Arda',1060,590,'500 44px'+sa,'rgba(214,226,236,.6)','center')}{const g=p.createLinearGradient(120,0,560,1640);g.addColorStop(0,'#14ad88');g.addColorStop(.3,'#0d8a84');g.addColorStop(.62,'#09556b');g.addColorStop(1,'#0c4480');p.fillStyle=g;p.beginPath();p.roundRect(2,2,736,1636,84);p.fill();p.save();p.clip();const h=p.createLinearGradient(0,0,740,0);h.addColorStop(0,'rgba(190,255,238,.5)');h.addColorStop(.05,'rgba(190,255,238,.05)');h.addColorStop(.5,'rgba(0,20,40,.12)');h.addColorStop(.95,'rgba(190,255,238,.05)');h.addColorStop(1,'rgba(190,255,238,.5)');p.fillStyle=h;p.fillRect(0,0,740,1640);p.translate(370,560);p.rotate(-.5);const k=p.createLinearGradient(0,-330,0,330);k.addColorStop(0,'rgba(210,255,246,0)');k.addColorStop(.5,'rgba(210,255,246,.16)');k.addColorStop(1,'rgba(210,255,246,0)');p.fillStyle=k;p.fillRect(-900,-330,1800,660);p.restore()}tx(p,'GA',Wd/2,800,f7+'96px'+sc,'rgba(226,240,250,.8)','center');tx(p,'Gökhan Arda',Wd/2,1500,'500 34px'+sa,'rgba(226,240,250,.7)','center')}
const T_pb=texOf(pcbB),T_ph=texOf(phB),T_pcb=texOf(pcbC),T_m=texOf(pcbM,false),T_ui=texOf(uiC),T_face=texOf(faceCanvas),T_pc=texOf(pcC),shots=[null,T_ui,T_face,T_pc];
const redraw=()=>{drawPcb();drawUi();drawPc();drawBacks();drawKeys();drawSpk();T_spk.needsUpdate=true;for(const t of[T_key,A_pc,T_lid,T_pb,T_ph,T_pcb,T_m,T_ui,T_pc]){t.needsUpdate=true;R.initTexture(t)}dirty=true};
const quad=new T.PlaneGeometry(1,1);
const print=new T.Mesh(quad,new T.MeshPhysicalMaterial({map:T_pcb,bumpMap:T_pcb,bumpScale:.08,metalnessMap:T_m,roughnessMap:T_m,metalness:1,roughness:1,transparent:true,envMapIntensity:.36,clearcoat:.07,clearcoatRoughness:.5}));print.receiveShadow=true;
const mark=(()=>{const c=canvas(1400,290),k=c.getContext('2d');tx(k,'GÖKHAN MCU',700,130,f7+'104px sans-serif','#b4b8bc','center');tx(k,'8 bit, 16 MHz',700,225,'500 70px sans-serif','#94989c','center');k.fillStyle='#070809';k.beginPath();k.arc(0,145,62,0,7);k.fill();k.fillStyle='#94989c';k.beginPath();k.arc(110,235,17,0,7);k.fill();return new T.Mesh(quad,new T.MeshStandardMaterial({map:texOf(c),transparent:true,roughness:.7}))})();
const alphaC=canvas(1100,500);{const c=alphaC.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1100,500);rr(c,0,0,1100,500,50,'#fff')}
const alphaP=canvas(1100,690);{const c=alphaP.getContext('2d');c.fillStyle='#000';c.fillRect(0,0,1100,690);rr(c,0,0,1100,690,14,'#fff')}const A_ph=texOf(alphaC,false),A_pc=texOf(alphaP,false);
const shotM=new T.MeshPhysicalMaterial({color:0,emissive:0xffffff,roughness:.08,clearcoat:.1,clearcoatRoughness:.05,envMapIntensity:.16,transparent:true,toneMapped:false,alphaMap:A_ph});const shot=new T.Mesh(quad,shotM);
const back0=new T.Mesh(quad,new T.MeshPhysicalMaterial({map:T_pb,roughness:.5,transparent:true,envMapIntensity:.7})),back1=new T.Mesh(quad,new T.MeshPhysicalMaterial({map:T_ph,roughness:.26,metalness:.35,clearcoat:1,clearcoatRoughness:.04,transparent:true}));back0.receiveShadow=true;
for(const m of[print,mark,shot,back0,back1]){m.matrixAutoUpdate=false;m.frustumCulled=false;W.add(m)}
const flip=Q(0,PI);
const padC=canvas(680,390);{const c=padC.getContext('2d');c.strokeStyle='rgba(210,222,232,.75)';c.lineWidth=11;c.lineCap=c.lineJoin='round';for(const d of[-1,1]){c.beginPath();c.moveTo(340+d*196,150);c.lineTo(340+d*240,195);c.lineTo(340+d*196,240);c.stroke()}c.lineWidth=4;c.strokeStyle='rgba(210,222,232,.3)';c.beginPath();c.moveTo(340,60);c.lineTo(340,330);c.stroke()}
const rgb=q=>Math.round(318-q*132);const keyC=canvas(2048,736);function drawKeys(){const c=keyC.getContext('2d'),k=2048/312,N=['Esc',...Array.from({length:12},(_,i)=>'F'+(i+1)),'Prt','Del',...'"1234567890*-'.split(''),'Sil','Tab',...'QWERTYUIOPĞÜ'.split(''),',','Caps',...'ASDFGHJKLŞİ'.split(''),'Enter','Shift',...'ZXCVBNMÖÇ.'.split(''),'Shift','Ctrl','Fn','Alt','Alt','','AltGr','Fn','Ctrl','‹','','›',''];
 c.clearRect(0,0,2048,736);c.shadowBlur=9;legend.forEach(([x,z,w1,h1],i)=>{const t=N[i]||'',one=t.length===1;c.font=(one?'600 46px':h1<12?'500 25px':'500 28px')+sa;const hu=rgb((x+156)/312);c.shadowColor=`hsl(${hu},100%,62%)`;c.fillStyle=`hsl(${hu},100%,86%)`;c.textAlign='center';c.fillText(t,(x+156)*k,(z+56)*k+(one?16:9))});c.shadowBlur=0}
/* kartın ışıkları: 0 güç, 1 veri, 2 program */
const LED=[.55,0,0],ledP=slots[0].filter(p=>p.led!==undefined).sort((a,b)=>a.led-b.led),btnP=slots[0].find(p=>p.btn),bjob={k:null,t:0,lock:true};
const haloC=canvas(64,64);{const c=haloC.getContext('2d'),g=c.createRadialGradient(32,32,2,32,32,32);g.addColorStop(0,'rgba(255,255,255,.95)');g.addColorStop(.25,'rgba(255,255,255,.4)');g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(0,0,64,64)}
const halos=ledP.map(p=>{const m=new T.Mesh(quad,new T.MeshBasicMaterial({map:texOf(haloC),color:p.mat.c,transparent:true,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false,opacity:0}));m.matrixAutoUpdate=false;m.frustumCulled=false;m.visible=false;W.add(m);return m});
function boardDo(k){bjob.k=k;bjob.t=0;if(k==='kilit')bjob.lock=!bjob.lock;onBoard(k,bjob.lock)}
let mugQ=0;let ledKey='';function boardTick(dt){const J=bjob;if(J.k){J.t+=dt;const s=J.t/1000;if(J.k==='sifirla'){const o=s<.35?0:s<1.6?(Math.floor(s*7)%2):.55;LED[0]=s<.35?0:.8;LED[1]=o;LED[2]=s<1.6?1-o:0;if(s>1.8)J.k=null}else if(J.k==='kilit'){LED[1]=s<1.5&&Math.sin(s*46)>0?1:0;LED[2]=s>.5?(J.lock?0:1):0;if(s>1.6)J.k=null}else{const n=Math.floor(s*8)%3;for(let i=0;i<3;i++)LED[i]=i===n?1:.05;if(s>3.2)J.k=null}if(!J.k){LED[0]=.55;LED[1]=0;LED[2]=J.lock?0:.9}}
 const q=LED.map(x=>x.toFixed(2)).join();if(q!==ledKey){ledKey=q;ledShow(true);live()}}
function ledShow(on){ledP.forEach((p,i)=>{p.mesh.material.emissive.copy(p.mat.c).multiplyScalar(on?LED[i]*1.6:0);const h=halos[i];h.visible=on&&LED[i]>.1;h.material.opacity=LED[i]*.8;if(h.visible){M4.copy(p.mesh.matrix);v.setFromMatrixPosition(M4);w.set(0,0,1.1).applyQuaternion(plates.frame.m.quaternion).add(v);h.matrix.compose(w,plates.frame.m.quaternion,new T.Vector3(9,9,1))}});}
/* hoparlör: kısa, özgün bir döngü; ses yalnızca dokununca başlar */
const song={on:false,t:0,ac:null,an:null,next:0,n:0,lv:Array(14).fill(.1),at:0},spkC=canvas(620,470),MEL=[[69,76],[72],[76],[79],[77,69],[76],[72],[],[67,74],[71],[74],[79],[76,67],[74],[71],[]],BAS=[45,41,43,40];
function drawSpk(){const c=spkC.getContext('2d'),g=c.createLinearGradient(0,0,620,470);c.setTransform(1,0,0,1,0,0);g.addColorStop(0,'#141a26');g.addColorStop(1,'#0b0e14');c.fillStyle=g;c.fillRect(0,0,620,470);c.translate(0,24);const a=c.createLinearGradient(34,40,214,220);a.addColorStop(0,'#ffb65c');a.addColorStop(.6,'#e8602c');a.addColorStop(1,'#7a2a6a');rr(c,34,40,180,180,22,a);c.strokeStyle='rgba(255,255,255,.85)';c.lineWidth=9;c.lineCap='round';for(let i=0;i<5;i++){const h=18+[14,40,62,34,20][i]*(song.on?.6+song.lv[i*2]*.8:.7);c.beginPath();c.moveTo(76+i*24,130-h/2);c.lineTo(76+i*24,130+h/2);c.stroke()}
 tx(c,'İlk Ses',244,98,'700 66px'+sc,'#fff');tx(c,'Gökhan Arda',246,140,'500 30px'+sa,'#a9b4c4');for(let i=0;i<14;i++){const h=6+song.lv[i]*62;rr(c,246+i*24,222-h,15,h,5,i<song.lv.length*(song.t/16.8%1)?'#ffb65c':'#4a5568')}
 const q=song.t/16.8%1;rr(c,34,262,552,10,5,'#2a3342');rr(c,34,262,Math.max(10,552*q),10,5,'#ffb65c');c.fillStyle='#fff';c.beginPath();c.arc(34+552*q,267,13,0,7);c.fill();
 c.beginPath();c.arc(310,340,42,0,7);c.fillStyle='#ffb65c';c.fill();c.fillStyle='#14181f';if(song.on){c.fillRect(294,322,11,36);c.fillRect(315,322,11,36)}else{c.beginPath();c.moveTo(298,320);c.lineTo(332,340);c.lineTo(298,360);c.fill()}c.fillStyle='#d6dde8';for(const d of[-1,1]){const x=310+d*110;c.beginPath();c.moveTo(x-d*14,322);c.lineTo(x+d*12,340);c.lineTo(x-d*14,358);c.fill();c.fillRect(x+(d>0?13:-18),322,5,36)}}
const T_spk=texOf(spkC);
function music(on){if(song.on===on&&on)return;song.on=on;if(on){try{const A=self.AudioContext||self.webkitAudioContext;if(!song.ac&&A){const ac=song.ac=new A(),g=song.g=ac.createGain(),lp=ac.createBiquadFilter(),d=ac.createDelay(1),fb=ac.createGain();song.an=ac.createAnalyser();song.an.fftSize=64;song.bf=new Uint8Array(32);lp.type='lowpass';lp.frequency.value=3200;d.delayTime.value=.3;fb.gain.value=.26;g.connect(lp);lp.connect(song.an);lp.connect(d);d.connect(fb);fb.connect(d);d.connect(song.an);song.an.connect(ac.destination)}if(song.ac){song.ac.resume();song.g.gain.cancelScheduledValues(0);song.g.gain.setTargetAtTime(.5,song.ac.currentTime,.04);song.next=song.ac.currentTime+.08}}catch(e){song.ac=null}}else if(song.ac)song.g.gain.setTargetAtTime(0,song.ac.currentTime,.06);drawSpk();T_spk.needsUpdate=true;dirty=true}
function note(m,at,len,vol,type){const ac=song.ac,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.value=440*Math.pow(2,(m-69)/12);g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(vol,at+.012);g.gain.exponentialRampToValueAtTime(.001,at+len);o.connect(g);g.connect(song.g);o.start(at);o.stop(at+len+.05)}
function musicTick(dt){if(!song.on){return}song.t+=dt/1000;song.at+=dt;if(song.ac)while(song.next<song.ac.currentTime+.25){const n=song.n++%64,b=n>>4,s16=n%16;for(const m of MEL[s16])note(m+(b===1?-4:b===3?-5:0)*(s16>7?1:0),song.next,.7,.26,'triangle');if(s16%4===0)note(BAS[b]+(s16===8?7:0),song.next,.85,.42,'sine');if(s16%2)note(96,song.next,.05,.03,'square');song.next+=.2625}
 if(song.at>66){song.at=0;if(song.an){song.an.getByteFrequencyData(song.bf);for(let i=0;i<14;i++)song.lv[i]=mix(song.lv[i],song.bf[i+1]/255,.6)}else for(let i=0;i<14;i++)song.lv[i]=.3+.3*Math.sin(song.t*6+i);drawSpk();T_spk.needsUpdate=true;live()}}
let press=null;const padPart={role:null},decal=(m,x,y,z,w1,h1)=>{const g=new T.Matrix4().compose(new T.Vector3(x,y,z),flat,new T.Vector3(w1,h1,1)),f=plates.frame.of[3];return{m,rel:g.premultiply(new T.Matrix4().compose(f.pos,f.q,new T.Vector3(1,1,1)).invert())}};
const padMark=decal(new T.Mesh(quad,new T.MeshBasicMaterial({map:texOf(padC),transparent:true,toneMapped:false})),PAD[0],DECK+.7,PAD[1],PAD[2],PAD[3]),glow=[-1,1].map(d=>decal(new T.Mesh(quad,new T.MeshBasicMaterial({color:0x7fe3ff,transparent:true,opacity:.02,toneMapped:false})),PAD[0]+d*PAD[2]/4,DECK+.62,PAD[1],PAD[2]/2-3,PAD[3]-4));
const T_key=texOf(keyC),keyMark=decal(new T.Mesh(quad,new T.MeshBasicMaterial({map:T_key,transparent:true,toneMapped:false})),0,DECK+2.52,-17,312,112);
/* RGB: tuş aralarından sızan ışık, kasanın altındaki şerit ve masaya vuran yansıması */
const ramp=(w1,h1,f)=>{const c=canvas(w1,h1),k=c.getContext('2d'),g=k.createLinearGradient(0,0,w1,0);for(let i=0;i<=8;i++)g.addColorStop(i/8,`hsl(${rgb(i/8)},100%,${f}%)`);k.fillStyle=g;k.fillRect(0,0,w1,h1);return c};
const spillC=ramp(256,192,60);{const k=spillC.getContext('2d'),d=k.getImageData(0,0,256,192);for(let y=0;y<192;y++)for(let x=0;x<256;x++){const X=Math.max(0,Math.abs(x-127.5)/127.5-.74)/.26,Y=Math.max(0,Math.abs(y-95.5)/95.5-.7)/.3,q=Math.max(0,1-Math.hypot(X,Y));d.data[(y*256+x)*4+3]=255*q*q*.62}k.putImageData(d,0,0)}
const basic=(t,o=1,add)=>new T.Mesh(quad,new T.MeshBasicMaterial({map:texOf(t),transparent:true,opacity:o,toneMapped:false,depthWrite:false,side:T.DoubleSide,blending:add?T.AdditiveBlending:T.NormalBlending}));
const turned2=(d,q)=>{const f=plates.frame.of[3],inv=new T.Matrix4().compose(f.pos,f.q,new T.Vector3(1,1,1)).invert(),s2=d.s;return{m:d.m,rel:new T.Matrix4().compose(d.p,q,new T.Vector3(s2[0],s2[1],1)).premultiply(inv)}},bar=ramp(256,4,66),V3=(x,y,z)=>new T.Vector3(x,y,z);
const one4=h=>{const c=canvas(4,4),k=c.getContext('2d');k.fillStyle=`hsl(${rgb(h)},100%,66%)`;k.fillRect(0,0,4,4);return c};
const lights4=[decal(basic(ramp(256,8,46),.5),0,DECK+.52,-17,309,109),decal(basic(spillC,.3),0,.7,18,500,384),turned2({m:basic(bar),p:V3(0,6.2,128.35),s:[326,2.4]},Q()),turned2({m:basic(one4(0)),p:V3(-175.4,6.2,24),s:[186,2.4]},Q(0,H)),turned2({m:basic(one4(1)),p:V3(175.4,6.2,24),s:[186,2.4]},Q(0,H))];for(const q of lights4)q.m.layers.set(3);{const at=new T.Vector3(309,0,-34),yq=Q(0,-.42),pv=new T.Vector3(0,49.9,39.15).applyQuaternion(yq).add(at);lights4.push(turned2({m:basic(spkC),p:pv,s:[70.5,53.5]},yq.clone().multiply(Q(-.1395))));lights4[lights4.length-1].m.material.map=T_spk}
for(const q of[padMark,keyMark,...glow,...lights4]){q.m.matrixAutoUpdate=false;q.m.frustumCulled=false;W.add(q.m)}
const lidC=canvas(1420,960),T_lid=(()=>{const c=lidC.getContext('2d');c.font='700 150px sans-serif';return texOf(lidC)})(),back3=new T.Mesh(quad,new T.MeshPhysicalMaterial({map:T_lid,roughness:.35,metalness:.4,transparent:true}));back3.matrixAutoUpdate=false;back3.frustumCulled=false;W.add(back3);

/* ---- Kamera: her makinenin en iyi açısı. ao: yere düşen yumuşak gölge ---- */
const view=[{yaw:-.36,pitch:.24,t:[-1,37,0],w:50,h:37,ao:[118,66]},{yaw:-.36,pitch:.13,t:[0,84,0],w:56,h:92,ao:[110,60]},{yaw:.62,pitch:.24,t:[0,152,0],w:268,h:200,ao:[470,540]},{yaw:-.16,pitch:.4,t:[115,88,-10],w:300,h:166,ao:[760,470]}];
let dirty=true,last='',vw=0,vh=0,wide=false,lk={x:0,y:0};
function size(){const w=innerWidth,h=cv.clientHeight||innerHeight;if(w===vw&&h===vh)return;vw=w;vh=h;wide=w>=960;ratio=Math.min(ratio||(w<700?2:1.6),devicePixelRatio||1);R.setPixelRatio(ratio);R.setSize(w,h,false);cam.aspect=w/h;loadRooms();dirty=true}
const M4=new T.Matrix4(),v=new T.Vector3(),w=new T.Vector3(),qq=new T.Quaternion(),Z=new T.Vector3(0,0,1);
const behind=[0,30,34,150]; // toplanırken ekranın önüne taşmasın diye parçalar biraz arkada birleşir (mm)
const hub=new T.Matrix4(),grow=new T.Matrix4(),one=new T.Vector3(1,1,1);
/* g: 1 yerinde, 0 gövdenin içinde. Kartın parçaları yassılarak iner, diğerleri gövdeye doğru toplanır. */
function place(p,g,k,flatten,back=0){if(g<.004)return;const m=p.mesh;m.visible=true;flatten?grow.makeScale(mix(.94,1,g),mix(.94,1,g),g):grow.makeScale(g,g,g).setPosition(0,0,-back*(1-g));m.matrix.copy(hub).multiply(grow);if(p.pose&&posed)m.matrix.multiply(p.pose);m.matrix.multiply(p.rel)}
/* Karttan telefona: kablolar çekilir, kart doğrulur, kasa arkasından açılır, pil ve cam üstüne oturur, ekran açılır */
const seg=(q,a,b)=>ease(clamp((q-a)/(b-a))),rise=q=>seg(q,.05,.52),tur=(i,j)=>i+j===1?'a':i+j===5?'c':i*j===2?'b':i+j===3&&i*j===0?'d':'',TEMPO={a:[.05,.52],b:[.12,.68],c:[.16,.66],d:[.2,.74]},pace=(i,j,t)=>{const k=tur(i,j);if(!k)return i===j?1:t<.5?0:1;const[a,b]=TEMPO[k],f=k==='d'?i===3:i<j;return f?seg(t,a,b):1-seg(1-t,a,b)};
for(const r in plates)plates[r].d=plates[r].of[0].dim.slice(); // sayfa ortadan açılırsa ilk kare de geçiş olabilir
const trayMat={c:conv('#33383d'),m:.55,r:.5,v:0},stdBase=slots[1].find(p=>p.wv==='std');
const batC=canvas(512,496);function drawBat(){const c=batC.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,512,496);c.translate(256,248);c.rotate(H);tx(c,'GÖKHAN PİL',0,-70,'700 64px'+sc,'#d9dde2','center');tx(c,'Li-Po, şarj edilebilir',0,-14,'500 30px'+sa,'#9da3ab','center');c.strokeStyle='#6d737b';c.lineWidth=3;c.strokeRect(-190,30,380,92);tx(c,'Ezmeyin, delmeyin, ateşe atmayın',0,86,'500 22px'+sa,'#9da3ab','center')}drawBat();
const T_bat=texOf(batC);const batM=new T.Mesh(quad,new T.MeshStandardMaterial({map:T_bat,transparent:true,roughness:.6}));batM.matrixAutoUpdate=false;batM.frustumCulled=false;batM.visible=false;W.add(batM);
const pose=()=>({m:{position:new T.Vector3(),quaternion:new T.Quaternion()},d:[1,1,1]}),chipP=pose(),pcbP=pose(),bodyP=pose(),bd=new T.Matrix4(),bm=new T.Matrix4(),wm=new T.Matrix4(),pA=new T.Vector3(),dA=new T.Vector3(),dB=new T.Vector3();
chipP.d=[35.6,7.4,3.4];pcbP.d=[84,60,1.6];bodyP.d=[165.8,76.7,8.4];
function shape(P,d){P.d=d;const k=d.map(x=>x.toFixed(3)).join();if(P.dk===k)return;P.dk=k;const g=P.m.geometry.attributes;slab(...d,20,8,g.position.array,g.normal.array);g.position.needsUpdate=g.normal.needsUpdate=true}
function setPlate(P,d,z,mat){shape(P,d);P.m.position.set(0,0,z).applyMatrix4(hub);P.m.quaternion.setFromRotationMatrix(hub);const m=P.m.material;m.color.copy(mat.c);m.metalness=mat.m;m.roughness=mat.r;m.clearcoat=Math.max(.002,mat.v);m.envMapIntensity=1}
function build(q){ /* q: 0 kart, 1 telefon */
 const F=plates.frame,Gp=plates.glass,A=F.of[0],P1=F.of[1],g1=Gp.of[1],turn=seg(q,.1,.45),k=seg(q,.32,.54),down=seg(q,.86,1),shut=q>.88;
 qq.copy(A.q).slerp(P1.q,turn);pA.set(14,0,0).applyQuaternion(P1.q).add(P1.pos);v.copy(A.pos).lerp(pA,turn);v.y+=Math.sin(PI*turn)*7;v.lerp(P1.pos,down);hub.compose(v,qq,one);
 const L=mix(84,165.8,k),Wd=mix(60,76.7,k),rx=L/165.8,ry=Wd/76.7;
 F.m.visible=k>0;if(shut)setPlate(F,P1.dim.slice(),0,P1.mat);else if(k>0)setPlate(F,[L-.6,Wd-.6,2.8,mix(3.4,10.2,k),.8],-2.75,trayMat);
 /* cam: sağdan kayar, düzleşir, yerine basar */
 const far=wide?185:122,gs=seg(q,.62,.82),gp=seg(q,.78,.88);Gp.m.visible=gs>0;if(gs>0){setPlate(Gp,g1.dim.slice(),0,g1.mat);bm.makeRotationX(-.55*(1-gs)).setPosition(0,-far*(1-gs),4.35+20*(1-gp));wm.multiplyMatrices(hub,bm).decompose(Gp.m.position,Gp.m.quaternion,w)}
 /* kart: kasada üst yarıya yerleşir, yüksek parçalar camın altına sığacak kadar alçalır */
 const low=mix(1,.3,seg(q,.42,.64));bd.makeScale(1,1,low).setPosition(34*k,0,-.6*k);
 const pull=Math.pow(clamp(q/.2),1.6),foot=seg(q,.08,.3);
 for(const p of slots[0]){if(!p.mesh)continue;const M=p.mesh.matrix;let on1=!shut;
  if(p.wv==='cable'){on1=pull<1;p.mesh.geometry.setDrawRange(Math.floor(pull*110)*54,1e6);M.compose(p.pos,p.q,p.h)}
  else if(p.wv==='plug'){on1=pull<.97;const u=Math.min(pull,.999);dA.copy(p.path.getTangentAt(0));dB.copy(p.path.getTangentAt(u));bm.makeRotationFromQuaternion(qq.setFromUnitVectors(dA,dB)).setPosition(p.path.getPointAt(u));dA.copy(p.path.getPointAt(0)).negate();wm.makeTranslation(dA.x,dA.y,dA.z);M.compose(p.pos,p.q,p.h).premultiply(wm).premultiply(bm)}
  else if(p.wv==='foot'){on1=foot<1;bm.makeScale(1,1-.75*foot,1).setPosition(-p.pos.x*.6*foot,0,0);M.compose(p.pos,p.q,p.h).premultiply(bm)}
  else{if(p.zr<-1&&k>0)on1=false;if(on1)M.copy(hub).multiply(bd).multiply(p.rel);if(p.chip)wm.copy(M).decompose(chipP.m.position,chipP.m.quaternion,w)}
  p.mesh.visible=on1}
 /* telefonun parçaları */
 const bs=seg(q,.46,.66),bp=seg(q,.62,.72),base=seg(q,.1,.36),up=seg(q,.34,.6);
 for(const p of slots[1]){if(!p.mesh)continue;const M=p.mesh.matrix;let on1;
  if(p.wv){on1=base>0;p===stdBase?bm.makeScale(mix(.45,1,base),1,mix(.45,1,base)):bm.makeScale(1,Math.max(.001,up),1);if(p!==stdBase)on1=up>0;M.compose(p.pos,p.q,p.h).premultiply(bm)}
  else if(p.bat){on1=bs>0&&!shut;bm.makeTranslation(0,-far*(1-bs),15*(1-bp));M.copy(hub).multiply(bm).multiply(p.rel)}
  else{on1=p.ring?k>0&&!shut:p.late||p.zr<-4.4?shut:k>0;bm.makeScale(rx,ry,1);M.copy(hub).multiply(bm).multiply(p.rel)}
  p.mesh.visible=on1}
 batM.visible=bs>0&&!shut;bm.makeTranslation(-49,-far*(1-bs),2.68+15*(1-bp)).scale(w.set(58,56,1));batM.matrix.copy(hub).multiply(bm);
 pcbP.m.quaternion.setFromRotationMatrix(hub);pcbP.m.position.set(34*k,0,-.6*k).applyMatrix4(hub);bodyP.m.quaternion.copy(pcbP.m.quaternion);bodyP.m.position.setFromMatrixPosition(hub);return{shut,k,gs}}
let bent=false;
/* ================= Robotu sürmek: teker, kol ve kola kutusu ================= */
let posed=false,armDirty=false;const RB={x:0,z:0,h:0,v:0,w:0,rl:0,rr:0,t:0,job:null,q:[],stop:0,keys:{f:0,b:0,l:0,r:0}},ITEM={can:{z:96,gy:142,gr:100,dx:0,fall:109},elma:{z:-24,gy:90,gr:129,dx:-62,fall:112},bardak:{z:236,gy:117,gr:112,dx:62,fall:110}},HOME=[66,243,-27.2,-26.8,0,0],arm=[...HOME],rad=PI/180;
const of2={f:plates.frame.of[2],g:plates.glass.of[2]},base2={fp:of2.f.pos.clone(),fq:of2.f.q.clone(),gp:of2.g.pos.clone(),gq:of2.g.q.clone()},hub0=new T.Matrix4().compose(of2.f.pos,of2.f.q,one),hub0i=hub0.clone().invert(),Dm=new T.Matrix4(),Di=new T.Matrix4(),poseM={},mk=()=>new T.Matrix4();for(const k of['T','1','2','3','4','5','w0','w1','w2','w3','can','elma','bardak'])poseM[k]=mk();for(const k in ITEM)Object.assign(ITEM[k],{k,st:'yer',inn:mk(),hold:mk(),drop:mk(),f:0});
const piv=(ax,ay,bx,by,a)=>mk().makeTranslation(bx,by,0).multiply(mk().makeRotationZ(a)).multiply(mk().makeTranslation(-ax,-ay,0)),L1=Math.hypot(134,14),L2=Math.hypot(128,42),L3=Math.hypot(72,37),A1=Math.atan2(14,-134),A2=Math.atan2(42,128),A3=Math.atan2(-37,72),A4=-26.8*rad;
function armPose(){const[gx,gy,b3,b4,yaw,open]=arm,q3=b3*rad,wx=gx-L3*Math.cos(q3),wy=gy-L3*Math.sin(q3),dx=wx,dy=wy-224,d=clamp(Math.hypot(dx,dy),4,L1+L2-.5),b1=Math.atan2(dy,dx)+Math.acos(clamp((L1*L1+d*d-L2*L2)/(2*L1*d),-1,1)),ex=L1*Math.cos(b1),ey=224+L1*Math.sin(b1),b2=Math.atan2(wy-ey,wx-ex);
 const Y=mk().makeTranslation(0,0,98).multiply(mk().makeRotationY(yaw*rad)).multiply(mk().makeTranslation(0,0,-98)),set=(k,m)=>poseM[k].copy(Y).multiply(m);
 set('T',mk());set('1',piv(0,224,0,224,b1-A1));set('2',piv(-134,238,ex,ey,b2-A2));set('3',piv(-6,280,wx,wy,q3-A3));const g4=piv(66,243,gx,gy,b4*rad-A4);set('4',g4);set('5',g4.clone().multiply(piv(66,243,66,243,open*rad)))}
function robotPose(){Dm.makeRotationY(RB.h).setPosition(RB.x,0,RB.z);Di.copy(Dm).invert();armPose();
 for(let k=0;k<4;k++){const sx=k%2?-129:129,z=k<2?108:-122;poseM['w'+k].makeTranslation(sx,65,z).multiply(mk().makeRotationX(k%2?RB.rr:RB.rl)).multiply(mk().makeTranslation(-sx,-65,-z))}
 for(const k in ITEM){const it=ITEM[k],C=poseM[k];if(it.st==='yer')C.copy(Di);else if(it.st==='el')C.copy(poseM['4']).multiply(it.hold);else C.copy(it.inn);if(RB.pop<1)C.multiply(mk().makeTranslation(262,0,it.z)).multiply(mk().makeScale(RB.pop,RB.pop,RB.pop)).multiply(mk().makeTranslation(-262,0,-it.z))}
 for(const p of G)if(p.g){(p.pose=p.pose||mk()).copy(hub0i).multiply(poseM[p.g]).multiply(hub0)}
 of2.f.pos.copy(base2.fp).applyMatrix4(Dm);of2.g.pos.copy(base2.gp).applyMatrix4(Dm);qq.setFromRotationMatrix(Dm);of2.f.q.copy(qq).multiply(base2.fq);of2.g.q.copy(qq).multiply(base2.gq);posed=true}
RB.pop=1;
/* kameranın gördüğü alan: robotu sürerken yerde belirir, içine giren eşyayı haber verir */
const GOR=430,ACI=.56,fanG=new T.CircleGeometry(GOR,48,-H-ACI,ACI*2),fanM=new T.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{o:{value:0},c:{value:new T.Color(1,.74,.32)}},vertexShader:'varying vec2 p;void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float o;uniform vec3 c;varying vec2 p;void main(){float d=length(p)/430.,a=abs(atan(p.x,-p.y))/.56,w=fwidth(d)*1.6,yay=0.;for(int i=1;i<4;i++)yay=max(yay,1.-smoothstep(w*.6,w*1.6,abs(d-float(i)*.32)));float ke=smoothstep(1.,.93,a),k=(.5*(1.-d)+.62*yay*(1.-.5*d)+.45*smoothstep(.93,.985,a)*(1.-d))*ke*smoothstep(1.,.9,d);gl_FragColor=vec4(c,k*o);}'}),fan=new T.Mesh(fanG,fanM);fanM.extensions={derivatives:true};fan.matrixAutoUpdate=false;fan.frustumCulled=false;fan.visible=false;fan.renderOrder=1;W.add(fan);const fan0=new T.Matrix4().makeTranslation(0,1.4,150).multiply(new T.Matrix4().makeRotationX(-H));
let gordu='';function bakis(j){const o=who===4&&j===2&&!moving?zq:0;fan.visible=o>.01;let k='',cm=0;if(fan.visible){Dm.makeRotationY(RB.h).setPosition(RB.x,0,RB.z);fan.matrix.multiplyMatrices(Dm,fan0);let en=1e9;for(const n in ITEM)if(ITEM[n].st==='yer'){const dx=262-RB.x,dz=ITEM[n].z-RB.z,x=dx*Math.cos(RB.h)-dz*Math.sin(RB.h),z=dx*Math.sin(RB.h)+dz*Math.cos(RB.h)-150,d=Math.hypot(x,z);if(d<GOR&&z>0&&Math.abs(Math.atan2(x,z))<ACI&&d<en){en=d;k=n;cm=Math.round(d/10)}}fanM.uniforms.o.value=o;fanM.uniforms.c.value.setRGB(...(k?[.36,.95,.6]:[1,.74,.32]))}
 const a=k+cm+(o>.5);if(a!==gordu){gordu=a;onAux(4,'gor',o>.5?[k,cm]:null)}}
function robotReset(){Object.assign(RB,{x:0,z:0,h:0,v:0,w:0,rl:0,rr:0,job:null,q:[],stop:0,pop:1});for(const k in ITEM)ITEM[k].st='yer';HOME.forEach((q,i)=>arm[i]=q);robotPose();of2.f.pos.copy(base2.fp);of2.f.q.copy(base2.fq);of2.g.pos.copy(base2.gp);of2.g.q.copy(base2.gq);posed=false}
/* [süre ms, hedef kol pozu, varınca olacak iş] */
const PLAN=it=>[[600,[140,325,10,-45,0,70]],[650,[236,235,-60,-90,0,75]],[560,[236,it.gy,-75,-90,0,75]],[340,[236,it.gy,-75,-90,0,47],'tut'],[760,[150,325,0,-45,0,47]],[820,[it.gr,335,30,0,90,47]],[400,[it.gr,288,20,0,90,47]],[280,[it.gr,288,20,0,90,74],'birak'],[340,[it.gr,335,30,0,90,74]],[820,[120,325,10,-20,20,20]],[520,HOME,'bitti']];
const wrapA=a=>Math.atan2(Math.sin(a),Math.cos(a));
const leftOver=()=>Object.keys(ITEM).filter(k=>ITEM[k].st==='yer');
function nextJob(){const k=RB.q.shift();RB.job={go:1,home:0,it:ITEM[k],z:ITEM[k].z-96};onAux(4,'ariyor',k)}
function fetchCan(k){if(aux!==4||RB.job&&RB.job.home!==1)return;RB.keys.f=RB.keys.b=RB.keys.l=RB.keys.r=0;RB.v=RB.w=0;const left=leftOver();if(!left.length){RB.job={go:1,home:2};onAux(4,'geri');return}RB.q=k&&ITEM[k].st==='yer'?[k]:k?[]:left;if(RB.q.length)nextJob()}
function roll(ds,dh){RB.rl+=(ds-dh*129)/65;RB.rr+=(ds+dh*129)/65}
function driveTick(dt){const J=RB.job,K=RB.keys;let ch=false;
 if(J&&'re'in J){J.re+=dt;if(J.re<220)RB.pop=Math.max(.001,1-J.re/220);else{for(const k in ITEM)ITEM[k].st='yer';RB.pop=Math.min(1,.001+(J.re-220)/260);if(RB.pop>=1){RB.job=null;onAux(4,'hazir')}}ch=true}
 else if(J&&J.go){const gz=J.z||0,d=Math.hypot(RB.x,RB.z-gz);let want=0,ds=0;if(d>2.5){const dir=Math.atan2(-RB.x,gz-RB.z),fw=Math.abs(wrapA(dir-RB.h))<=PI/2;want=wrapA((fw?dir:dir+PI)-RB.h);if(Math.abs(want)<.05){ds=Math.min(d,dt*.24)*(fw?1:-1);RB.x+=Math.sin(RB.h)*ds;RB.z+=Math.cos(RB.h)*ds}}else{RB.x=0;RB.z=gz;want=wrapA(-RB.h);if(Math.abs(want)<.004){RB.h=0;RB.job=J.home===2?{re:0}:J.home?null:{k:0,t:0,it:J.it,plan:PLAN(J.it),from:[...arm]}}}
  const dh=clamp(want,-dt*.0021,dt*.0021);RB.h+=dh;roll(ds,dh);ch=true}
 else if(J){const it=J.it,s1=J.plan[J.k];J.t+=dt/s1[0];const q=ease(clamp(J.t));for(let i=0;i<6;i++)arm[i]=mix(J.from[i],s1[1][i],q);
  if(it.st==='dus'){it.f=Math.min(1,it.f+dt/230);it.inn.copy(mk().makeTranslation(it.dx*it.f,-it.fall*it.f*it.f,0)).multiply(it.drop);if(it.f>=1)it.st='hazne'}
  if(J.t>=1){if(s1[2]==='tut'){armPose();it.hold.copy(poseM['4']).invert().multiply(Di);it.st='el';onAux(4,'tuttu',it.k)}if(s1[2]==='birak'){armPose();it.drop.copy(poseM['4']).multiply(it.hold);it.inn.copy(it.drop);it.st='dus';it.f=0}if(s1[2]==='bitti'){RB.job=null;if(RB.q.length)nextJob();else onAux(4,'bitti',leftOver().length)}else{J.k++;J.t=0;J.from=[...arm]}}ch=true}
 else{RB.stop=Math.max(0,RB.stop-dt);const tv=RB.stop?0:(K.f-K.b)*.27,tw=RB.stop?0:(K.l-K.r)*.0019;RB.v=mix(RB.v,tv,1-Math.exp(-dt/110));RB.w=mix(RB.w,tw,1-Math.exp(-dt/90));if(Math.abs(RB.v)<.002&&!tv)RB.v=0;if(Math.abs(RB.w)<.00002&&!tw)RB.w=0;
  if(RB.v||RB.w){const ds=RB.v*dt,dh=RB.w*dt,h=wrapA(RB.h+dh),x=RB.x+Math.sin(h)*ds,z=RB.z+Math.cos(h)*ds,out=(x,z)=>{const a=x*.825-z*.565,b=x*.565+z*.825;return Math.max(0,a-62,-105-a)+Math.max(0,b-125,-190-b)};let hit=out(x,z)>out(RB.x,RB.z)+1e-6;let bump=false;for(const k in ITEM)if(ITEM[k].st==='yer'){const X=262,Z=ITEM[k].z,lx=(X-x)*Math.cos(h)-(Z-z)*Math.sin(h),lz=(X-x)*Math.sin(h)+(Z-z)*Math.cos(h),l0=(X-RB.x)*Math.cos(RB.h)-(Z-RB.z)*Math.sin(RB.h),l1=(X-RB.x)*Math.sin(RB.h)+(Z-RB.z)*Math.cos(RB.h),in1=(a,b)=>Math.abs(a)<194&&Math.abs(b)<222;if(in1(lx,lz)&&(!in1(l0,l1)||Math.hypot(lx,lz)<Math.hypot(l0,l1)))bump=true}
   if(bump){RB.v=RB.stop?0:-Math.sign(RB.v)*.2;RB.w=RB.stop?0:-Math.sign(RB.w)*.0012;if(!RB.stop){RB.stop=420;onAux(4,'engel')}}else if(hit){RB.v=RB.w=0}else{RB.x=x;RB.z=z;RB.h=h;roll(ds,dh)}ch=true}}
 if(ch){robotPose();armDirty=true}return ch}
/* Sahne parçalarını gerçek yerlerinde taşıyan geçişler: hiçbir şey büyüyüp küçülmez, eriyip başka şeye dönmez */
const X1=new T.Matrix4(),X2=new T.Matrix4(),X3=new T.Matrix4(),X4=new T.Matrix4(),H1=new T.Matrix4(),mixMat={c:new T.Color(),m:0,r:0,v:0},put3=(p,X,on1)=>{if(p.mesh&&(p.mesh.visible=on1))p.mesh.matrix.compose(p.pos,p.q,p.h).premultiply(X)};
const lerpMat=(a,b,e)=>{mixMat.c.copy(a.c).lerp(b.c,e);mixMat.m=mix(a.m,b.m,e);mixMat.r=mix(a.r,b.r,e);mixMat.v=mix(a.v,b.v,e);return mixMat};
/* robot giderken yüzündeki telefon da onunla gider */
const gFace=new T.Mesh(quad,new T.MeshBasicMaterial({map:T_face,alphaMap:A_ph,transparent:true,toneMapped:false}));gFace.matrixAutoUpdate=false;gFace.frustumCulled=false;gFace.visible=false;W.add(gFace);
const gBody=G.filter(p=>p.ghost),SAG=[Math.cos(.5),-Math.sin(.5)];
/* robotun geliş yolu: sağ arkadan yay çizer; len = sahnedeki yerine kalan yol */
const trail=len=>{let x=0,z=0,h=0;const n=Math.ceil(len/40),d=n?len/n:0;for(let i=0;i<n;i++){const L=(i+.5)*d;h=-1.25*ease(clamp(L/1500));x-=Math.sin(h)*d;z-=Math.cos(h)*d}h=-1.25*ease(clamp(len/1500));return[x,z,h]};
function robotAt(len,k){const[tx1,tz1,th]=trail(len);X1.makeTranslation(RB.x*k+tx1,0,RB.z*k+tz1).multiply(M4.makeRotationY(RB.h*k+th));const rl=-len/65;
 for(const p of slots[2]){if(!p.mesh||p.ghost)continue;const it=ITEM[p.g];if(it){X2.identity();if(it.st!=='yer')X2.copy(X1).multiply(it.inn);put3(p,X2,true);continue}
  X2.copy(X1);if(p.g&&p.g[0]==='w'){const n=+p.g[1],sx=n%2?-129:129,zz=n<2?108:-122;X2.multiply(M4.makeTranslation(sx,65,zz)).multiply(M4.makeRotationX(rl+(n%2?RB.rr:RB.rl))).multiply(M4.makeTranslation(-sx,-65,-zz))}else if(p.g)X2.multiply(poseM[p.g]);put3(p,X2,true)}}
const at3d=(X,o)=>H1.compose(o.pos,o.q,one).premultiply(X);
function plateAt(P,X,o,mat){at3d(X,o);hub.copy(H1);setPlate(P,o.dim.slice(),0,mat||o.mat)}
const lidX=(X,c)=>X4.copy(X).multiply(M4.makeTranslation(0,23+4.6*(1-c),-88)).multiply(M4.makeRotationX(1.87*(1-c))).multiply(M4.makeTranslation(0,-23,88));
/* laptop: konumu, kapağının açıklığı ve yanındaki eşyaların sağa kayması */
function laptopAt(z,c,side,lit,on){X1.makeTranslation(0,0,z);X3.makeTranslation(SAG[0]*side,0,SAG[1]*side);lidX(X1,c);for(const p of slots[3])put3(p,p.lid?X4:p.spk||p.mug?X3:X1,true);
 plateAt(plates.glass,X4,plates.glass.of[3]);plateAt(plates.frame,X4,plates.frame.of[3]);on(back3,plates.frame,1,.98,1.03);
 at3d(X1,plates.frame.of[3]);X2.copy(H1);at3d(X3,plates.frame.of[3]);for(const q of[padMark,keyMark,...lights4]){const sp=q===lights4[lights4.length-1],l=lights4.includes(q);q.m.visible=!l||sp||lit>.01;if(l&&!sp)q.m.material.opacity=q.o0*lit;q.m.matrix.copy(sp?H1:X2).multiply(q.rel)}}
function screenMap(n,br,on){on(shot,plates.glass,1,n===3?.99:.989);if(shotM.emissiveMap!==shots[n]){const first=!shotM.emissiveMap;shotM.emissiveMap=shots[n];shotM.alphaMap=n===3?A_pc:A_ph;if(first)shotM.needsUpdate=true}shotM.emissiveIntensity=br}
/* telefon -> robot: robot sürerek gelir, telefon yüzüne takılır, uyanır */
const hov=new T.Vector3(),s2=new T.Vector3(),g2l=new T.Vector3();
function build12(q,on){const F=plates.frame,Gp=plates.glass,P1=F.of[1],g1=Gp.of[1],S2=F.of[2],turn=seg(q,.05,.6),dock=seg(q,.72,.86),foot=seg(q,.08,.28);robotAt(2300*Math.pow(1-clamp((q-.05)/.69),2.2),0);
 s2.copy(base2.fp);hov.set(46,26,84).applyQuaternion(base2.fq).add(s2);v.copy(P1.pos).lerp(hov,turn);v.y+=Math.sin(PI*turn)*46;v.lerp(s2,dock);qq.copy(P1.q).slerp(base2.fq,turn);hub.compose(v,qq,one);X2.copy(hub);
 const d=P1.dim.map((x,n)=>mix(x,S2.dim[n],dock));setPlate(F,d,0,lerpMat(P1.mat,S2.mat,dock));g2l.copy(base2.gp).sub(base2.fp).applyQuaternion(qv4.copy(base2.fq).invert());pA.set(0,0,4.35).lerp(g2l,dock);
 setPlate(Gp,g1.dim.map((x,n)=>mix(x,Gp.of[2].dim[n],dock)),0,g1.mat);Gp.m.position.copy(pA).applyMatrix4(X2);
 for(const p of slots[1]){if(!p.mesh||p.clone)continue;if(p.wv){bm.makeScale(1-.6*foot,Math.max(.001,1-foot),1-.6*foot);p.mesh.visible=foot<1;p.mesh.matrix.compose(p.pos,p.q,p.h).premultiply(bm)}else if(p.mesh.visible=dock<.98)p.mesh.matrix.copy(X2).multiply(p.rel)}
 on(back1,F,dock<.98?1:0,.96,1.08);screenMap(q<.5?1:2,q<.5?1-seg(q,.3,.42):seg(q,.86,.97),on)}
/* robot -> laptop: robot geri çekilir, laptop masaya itilir, kapağı açılır */
function build23(q,on){const away=seg(q,.02,.6),side=760*seg(q,.02,.42);robotAt(2300*away*(.35+.65*away),1-seg(q,0,.25));for(const p of slots[2])if(p.mesh&&ITEM[p.g]&&ITEM[p.g].st==='yer')put3(p,X2.makeTranslation(SAG[0]*side,0,SAG[1]*side),side<750);
 const X=mk().copy(X1);for(const p of gBody)put3(p,X,true);w.set(Gp2.dim[0]*.989,Gp2.dim[1]*.989,1);gFace.visible=true;gFace.matrix.compose(v.set(0,0,.55).applyQuaternion(base2.gq).add(base2.gp),base2.gq,w).premultiply(X);gFace.material.color.setScalar(1-seg(q,.3,.5));
 laptopAt(1250*(1-seg(q,.1,.58)),seg(q,.54,.82),760*(1-seg(q,.36,.78)),seg(q,.66,.86),on);screenMap(3,seg(q,.8,.95),on)}
/* laptop -> kart: kapak kapanır, laptop çekilir, kart ayaklarının üstünde kayarak gelir, kabloları takılır */
function build30(q,on){if(q<.35){const c=1-seg(q,.01,.17);laptopAt(1250*seg(q,.06,.34),c,760*seg(q,.03,.34),c*c,on);screenMap(3,1-seg(q,.02,.12),on)}
 const off=400*(1-seg(q,.24,.68)),X=mk().makeTranslation(.94*off,0,.34*off),late=q>=.35;for(const p of slots[0]){if(!p.mesh)continue;if(p.wv==='cable'||p.wv==='plug')continue;put3(p,X,q>.3&&(late?!p.clone:true))}cables(1-clamp((q-.68)/.28));
 if(late){plateAt(plates.glass,X,plates.glass.of[0]);plateAt(plates.frame,X,plates.frame.of[0]);on(print,plates.frame,1,1);on(mark,plates.glass,1,.97);on(back0,plates.frame,1,1,1.04);shot.visible=false}}
function cables(u){const pull=Math.pow(clamp(u),1.6);for(const p of slots[0]){const M=p.mesh&&p.mesh.matrix;if(p.wv==='cable'){p.mesh.visible=pull<1;p.mesh.geometry.setDrawRange(Math.floor(pull*110)*54,1e6);M.compose(p.pos,p.q,p.h)}else if(p.wv==='plug'){p.mesh.visible=pull<.97;const k=Math.min(pull,.999);dA.copy(p.path.getTangentAt(0));dB.copy(p.path.getTangentAt(k));bm.makeRotationFromQuaternion(qq.setFromUnitVectors(dA,dB)).setPosition(p.path.getPointAt(k));dA.copy(p.path.getPointAt(0)).negate();wm.makeTranslation(dA.x,dA.y,dA.z);M.compose(p.pos,p.q,p.h).premultiply(wm).premultiply(bm)}}}
const Gp2=plates.glass.of[2],qv4=new T.Quaternion();for(const q of lights4)q.o0=q.m.material.opacity;
let staged=false;
let jump=0; // durak atlanınca: eski nesne kenardan çıkar, yenisi sağdan gelir
function morph(i,j,t){
 jump=0;if(i!==j&&!tur(i,j)&&t>0&&t<1){const n=t<.5?i:j,k=t<.5?(wide?1:-1)*Math.pow(t*2,2):Math.pow(2-t*2,2.4),V=view[n];morph(n,n,1);jump=k*(wide?V.w*4.6:V.w*2.7);return}
 const kind=tur(i,j),pair=i+j===1&&t>0&&t<1;if(kind&&!(t>0&&t<1))i=j=t>=1?j:i;
 if(staged&&i===j){staged=false;lights4.forEach(q=>{q.m.material.opacity=q.o0})}gFace.visible=false;
 for(const l of slots)for(const p of l)if(p.mesh)p.mesh.visible=false;
 batM.visible=false;plates.frame.m.visible=plates.glass.m.visible=true;if(bent&&!pair&&tur(i,j)!=='d')for(const p of slots[0])if(p.wv==='cable')p.mesh.geometry.setDrawRange(0,Infinity);bent=pair||tur(i,j)==='d';
 const e=pace(i,j,t);
 const on=(m,P,o,s,rearSide)=>{m.visible=o>.004;m.material.opacity=o;w.set(P.d[0]*s,P.d[1]*s,1);v.copy(Z).applyQuaternion(P.m.quaternion).multiplyScalar(P.d[2]/2+Math.max(.06,P.d[0]*.0004)).multiplyScalar(rearSide?-rearSide:1).add(P.m.position);m.matrix.compose(v,rearSide?qq.copy(P.m.quaternion).multiply(flip):P.m.quaternion,w)};
 if(i!==j&&!pair&&tur(i,j)){staged=true;const k=tur(i,j);for(const m of[print,mark,back0,back1,back3,shot])m.visible=false;for(const q of[padMark,keyMark,...glow,...lights4])q.m.visible=false;ledShow(false);
  if(k==='b')build12(i===1?t:1-t,on);else if(k==='c')build23(i===2?t:1-t,on);else build30(i===3?t:1-t,on);return}
 if(!pair)for(const r in plates){const P=plates[r],a=P.of[i],b=P.of[j],d=a.dim.map((x,n)=>x*Math.pow(b.dim[n]/x,e));shape(P,d);
  P.m.position.copy(a.pos).lerp(b.pos,e);P.m.quaternion.copy(a.q).slerp(b.q,e);const m=P.m.material;m.color.copy(a.mat.c).lerp(b.mat.c,e);m.metalness=mix(a.mat.m,b.mat.m,e);m.roughness=mix(a.mat.r,b.mat.r,e);m.clearcoat=Math.max(.002,mix(a.mat.v,b.mat.v,e));m.envMapIntensity=1-(i===j?0:(r==='glass'?.7:.45)*Math.sin(t*PI)**.6);P.d=d}
 /* ekran, gövdenin ön yüzünden hiç kopmasın */
 if(i!==j&&!pair){const f=plates.frame,g=plates.glass,off=l=>{const F=plates.frame.of[l],Gl=plates.glass.of[l];return v.copy(Gl.pos).sub(F.pos).applyQuaternion(qq.copy(F.q).invert()).clone()};
  const o=off(i).lerp(off(j),e);o.z=mix(off(i).z-plates.frame.of[i].dim[2]/2,off(j).z-plates.frame.of[j].dim[2]/2,e)+f.d[2]/2;g.m.position.copy(o.applyQuaternion(f.m.quaternion).add(f.m.position));g.m.quaternion.copy(f.m.quaternion)}
 if(!pair)hub.compose(plates.frame.m.position,plates.frame.m.quaternion,one);
 const uq=pair?build(i===0?t:1-t):0;
 if(pair){}else if(i===j){for(const p of slots[i])if(p.mesh&&!p.clone)place(p,1,0)}
 else{for(const p of slots[i])if(p.mesh&&!p.clone)place(p,1-ease(clamp((t-(1-p.d)*.06)/.6)),ease(clamp(t/.45)),i===0,behind[i]);
  for(const p of slots[j])if(p.mesh&&!p.clone)place(p,ease(clamp((t-.2-p.d*.06)/.68)),1-ease(clamp((t-.52)/.42)),j===0,behind[j])}
 if(j===3&&(i===3||t>=1)&&who===5&&zq>0)for(const p of C)if(p.mug)p.mesh.matrix.premultiply(M4.makeTranslation(190*zq,0,85*zq));
 ledShow(j===0&&(i===0||t>=1));
 /* baskılar ve ekran */
 if(pair){const q=i===0?t:1-t;on(print,pcbP,uq.shut?0:1,1);on(mark,chipP,uq.shut?0:1,.97);on(back0,pcbP,uq.k>0?0:1,1,1.04);on(back1,bodyP,uq.shut?1:0,.96,1.08);back3.visible=false;for(const k of[padMark,keyMark,...glow,...lights4])k.m.visible=false;
  on(shot,plates.glass,uq.gs>0?1:0,.989);if(shotM.emissiveMap!==shots[1]){const first=!shotM.emissiveMap;shotM.emissiveMap=shots[1];shotM.alphaMap=A_ph;if(first)shotM.needsUpdate=true}shotM.emissiveIntensity=seg(q,.88,.985);return}
 const a0=(i===0?1-ease(clamp((t-.1)/.55)):0)+(j===0?ease(clamp((t-.5)/.42)):0),b0=i===j?(i===0?1:0):a0;on(print,plates.frame,b0,1);on(mark,plates.glass,b0*b0*b0,.97);on(back0,plates.frame,b0,1,1.04);on(back1,plates.frame,i===j?(i===1?1:0):(i===1?1-clamp(t/.2):0)+(j===1?clamp((t-.85)/.15):0),.96,1.08);
 on(back3,plates.frame,i===j?(i===3?1:0):(i===3?1-clamp(t/.2):0)+(j===3?clamp((t-.85)/.15):0),.98,1.03);
 {const g=i===j?(i===3?1:0):j===3?ease(clamp((t-.24)/.68)):i===3?1-ease(clamp((t-.04)/.6)):0;for(const q of[padMark,keyMark,...glow,...lights4]){q.m.visible=g>.5&&(!glow.includes(q)||q.m.material.opacity>.01);grow.makeScale(g,g,g).setPosition(0,0,-150*(1-g));q.m.matrix.copy(hub).multiply(grow).multiply(q.rel)}}
 const from=i===0?0:1-ease(clamp(t/.34)),to=j===0?0:ease(clamp((t-.5)/.4)),n=i===j?j:t<.5?i:j,br=i===j?(j?1:0):t<.5?from:to;
 on(shot,plates.glass,n?br:0,n===3?.99:.989);if(n){if(shotM.emissiveMap!==shots[n]){const first=!shotM.emissiveMap;shotM.emissiveMap=shots[n];shotM.alphaMap=n===3?A_pc:A_ph;if(first)shotM.needsUpdate=true}shotM.emissiveIntensity=br}}
let slow=0,busy=0,lastT=0,ratio=0,tick=-1,spin=0,vel=0,tilt=0,from=0,fromTilt=0,moving=false,drag=null,sway=-1,at=0,turned=false,shake=0;
const lines=document.querySelector('#lines'),boxes=[...document.querySelectorAll('.tag')],hint=document.querySelector('#hint');let shown=[];
function label(l,rest){if(zoom>0)rest=false; // yalnızca kameraya bakan yüzün detayları görünür
 hint.classList.toggle('on',rest&&!turned&&l===0);let list=[];
 if(rest&&(turned||l>0))for(const g of tags[l]){if(!turned&&g.t!=='Touchpad'&&g.t!=='Uygulamalarım'&&g.t!=='Yüzü bir telefon'&&g.t!=='Ekran')continue;v.copy(g.p).applyMatrix4(W.matrixWorld);w.copy(g.n).transformDirection(W.matrixWorld);const f=w.dot(qv.copy(cam.position).sub(v).normalize());if(f<.45)continue;v.project(cam);list.push({g,f:f+(shown.includes(g)?.14:0),x:(v.x+1)/2*vw,y:(1-v.y)/2*vh})}
 list.sort((a,b)=>b.f-a.f);list=list.slice(0,2).sort((a,b)=>a.y-b.y);shown=list.map(q=>q.g);let d='';
 const L=wide?vw*.5+10:16,Rt=vw-(wide?40:16),yt=wide?vh*.1:64,yb=wide?vh*.93:vh*.6+14;
 boxes.forEach((b,n)=>{const q=list.length===1?(n===(list[0].y<vh*(wide?.49:.34)?0:1)?list[0]:null):list[n];b.classList.toggle('on',!!q);if(!q)return;if(b.g!==q.g){b.g=q.g;b.firstChild.textContent=L10(q.g.t);b.lastChild.textContent=L10(q.g.d);b.wd=b.offsetWidth;b.ht=b.offsetHeight}
  const x=clamp(q.x-b.wd/2,L,Rt-b.wd),y=n?yb-b.ht:yt;b.style.transform=`translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`;const ax=clamp(q.x,x+8,x+b.wd-8),ay=n?y-3:y+b.ht+3;d+=`<path d="M${ax.toFixed(1)} ${ay.toFixed(1)}L${q.x.toFixed(1)} ${q.y.toFixed(1)}"/><circle cx="${q.x.toFixed(1)}" cy="${q.y.toFixed(1)}" r="4.5"/>`});lines.innerHTML=d}
const qv=new T.Vector3(),pad=document.querySelector('#turn');
pad.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:e.clientY,x0:e.clientX,y0:e.clientY,far:false,t0:e.timeStamp,t:e.timeStamp,id:e.pointerId};vel=0;sway=-9;try{pad.setPointerCapture(e.pointerId)}catch{}});
pad.addEventListener('pointermove',e=>{if(!drag||e.pointerId!==drag.id||moving)return;if(phone.open()||faceNear||pcNear||aux===5){if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)>10)drag.far=true;return}const dx=e.clientX-drag.x,dy=e.clientY-drag.y,dt=Math.max(8,e.timeStamp-drag.t),k=3.6/Math.min(vw,620);if(!drag.far){if(Math.hypot(e.clientX-drag.x0,e.clientY-drag.y0)<6)return;drag.far=true;drag.x=e.clientX;drag.y=e.clientY;return}turned=true;spin+=dx*k;vel=mix(vel,dx*k/dt,.5);if(e.pointerType==='mouse')tilt=clamp(tilt+dy*.003,-.18,.45);drag.x=e.clientX;drag.y=e.clientY;drag.t=e.timeStamp;dirty=true});
const ray=new T.Raycaster(),inv=new T.Matrix4(),ndc=new T.Vector2();
/* ekrandaki nokta laptopun bilek bölgesine denk geliyorsa -1 sol, 1 sağ */
function side(e){if(moving||now3!==3)return 0;ndc.set(e.clientX/vw*2-1,1-(e.clientY+scrollY)/vh*2);ray.setFromCamera(ndc,cam);inv.copy(W.matrixWorld).invert();const q=ray.ray.applyMatrix4(inv);if(q.origin.z<-40||q.direction.y>=0)return 0;const k=(DECK-q.origin.y)/q.direction.y,x=q.origin.x+q.direction.x*k,z=q.origin.z+q.direction.z*k;return Math.abs(x)<184&&z>30&&z<158?(x<0?-1:1):0}
/* 4: robotu sürme görünümü, 5: hoparlör */
let aux=0,auxWish=0;const auxStage=k=>k===4?2:3,stageOf=k=>k===4?2:k===5?3:k;
function nearAux(k){auxWish=k&&now3===auxStage(k)&&moving?k:0;if(k&&(now3!==auxStage(k)||moving))return;if(k===aux)return;if(k){if(faceNear)nearFace(false);if(pcNear)nearPc(false)}const was=aux;aux=k;if(was===5)music(false);if(was===4){Object.assign(RB.keys,{f:0,b:0,l:0,r:0});if(!RB.job&&posed&&now3===2)RB.job={go:1,home:1}}if(k===4&&RB.job&&RB.job.home===1)RB.job=null;if(k===5)music(true);onAux(k,k?'ac':'kapat',was);dirty=true}
let now3=0,zoom=0,zs=0,zq=0,who=1,faceNear=false,pcNear=false;
/* laptop ekranına yaklaş: proje ayrıntı sayfası açılır */
let wishPc=false;/* TanıKode denemesi: soru seçilince cevap ekranda adım adım kurulur */
function ask(n){if(now3!==3||moving)return;if(slide)slide=null;detail=pcNear;drawWork(cur,pageC[0]);cur=0;askQ=n;askT=calm?DENE.son(n):0;onProject(work[0],0,work.length);if(pcNear){drawWork(0,pageC[1]);slide={fade:true,t:0}}else nearPc(true);onAsk(n);if(calm)onAsk(n,true);dirty=true}
function asking(dt){if(askQ<0||!pcNear||slide)return;const e=DENE.son(askQ);if(askT>=e)return;askT+=dt;askD+=dt;if(askD<40&&askT<e)return;askD=0;drawWork(0,pcC);T_pc.needsUpdate=true;live();if(askT>=e)onAsk(askQ,true)}
function nearPc(on){if(!on&&askQ>=0&&pcNear){drawWork(cur,pageC[1]);pcNear=false;detail=false;askQ=-1;onAsk(-1);drawWork(cur,pageC[0]);[pageC[0],pageC[1]]=[pageC[1],pageC[0]];slide={fade:true,t:0};onPc(false,work[cur]);dirty=true;return}wishPc=!!on&&now3===3&&moving;on=!!on&&now3===3&&!moving;if(on===pcNear)return;pcNear=on;drawWork(cur,pageC[0]);detail=on;drawWork(cur,pageC[1]);slide={fade:true,t:0};onPc(on,work[cur]);dirty=true}
/* robotun yüzüne yaklaş ya da uzaklaş */
let wish=false;function nearFace(on){wish=!!on&&now3===2&&moving;on=!!on&&now3===2&&!moving;if(on!==faceNear){faceNear=on;onFace(on)}}
/* uygulama açılınca telefon öne döner ve ekranı kaplayacak kadar yaklaşır */
const offY=()=>who===3?(wide?vh*.01:vh*mix(.16,.2,zq)):mix(wide?vh*.01:vh*.16,wide?-22:-24,who===1?zq:0);
function zooming(dt,j){if(wish){if(j!==2)wish=false;else if(!moving)nearFace(true)}if(j!==2&&faceNear)nearFace(false);if(wishPc){if(j!==3)wishPc=false;else if(!moving)nearPc(true)}if(j!==3&&pcNear)nearPc(false);if(auxWish){if(j!==auxStage(auxWish))auxWish=0;else if(!moving)nearAux(auxWish)}if(aux&&j!==auxStage(aux))nearAux(0);const go=aux?aux:j===3&&pcNear?3:j===1&&phone.open()?1:j===2&&faceNear?2:0;if(go&&zoom===0)who=go;const want=go===who?1:0;if(want&&zoom===0){spin=((spin+PI)%(2*PI)+2*PI)%(2*PI)-PI;zs=spin;vel=0;goal=null;tilt=0}if(j!==1&&phone.open())phone.home();
 if(zoom===want)return;zoom=calm?want:clamp(zoom+(want?1:-1)*dt/560);zq=ease(zoom);if(want){spin=zs*(1-zq);sway=-9}dirty=true}
/* parmağın değdiği yerin telefon ekranındaki karşılığı */
/* hoparlöre ve kartın parçalarına dokunma */
const spkM=new T.Matrix4().compose(new T.Vector3(309,0,-34),Q(0,-.42),new T.Vector3(1,1,1)),spkBox=new T.Box3(new T.Vector3(-100,6,-42),new T.Vector3(100,84,42));
function rayIn(e,m){ndc.set(e.clientX/vw*2-1,1-(e.clientY+scrollY)/vh*2);ray.setFromCamera(ndc,cam);return ray.ray.applyMatrix4(inv.copy(W.matrixWorld).multiply(m).invert())}
const onSpk=e=>!!rayIn(e,spkM).intersectBox(spkBox,v);
function boardAt(e){const f=plates.frame.of[0],q=rayIn(e,wm.compose(f.pos,f.q,one));if(q.direction.z>=0)return null;const k=(3-q.origin.z)/q.direction.z,x=q.origin.x+q.direction.x*k,y=q.origin.y+q.direction.y*k;return Math.hypot(x+27,y-24)<6.5?'sifirla':Math.abs(x-28)<11&&Math.abs(y-7.5)<9?'kilit':Math.abs(x-14)<20&&Math.abs(y+11)<7?'program':null}
function screenAt(e){if(moving||now3<1)return null;ndc.set(e.clientX/vw*2-1,1-(e.clientY+scrollY)/vh*2);ray.setFromCamera(ndc,cam);const P=plates.glass,q=ray.ray.applyMatrix4(inv.copy(W.matrixWorld).multiply(P.m.matrix).invert());if(q.direction.z>=0)return null;const k=(P.d[2]/2-q.origin.z)/q.direction.z,x=(q.origin.x+q.direction.x*k)/P.d[0]/.989+.5,y=.5-(q.origin.y+q.direction.y*k)/P.d[1]/.989;return x<0||x>1||y<0||y>1?null:[y*640,(1-x)*1430]}
pad.addEventListener('pointerup',e=>{if(drag&&!drag.far&&e.timeStamp-drag.t0<450){if(aux===4)return void(drag=null);if(aux===5){onSpk(e)?music(!song.on):nearAux(0);return void(drag=null)}if(now3===3&&!moving&&!pcNear&&onSpk(e)){nearAux(5);return void(drag=null)}if(now3===0&&!moving){const q=boardAt(e);if(q)boardDo(q)}const d=side(e);if(d)step(d);else if(now3===3){const q=screenAt(e);if(!q)nearPc(false);else if(pcNear){if(askQ<0)step(q[1]<715?1:-1)}else nearPc(true)}else if(now3===1){const q=screenAt(e);if(q)phone.tap(...q);else if(phone.open())phone.home()}else if(now3===2){if(screenAt(e)){if(faceNear)onFace('next');else nearFace(true)}else if(faceNear)nearFace(false)}}});
pad.addEventListener('pointermove',e=>{if(!drag&&e.pointerType==='mouse'){const q=screenAt(e);pad.style.cursor=side(e)||now3===3&&onSpk(e)||now3===0&&!moving&&boardAt(e)||q&&(now3>1||phone.tap(...q,true))?'pointer':phone.open()?'default':''}});
for(const ev of['pointerup','pointercancel'])pad.addEventListener(ev,e=>{if(drag&&e.timeStamp-drag.t>90)vel=0;drag=null});
pad.addEventListener('keydown',e=>{const k={ArrowLeft:-1,ArrowRight:1}[e.key];if(k&&!moving&&!phone.open()&&!faceNear&&!pcNear&&!aux){e.preventDefault();turned=true;sway=-1;vel=0;goal=spin+k*PI/4}});let goal=null;
let swung=false; // salınım ipucu yalnızca ilk durakta, bir kez
function turning(i,j,t,time){const dt=Math.min(50,time-at);at=time;
 const mv=i!==j&&t<1;if(mv){if(!moving){spin=((spin+PI)%(2*PI)+2*PI)%(2*PI)-PI;from=spin;fromTilt=tilt;vel=0;goal=null;sway=-1}const q=1-ease(clamp(t/.7));spin=from*q;tilt=fromTilt*q}
 else{if(moving){spin=tilt=0;sway=-1;dirty=true}
  if(goal!==null){spin=mix(spin,goal,calm?1:.14);dirty=true;if(Math.abs(goal-spin)<.004){spin=goal;goal=null}}
  else if(!drag&&Math.abs(vel)>.00002){spin+=vel*dt;vel*=calm?0:Math.pow(.9965,dt);dirty=true}
  if(!turned&&!calm&&!drag&&j===0&&!swung){if(sway<0&&sway>-2)sway=time;const q=(time-sway-700)/2600;if(q>0&&q<1){spin=Math.sin(q*2*PI)*.42*(1-q*.3);dirty=true}else if(q>=1&&sway>0){spin=0;sway=-9;swung=true;dirty=true}}}
 moving=mv}
/* Durunca inceltme: aynı an, piksel altı kaydırmalarla defalarca çizilip ortalanır. Kenarlar ve gölgeler pürüzsüzleşir. */
const FINE=32,gx=R.getContext(),canFine=R.capabilities.isWebGL2&&!!(gx.getExtension('EXT_color_buffer_float')||gx.getExtension('EXT_color_buffer_half_float'));
let one1=null,sum=null,acc=0,shownFine=false;
const flatCam=new T.OrthographicCamera(-1,1,1,-1,0,1),full=(tex,blend)=>{const m=new T.ShaderMaterial({uniforms:{t:{value:tex},g:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',fragmentShader:'uniform sampler2D t;uniform float g;varying vec2 u;void main(){gl_FragColor=texture2D(t,u)*g;}',depthTest:false,depthWrite:false,transparent:true,blending:blend,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.OneFactor}),q=new T.Mesh(new T.PlaneGeometry(2,2),m),sc=new T.Scene();q.frustumCulled=false;sc.add(q);return{m,sc}};
let addQ=null,showQ=null;const onlyDepth=new T.MeshBasicMaterial({colorWrite:false});
function targets(){const d=R.getDrawingBufferSize(new T.Vector2());if(one1&&one1.width===d.x&&one1.height===d.y)return;if(one1){one1.dispose();sum.dispose()}
 const o={minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RGBAFormat,generateMipmaps:false};one1=new T.WebGLRenderTarget(d.x,d.y,{...o,type:T.UnsignedByteType,encoding:T.sRGBEncoding});sum=new T.WebGLRenderTarget(d.x,d.y,{...o,type:T.HalfFloatType,depthBuffer:false});
 addQ=addQ||full(null,T.CustomBlending);showQ=showQ||full(null,T.NoBlending);addQ.m.uniforms.t.value=one1.texture;showQ.m.uniforms.t.value=sum.texture}
const hal=(n,b)=>{let f=1,r=0;while(n){f/=b;r+=f*(n%b);n=n/b|0}return r},shift=(x,y)=>cam.setViewOffset(vw,vh,(wide?-vw*.235:0)+x/ratio,offY()+y/ratio,vw,vh);
let aim=null;const lens=new T.Vector3(),lx3=new T.Vector3(),ly3=new T.Vector3();
/* kamerayı mercek açıklığında kaydırır, odak noktasını sabit tutar */
function camAt(a,b){cam.position.copy(aim.p);cam.lookAt(aim.f);cam.updateMatrixWorld();if(a||b){lx3.setFromMatrixColumn(cam.matrixWorld,0);ly3.setFromMatrixColumn(cam.matrixWorld,1);cam.position.addScaledVector(lx3,a*aim.r).addScaledVector(ly3,b*aim.r);cam.lookAt(aim.f)}}
function lightsAt(n){const s=aim.sz,g=aim.g;if(n<0){sun.position.set(g[0]-s*1.1,g[1]+s*2.4,g[2]+s*1.2);dome.position.set(g[0]-s*.15,g[1]+s*2.6,g[2]+s*.5)}else{const u=(hal(n,2)-.5)*.62,q=(hal(n,3)-.5)*.62;sun.position.set(g[0]-s*(1.1+u),g[1]+s*(2.4+q*.5),g[2]+s*(1.2-u));const y=.12+.88*hal(n,5),a=n*2.39996,k=Math.sqrt(1-y*y);dome.position.set(g[0]+s*2.7*k*Math.cos(a),g[1]+s*2.7*y,g[2]+s*2.7*k*Math.sin(a))}sun.shadow.needsUpdate=true;dome.shadow.needsUpdate=true}
const lamps=[...halos,...glow.map(q=>q.m)],noLamps=f=>{const w0=lamps.map(m=>m.visible);for(const m of lamps)m.visible=false;f();lamps.forEach((m,i)=>m.visible=w0[i]);if(w0.some(Boolean))liveOn=true};
function refine(){targets();const auto=R.autoClear;
 for(let k=0;k<1&&acc<FINE;k++){acc++;{const a=acc*2.39996,q=Math.sqrt((acc-.5)/FINE);camAt(Math.cos(a)*q,Math.sin(a)*q)}lightsAt(acc);sun.shadow.radius=soft*.45;dome.shadow.radius=17;floorU.seed.value=acc*.618;shift(hal(acc,2)-.5,hal(acc,3)-.5);sun.shadow.bias=-.0004-acc*1e-7;R.setRenderTarget(one1);R.autoClear=true;noLamps(()=>R.render(S,cam));R.setRenderTarget(sum);R.autoClear=acc===1;addQ.m.uniforms.g.value=1/FINE;R.render(addQ.sc,flatCam)}
 R.setRenderTarget(null);R.autoClear=auto;camAt(0,0);sun.shadow.radius=soft;dome.shadow.radius=13;floorU.seed.value=0;shift(0,0);sun.shadow.bias=-.0004;if(quick)present()}
let mixQ=null;
let soft=23;
/* inceltilmiş görüntü + robotun canlı yüzü: bütün sahne yeniden boyanmaz, pil ve işlemci rahatlar */
/* Yalnızca ekran, ışık ya da yüz değiştiğinde sahne yeniden çizilmez: yumuşatılmış görüntü durur, değişen parça üstüne basılır.
   Yumuşatma ilerledikçe kaba kareden ince kareye azar azar geçilir; hiçbir yerde ani gölge değişimi olmaz */
let liveOn=false,liveAsk=false;const live=()=>{if(canFine&&quick&&!moving&&!drag)liveAsk=true;else dirty=true},liveFlat=[shot,...halos,...glow.map(q=>q.m),lights4[lights4.length-1].m];for(const m of liveFlat)m.layers.enable(1);for(const p of ledP)p.mesh.layers.enable(1);
function present(){const auto=R.autoClear;R.setRenderTarget(null);R.autoClear=true;if(!mixQ){mixQ=full(null,T.NoBlending);mixQ.m.fragmentShader='uniform sampler2D t,q;uniform float g,z,k;varying vec2 u;void main(){vec4 a=texture2D(q,u*z);gl_FragColor=g<=0.0?a:mix(a,min(texture2D(t,u)*k,1.0),g);}';mixQ.m.uniforms.q={value:null};mixQ.m.uniforms.z={value:1};mixQ.m.uniforms.k={value:1}}
 const U=mixQ.m.uniforms,g=clamp((acc-6)/(FINE-6));U.q.value=quick.texture;U.t.value=sum?sum.texture:quick.texture;U.z.value=quickQ.m.uniforms.z.value;U.k.value=FINE/Math.max(1,acc);U.g.value=sum?g*g*(3-2*g):0;R.render(mixQ.sc,flatCam);
 if(liveOn||faceLive){R.autoClear=false;const was=liveFlat.map(m=>m.visible);for(const m of liveFlat)m.visible=false;S.overrideMaterial=onlyDepth;const f=floor.visible;floor.visible=blob.visible=room.visible=false;R.render(S,cam);S.overrideMaterial=null;floor.visible=f;blob.visible=room.visible=true;liveFlat.forEach((m,i)=>m.visible=was[i]);cam.layers.set(1);R.render(S,cam);cam.layers.set(0);cam.layers.enable(3)}R.autoClear=auto}
function setNight(v){night=v;const G0=v?[[9,16,14],[22,11,9],[9,14,25],[17,20,28]]:[[13,28,25],[38,17,13],[17,28,46],[240,240,236]];G0.forEach((c,i)=>GROUND[i].set(...c).divideScalar(255));R.toneMappingExposure=v?.47:.72;sun.intensity=v?1.15:1.55;sun.color.set(v?0xffc08a:0xfff1e0);bounce.intensity=v?.12:.22;lights4[1].o0=lights4[1].m.material.opacity=v?.62:.3;form='';loadRooms();last='';dirty=true}
/* zemin yansıması: sahne, zeminin altındaki kameradan küçük boyutta çizilir */
let mirrorOn=true,skipM=false;
function reflect(c,dist,yaw,pitch){floorU.gloss.value=mirrorOn&&cam.position.y>4?(who===2?1-.7*zq:1):0;wide?floorU.fade.value.set(-.02,-.01):floorU.fade.value.set(mix(.34,.0,who===1?zq:0),mix(.5,.08,who===1?zq:0));if(!floorU.gloss.value)return;const d=R.getDrawingBufferSize(new T.Vector2()),w1=Math.max(8,Math.round(d.x*.34)),h1=Math.max(8,Math.round(d.y*.34));if(mirror.width!==w1||mirror.height!==h1)mirror.setSize(w1,h1);floorU.res.value.copy(d);if(moving&&(skipM=!skipM))return; // hareket ederken bulanık yansıma iki karede bir yenilenir
 camR.fov=cam.fov;camR.aspect=cam.aspect;camR.near=cam.near;camR.far=cam.far;camR.position.set(cam.position.x,-cam.position.y,cam.position.z);camR.up.set(0,1,0);camR.lookAt(c[0],-c[1],c[2]);camR.setViewOffset(vw,vh,wide?-vw*.235:0,-offY(),vw,vh);floor.visible=blob.visible=room.visible=false;const a=R.autoClear;R.autoClear=true;R.setRenderTarget(mirror);R.render(S,camR);R.setRenderTarget(null);R.autoClear=a;floor.visible=blob.visible=room.visible=true}
const zooms=()=>zoom>0&&zoom<1||!!drag||Math.abs(vel)>.00002;let faceLive=false;
/* ilk geçişte takılmasın: bütün makineler açılışta görünmeden ekran kartına yüklenir */
let warm=1,lower=false,at3=0;
/* yavaş cihazda kalite yalnızca sahne dururken düşer; geçişin ortasında asla */
/* Hareket sırasında sahne, hıza göre küçülüp büyüyen bir alana çizilir; bellek yeniden ayrılmadığı için takılmaz */
let quick=null,quickQ=null,res=.75;
function moveDraw(){if(!R.capabilities.isWebGL2){R.setRenderTarget(null);R.render(S,cam);return}const d=R.getDrawingBufferSize(new T.Vector2());if(!quick||quick.width!==d.x||quick.height!==d.y){if(quick)quick.dispose();quick=new T.WebGLMultisampleRenderTarget(d.x,d.y,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,encoding:T.sRGBEncoding,generateMipmaps:false});quickQ=quickQ||full(null,T.NoBlending);quickQ.m.vertexShader='uniform float z;varying vec2 u;void main(){u=uv*z;gl_Position=vec4(position.xy,0.,1.);}';quickQ.m.uniforms.z={value:1};quickQ.m.uniforms.t.value=quick.texture}
 const w1=Math.round(d.x*res),h1=Math.round(d.y*res);quick.viewport.set(0,0,w1,h1);floorU.res.value.set(w1,h1);quickQ.m.uniforms.z.value=w1/d.x;R.setRenderTarget(quick);R.render(S,cam);R.setRenderTarget(null);R.render(quickQ.sc,flatCam);floorU.res.value.copy(d)}
function lowerQuality(){lower=false;mirrorOn=false;slow=16;busy=0;}
function warmUp(){if(warm>3||moving)return;const n=warm++,rt=new T.WebGLRenderTarget(32,32,{encoding:T.sRGBEncoding}),v3=view[n],st=[cam.position.clone(),cam.near,cam.far];morph(n,n,1);if(n===1){for(const l of[slots[0],slots[1],slots[2]])for(const p of l)if(p.clone){p.mesh.visible=true;p.mesh.matrix.compose(p.pos,p.q,p.h)}batM.visible=true;batM.matrix.copy(hub);gFace.visible=true;gFace.matrix.copy(hub)}W.updateMatrixWorld(true);cam.position.set(0,v3.t[1]*1.4,2200);cam.near=10;cam.far=6000;cam.lookAt(0,v3.t[1],0);cam.updateProjectionMatrix();sun.shadow.needsUpdate=true;R.setRenderTarget(rt);R.render(S,cam);R.setRenderTarget(null);rt.dispose();cam.position.copy(st[0]);cam.near=st[1];cam.far=st[2];last='';dirty=true;if(n===3)for(const q of glow)q.m.material.opacity=0}
function render({a:i,b:j,t},faceTick,time=0){
 size();now3=j;const dt3=Math.min(50,time-at3);at3=time;sliding(dt3);asking(dt3);zooming(dt3,j);{const q=j===1||i===1&&t<1?phone.tick(dt3):0;if(q){T_ui.needsUpdate=true;live()}}if(press){press.t=Math.min(1,press.t+dt3/380);for(let q=0;q<2;q++){const o=(q?1:-1)===press.d?.55*Math.sin(PI*Math.sqrt(press.t)):0;glow[q].m.material.opacity=o;glow[q].m.visible=o>.01}live();if(press.t>=1)press=null}
 if(warm<4&&time>warm*260&&i===j)warmUp();turning(i,j,t,time);if((posed||RB.job)&&j!==2&&(i!==2||t>=1)){robotReset();last=''}if((aux===4||RB.job)&&j===2&&t>=1)driveTick(dt3);if(j===0&&(i===0||t>=1))boardTick(dt3);if(j===3&&t>=1)musicTick(dt3);const key=i+'|'+j+'|'+t;if(who===5&&zq!==mugQ){mugQ=zq;last=''}if(armDirty){armDirty=false;last=''}if(key!==last){morph(i,j,t);last=key;dirty=true}
 if((j===2||i===2&&t<1)&&tick!==faceTick){tick=faceTick;T_face.needsUpdate=true;faceLive=true;live()}
 if(liveAsk)liveOn=true;if(!dirty){busy=0;if(lower&&!moving&&!drag){lowerQuality();return}if(canFine&&acc<FINE&&!moving&&!drag)refine();else if(liveAsk&&quick)present();liveAsk=false;return}dirty=false;acc=0;liveAsk=liveOn=false;faceLive=j===2;
 /* art arda kareler yavaşsa çözünürlüğü ve gölgeyi kademeli düşür */
 const gap=time-lastT;lastT=time;if(busy++>3&&gap>0&&gap<400){slow=mix(slow,gap,.08);if(gap>20.5)res=Math.max(ratio<1.5?.72:.5,res-(gap>30?.08:.04));else if(gap<17.6)res=Math.min(ratio<1.5?.95:.8,res+.003);if(slow>27&&res<=(ratio<1.5?.74:.52)&&busy>24&&mirrorOn)lower=true}
 const near1=V=>V!==view[stageOf(who)]||zq===0?V:who===4?{...V,yaw:mix(V.yaw,.6,zq),pitch:mix(V.pitch,.44,zq),t:V.t.map((q,n)=>mix(q,[16,wide?52:130,10][n],zq)),w:mix(V.w,wide?430:330,zq),h:mix(V.h,270,zq)}:who===5?{...V,yaw:mix(V.yaw,-.42,zq),pitch:mix(V.pitch,.1,zq),t:V.t.map((q,n)=>mix(q,[309,48,-34][n],zq)),w:mix(V.w,wide?118:108,zq),h:mix(V.h,64,zq)}:who===3?{...V,yaw:mix(V.yaw,0,zq),pitch:mix(V.pitch,.3,zq),t:V.t.map((q,n)=>mix(q,[0,141,-124][n],zq)),w:mix(V.w,wide?186:172,zq),h:mix(V.h,114,zq)}:who===2?{...V,yaw:mix(V.yaw,0,zq),pitch:mix(V.pitch,-.06,zq),t:[0,mix(V.t[1],93,zq),mix(V.t[2],194,zq)],w:mix(V.w,95,zq),h:mix(V.h,52,zq)}:{...V,yaw:mix(V.yaw,0,zq),pitch:mix(V.pitch,.09,zq),w:mix(V.w,44,zq)},e=pace(i,j,t),A=near1(view[i]),D=near1(view[j]),m=(k)=>mix(A[k],D[k],e),yaw=m('yaw')+(tur(i,j)?Math.sin(e*PI)*(i+j===1?.14:.07):Math.sin(t*PI)*(i===j?0:.35)),pitch=clamp(m('pitch'),who===2&&zq>0?-.1:.05,1.3),tan=Math.tan(cam.fov*PI/360);
 const fw=wide?.47:.94,fh=mix(wide?.7:.42,(vh-(wide?96:78))/vh*1.04,who===1?zq:0),fit=V=>Math.max(V.h/(tan*fh),V.w/(tan*cam.aspect*fw)),dist=Math.exp(mix(Math.log(fit(A)),Math.log(fit(D)),e)),sz=Math.exp(mix(Math.log(view[i].w+view[i].h),Math.log(view[j].w+view[j].h),e));
 const c=[0,1,2].map(n=>mix(A.t[n],D.t[n],e));
 bakis(j);W.rotation.y=spin;W.position.set(c[0]-c[0]*Math.cos(spin)-c[2]*Math.sin(spin),0,c[2]+c[0]*Math.sin(spin)-c[2]*Math.cos(spin));if(jump){const a=view[t<.5?i:j].yaw;W.position.x+=Math.cos(a)*jump;W.position.z-=Math.sin(a)*jump}W.updateMatrixWorld(true);
 cam.near=dist*.2;cam.far=dist*4;cam.position.set(c[0]+dist*Math.sin(yaw)*Math.cos(pitch),c[1]+dist*Math.sin(pitch),c[2]+dist*Math.cos(yaw)*Math.cos(pitch));cam.lookAt(c[0],c[1],c[2]);
 shift(0,0);
 const g0=[0,1,2].map(n=>mix(view[i].t[n],view[j].t[n],e));aim={p:cam.position.clone(),f:new T.Vector3(...c),r:dist*(j===0?.0085:j===3||zq>0?.003:.0055),sz,g:g0};sun.target.position.set(...g0);dome.target.position.set(...g0);lightsAt(-1);const k=sun.shadow.camera,s=sz*1.15;k.left=k.bottom=-s;k.right=k.top=s;k.near=sz*.5;k.far=sz*6;k.updateProjectionMatrix();sun.shadow.normalBias=sz*.003;{const q=dome.shadow.camera;Object.assign(q,{left:k.left,right:k.right,top:k.top,bottom:k.bottom,near:sz*.3,far:sz*6});q.updateProjectionMatrix();dome.shadow.normalBias=sz*.006}
 blob.scale.set(mix(A.ao[0],D.ao[0],e),mix(A.ao[1],D.ao[1],e),1);blob.position.set(g0[0],sz*.002,g0[2]);blob.material.opacity=.2;floor.material.opacity=.62;
 {const f=wide?[297,618,1593,1784]:[513,1030,2751,3080],mv=i===j?1:clamp((t-.28)/.44),mm2=mv*mv*(3-2*mv),z=n=>Math.min(1.25,dist/f[n]);roomU.tA.value=plate0[i];roomU.tB.value=plate0[j];roomU.mixv.value=i===j||t>=1?1:mm2;roomU.blur.value=Math.max(i===j?0:Math.pow(Math.sin(t*PI),.6),zq*(who===4?.1:.75));if(t>=1)roomU.blur.value=zq*(who===4?.1:.75);
  roomU.sc.value.set(i===j||t>=1?z(j):1-.2*glide(t),i===j||t>=1?z(j):1+.22*(1-glide(t)));roomU.lens.value.set(tan*cam.aspect,tan);roomU.off.value.set(wide?-.47:0,-2*offY()/vh);wide?roomU.half0.value.set(.62,.225):roomU.half0.value.set(.19,.3);roomU.bg.value.copy(GROUND[i]).lerp(GROUND[j],mm2);roomU.wideF.value=wide?1:0;roomU.open0.value=who===1?zq:0;
  const q=[[.16,.12,.08],[.36,.17,.1],[.3,.17,.08],[.55,.45,.35]];bounce.groundColor.setRGB(...[0,1,2].map(n=>mix(q[i][n],q[j][n],e)*1.5))}
 sun.shadow.radius=-4;dome.shadow.radius=-9;sun.shadow.normalBias=sz*.0062;dome.shadow.normalBias=sz*.012;reflect(c,dist,yaw,pitch);floor.material.opacity=.42;const calm0=canFine&&!moving&&!zooms();calm0?noLamps(moveDraw):moveDraw();floor.material.opacity=.62;sun.shadow.normalBias=sz*.003;dome.shadow.normalBias=sz*.006;sun.shadow.radius=soft;dome.shadow.radius=13;if(calm0&&quick){acc=0;present()}label(j,!moving)}
redraw();
const api={ask,askOpen:()=>askQ,isik(){bjob.k='program';bjob.t=0},hiz:()=>RB.job?(RB.job.go?.6:.25):Math.min(1,Math.abs(RB.v)/.27+Math.abs(RB.w)/.004),night:setNight,aux:nearAux,auxOpen:()=>aux,keys:RB.keys,fetch:fetchCan,robot:()=>RB,items:()=>ITEM,board:boardDo,relabel(){for(const b of boxes)b.g=null;redraw();drawBat();T_bat.needsUpdate=true;last=''}},cost={dome:v=>dome.castShadow=!v,zemin:v=>floor.visible=!v,sun:v=>sun.castShadow=!v,ayna:v=>mirrorOn=!v,oda:v=>room.visible=!v,ince:v=>{res=v?.5:.85}};return{...api,cost,render,redraw,step,project:()=>[work[cur],cur,work.length],app:id=>{if(id){if(phone.ids.includes(id))phone.to('intro',id)}else phone.home()},open:()=>phone.open(),appName:()=>phone.app(),face:nearFace,faceOpen:()=>faceNear,pc:nearPc,pcOpen:()=>pcNear,busy:()=>moving||phone.open()||faceNear||pcNear||aux||RB.job||zoom>0||!!drag||goal!==null||Math.abs(vel)>.00002||sway>0,fine:()=>acc,wake(){dirty=true},state:()=>({programs:R.info.programs.length,textures:R.info.memory.textures,geos:R.info.memory.geometries,project:work[cur].t,warm,spin,ratio,shown:shown.map(g=>g.t)}),set(a){spin=a;turned=true;dirty=true},look(x,y){lk.tx=x;lk.ty=y},info:()=>R.info.render,room:()=>({i:plate0.map(t=>t.image.width),m:roomU.mixv.value,b:roomU.blur.value,s:roomU.sc.value,l:roomU.lens.value,o:roomU.off.value,h:roomU.half0.value,B:roomU.tB.value.image.width,A:roomU.tA.value.image.width})}}
