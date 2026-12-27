/* Telefonun ekranı: ana ekran, uygulama tanıtımları ve ayrıntılı bilgi sayfaları. 640 x 1430 dikey çizilir. */
function phoneOS({logo,calm,onChange}){
const L10=q=>self.L?self.L(q):q;
const W=640,L=1430,sc=" 'Saira Condensed',sans-serif",sa=" Saira,sans-serif",H=Math.PI/2,ease=t=>t*t*(3-2*t);
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rr=(c,x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()},tx=(c,s,x,y,f,col,al)=>{c.font=f;c.fillStyle=col;c.textAlign=al||'left';c.fillText(L10(s),x,y)};
const wrap=(c,s,x,y,max,lh,f,col,al)=>{c.font=f;let l='';for(const q of L10(s).split(' ')){if(l&&c.measureText(l+' '+q).width>max){tx(c,l,x,y,f,col,al);y+=lh;l=q}else l=l?l+' '+q:q}tx(c,l,x,y,f,col,al);return y+lh};
const grad=(c,x,y,x2,y2,...s)=>{const g=c.createLinearGradient(x,y,x2,y2);s.forEach((q,i)=>g.addColorStop(i/(s.length-1),q));return g};
/* Simgeler: CrewUp uygulamanın kendi simgesi, diğerleri bu site için çizildi */
const icons={
 crewup(c,s){if(logo.complete&&logo.naturalWidth){c.drawImage(logo,0,0,s,s)}else{c.fillStyle='#00a8f0';c.fillRect(0,0,s,s)}},
 kutu(c,s){c.fillStyle=grad(c,0,0,s,s,'#0f6b5e','#06423c');c.fillRect(0,0,s,s);rr(c,s*.2,s*.36,s*.6,s*.42,s*.06,'#f0c26a');rr(c,s*.17,s*.25,s*.66,s*.16,s*.05,'#d9a648');rr(c,s*.42,s*.5,s*.16,s*.15,s*.03,'#4a3410');c.strokeStyle='#4a3410';c.lineWidth=s*.035;c.beginPath();c.arc(s/2,s*.5,s*.052,Math.PI,0);c.stroke()},
 robot(c,s){c.fillStyle=grad(c,0,0,s,s,'#2c62c9','#173f8f');c.fillRect(0,0,s,s);rr(c,s*.12,s*.27,s*.76,s*.46,s*.13,'#e85f0c');rr(c,s*.18,s*.33,s*.64,s*.34,s*.08,'#fbeccf');for(const d of[-1,1]){c.fillStyle='#1d2f66';c.beginPath();c.ellipse(s/2+d*s*.14,s*.48,s*.055,s*.085,0,0,7);c.fill();c.fillStyle='#fff';c.beginPath();c.arc(s/2+d*s*.14+s*.015,s*.45,s*.02,0,7);c.fill()}c.strokeStyle='#1d2f66';c.lineWidth=s*.018;c.lineCap='round';c.beginPath();c.arc(s/2,s*.565,s*.045,.3,2.84);c.stroke()},
 staj(c,s){c.fillStyle=grad(c,0,0,s,s,'#ffb055','#e2702e');c.fillRect(0,0,s,s);rr(c,s*.3,s*.15,s*.4,s*.7,s*.07,'#fff');rr(c,s*.35,s*.23,s*.3,s*.24,s*.03,'#ffe0bd');rr(c,s*.35,s*.52,s*.24,s*.04,s*.02,'#c9561c');rr(c,s*.35,s*.6,s*.17,s*.04,s*.02,'#f1b88b');for(let i=0;i<3;i++){c.fillStyle=i===1?'#c9561c':'#f1c7a4';c.beginPath();c.arc(s*(.43+i*.07),s*.755,s*.019,0,7);c.fill()}}};
const apps={
 crewup:{n:'CrewUp',k:'Grupça etkinlik planlama',d:'Kim geliyor, kim ne getiriyor, kim kime ne kadar borçlu: hepsi tek yerde.',f:['Fişi çek, tutar ve mağaza dolsun','Görevleri paylaş, ortak karara oy ver','Albüm, anı kartları ve mesajlaşma'],m:'Flutter, Riverpod, Supabase, Gemini',s:'APK ve kaynak kodu GitHub’da',a:'#0091ff',b:['#00b9ea','#0072dd']},
 kutu:{n:'Kutu',k:'Telefondan yönetilen gerçek kutu',d:'Uygulama Bluetooth ile Arduino’ya bağlanır, kutunun kilidini telefondan yönetir.',f:['Kilidi aç, kapat, şifreyi değiştir','LCD ekrana mesaj gönder','Sensör verilerini canlı izle'],m:'.NET MAUI, Arduino, HC-05 / HC-06',s:'Tamamlandı',a:'#0f6b5e',b:['#148272','#06423c']},
 robot:{n:'Robot',k:'Ev robotunun yüzü ve beyni',d:'Telefon robotun gövdesine oturur; ekranı yüz, kamerası göz, işlemcisi beyin olur.',f:['Duygularını gösteren canlı yüz','Getireceği eşya gözlerine yansır','Telefonda çalışan yapay zekâ hedefi'],m:'Android, Qwen 3.5 4B',s:'Geliştiriliyor',a:'#d9540a',b:['#2c62c9','#173f8f']}};
const ids=Object.keys(apps),spots=ids.map((id,i)=>({id,x:86+(i%2)*258,y:600+(i>>1)*322,s:210}));
const icon=(c,id,x,y,s)=>{c.save();c.translate(x,y);c.beginPath();c.roundRect(0,0,s,s,s*.24);c.clip();icons[id](c,s);c.restore()};
const clock=()=>{const d=new Date();return[String(d.getHours()).padStart(2,'0')+'.'+String(d.getMinutes()).padStart(2,'0'),d.toLocaleDateString(self.LANG==='en'?'en-GB':'tr-TR',{day:'numeric',month:'long',weekday:'long'})]};
const bar=(c,col)=>{tx(c,clock()[0],52,54,'600 28px'+sa,col);rr(c,530,33,46,22,7,col);c.fillStyle='#07090b';c.beginPath();c.arc(W/2,42,15,0,7);c.fill()},pill=(c,col)=>rr(c,220,1396,200,9,5,col);
const backBtn=(c,col,bg)=>{c.fillStyle=bg;c.beginPath();c.arc(76,128,40,0,7);c.fill();c.strokeStyle=col;c.lineWidth=7;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(86,108);c.lineTo(66,128);c.lineTo(86,148);c.stroke()};

function home(c){
 c.fillStyle=grad(c,0,0,0,L,'#1c2f5e','#7a4a78','#e88a5c','#f6c48a');c.fillRect(0,0,W,L);
 for(const[y,h,f]of[[1000,120,'#a4566a'],[1110,100,'#6b3a5e'],[1230,90,'#33244a']]){c.fillStyle=f;c.beginPath();c.moveTo(0,y+h*.5);c.bezierCurveTo(W*.25,y-h*.7,W*.45,y+h*1.1,W*.7,y);c.bezierCurveTo(W*.85,y-h*.5,W*.95,y+h*.4,W,y+h*.1);c.lineTo(W,L);c.lineTo(0,L);c.fill()}
 bar(c,'#fff');const[t,d]=clock();tx(c,t,W/2,292,'600 190px'+sc,'#fff','center');tx(c,d,W/2,352,'500 38px'+sa,'#fff','center');
 rr(c,56,420,W-112,112,34,'rgba(12,18,40,.42)');tx(c,'Geliştirdiğim uygulamalar',92,470,'600 34px'+sa,'#fff');tx(c,'Tanıtımı için simgeye dokun',92,511,'500 28px'+sa,'rgba(255,255,255,.85)');
 for(const q of spots){c.save();c.shadowColor='rgba(10,8,30,.45)';c.shadowBlur=26;c.shadowOffsetY=12;rr(c,q.x,q.y,q.s,q.s,q.s*.24,'#223');c.restore();icon(c,q.id,q.x,q.y,q.s);tx(c,apps[q.id].n,q.x+q.s/2,q.y+q.s+52,'600 36px'+sa,'#fff','center')}
 pill(c,'#fff')}
function intro(c,id){const p=apps[id];c.fillStyle='#fbfaf7';c.fillRect(0,0,W,L);c.fillStyle=grad(c,0,0,W,470,...p.b);c.beginPath();c.moveTo(0,0);c.lineTo(W,0);c.lineTo(W,400);c.quadraticCurveTo(W/2,486,0,400);c.fill();bar(c,'#fff');backBtn(c,'#fff','rgba(255,255,255,.2)');
 c.save();c.shadowColor='rgba(0,0,0,.35)';c.shadowBlur=34;c.shadowOffsetY=16;rr(c,W/2-112,140,224,224,54,'#223');c.restore();icon(c,id,W/2-112,140,224);
 tx(c,p.n,W/2,548,'700 92px'+sc,'#14201e','center');let y=wrap(c,p.k,W/2,600,560,42,'600 34px'+sa,p.a,'center');y=wrap(c,p.d,52,y+26,536,46,'500 34px'+sa,'#37423f');y+=6;
 for(const q of p.f){c.fillStyle=p.a;c.beginPath();c.arc(74,y+2,22,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=5;c.lineCap=c.lineJoin='round';c.beginPath();c.moveTo(64,y+2);c.lineTo(72,y+10);c.lineTo(85,y-7);c.stroke();y=wrap(c,q,114,y+13,480,40,'500 32px'+sa,'#14201e')+22}
 rr(c,40,1096,560,112,28,'#eeece5');tx(c,p.s,68,1142,'600 30px'+sa,'#14201e');tx(c,p.m,68,1184,'500 27px'+sa,'#4d5854');
 rr(c,40,1236,560,118,36,p.a);tx(c,'Uygulama hakkında',W/2,1310,'600 42px'+sa,'#fff','center');pill(c,'#14201e')}

/* ---- Uygulama hakkında: yalnızca bilgi ---- */
const about={
 crewup:[['Nasıl çalışır?','Etkinliği oluşturur, arkadaşlarını davet edersin. Katılım durumu ve takvim aynı yerde görünür.'],['Harcamalar','Masrafı kişi başına paylaştırır, kimin kime ne kadar borçlu olduğunu gösterir.'],['Fiş okutma','Fişin fotoğrafından tutarı ve mağaza adını yapay zekâ okur.'],['Ekip','İki kişiyle, Mobil Uygulama Geliştirme dersinin dönem projesi olarak yapıldı.']],
 kutu:[['Nasıl çalışır?','Telefon, kutunun içindeki Arduino’ya Bluetooth modülüyle bağlanır ve komut gönderir.'],['Kilit ve şifre','Kutu telefondan kilitlenip açılır, şifresi de uygulamadan değiştirilir.'],['Ekran','Uygulamadan yazılan mesaj kutunun LCD ekranında görünür.'],['Sensörler','Kutudaki sensörlerin verileri uygulamada gösterilir.']],
 robot:[['Nasıl çalışacak?','Telefon robotun gövdesine takılacak; görme, düşünme ve yüz ifadeleri aynı cihazda olacak.'],['Yüz','Gözler karşısındakini izler, getirilecek eşya gözlere çizim olarak yansır.'],['Yapay zekâ','Model olarak Qwen 3.5 4B seçildi. Hedef, robotun isteneni anlayıp bulması.'],['Şu anki durum','Önce telefon uygulaması ve yüz animasyonları geliştiriliyor.']]};
function detail(c,id){const p=apps[id];c.fillStyle='#fbfaf7';c.fillRect(0,0,W,L);c.fillStyle=grad(c,0,0,W,300,...p.b);c.fillRect(0,0,W,300);bar(c,'#fff');backBtn(c,'#fff','rgba(255,255,255,.2)');icon(c,id,146,92,132);tx(c,p.n,304,164,'700 66px'+sc,'#fff');tx(c,'Uygulama hakkında',306,208,'500 31px'+sa,'#fff');
 let y=378;for(const[t,d]of about[id]){tx(c,t,48,y,'700 50px'+sc,p.a);y=wrap(c,d,48,y+50,544,45,'500 33px'+sa,'#2b3532')+44}
 c.fillStyle='#dedbd2';c.fillRect(48,1272,544,2);tx(c,'Teknolojiler',48,1314,'600 28px'+sa,'#14201e');tx(c,p.m,48,1354,'500 28px'+sa,'#4d5854');pill(c,'#14201e')}
/* laptoptaki CrewUp tanıtımında görünen örnek ekran */
function crewScreen(c){c.fillStyle='#f6f9fe';c.fillRect(0,0,W,L);c.fillStyle=grad(c,0,0,0,520,'#ffb36b','#ffd9b0','#bfe4f2');c.fillRect(0,0,W,520);c.fillStyle='#fff3dc';c.beginPath();c.arc(470,250,58,0,7);c.fill();
  for(const[f,p]of[['#5e93a8',[360,160,250,330,350,480,430,320]],['#2b5a70',[450,220,350,420,440,540,490,430]]]){c.fillStyle=f;c.beginPath();c.moveTo(0,p[0]);c.quadraticCurveTo(p[1],p[2],p[3],p[4]);c.quadraticCurveTo(p[5],p[6],W,p[7]);c.lineTo(W,520);c.lineTo(0,520);c.fill()}
  bar(c,'#1d1926');tx(c,'Sahil kampı',44,612,'700 82px'+sc,'#10202c');tx(c,'Cumartesi, 6 kişi geliyor',46,666,'500 33px'+sa,'#4b5f70');
  [['Çadır','Ece','#ff6f7d'],['Mangal','Gökhan','#0091ff'],['İçecek','Bekliyor','#fca035']].forEach((r,i)=>{const y=708+i*126;rr(c,36,y,568,110,26,'#fff');c.strokeStyle='#dce4f0';c.lineWidth=2;c.stroke();rr(c,58,y+29,52,52,16,r[2]);tx(c,r[0],134,y+68,'600 36px'+sa,'#10202c');tx(c,r[1],580,y+68,'500 30px'+sa,'#4b5f70','right')});
  rr(c,36,1096,568,166,32,'#0072dd');tx(c,'Sana borçlular',70,1156,'500 31px'+sa,'#fff');tx(c,'240 TL',70,1226,'700 66px'+sc,'#fff');rr(c,410,1144,166,70,35,'#fff');tx(c,'Hatırlat',493,1190,'600 28px'+sa,'#0072dd','center');
  ['Etkinlik','Görev','Sohbet','Ben'].forEach((s,i)=>tx(c,s,88+i*155,1338,(i?'500':'600')+' 26px'+sa,i?'#66798a':'#0072dd','center'));pill(c,'#10202c')}

/* ---- Durum ve geçiş ---- */
const out=cv(L,W),A=cv(W,L),B=cv(W,L),crew=cv(W,L);let page='home',app=null,go=null,redrawn=true;
const paint=(c0,pg,id)=>{const c=c0.getContext('2d');c.setTransform(1,0,0,1,0,0);pg==='home'?home(c):pg==='intro'?intro(c,id):detail(c,id)};
function show(){ // dikey sayfaları telefonun yatay dokusuna döndürerek basar
 const c=out.getContext('2d');c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,L,W);c.save();c.beginPath();c.roundRect(0,0,L,W,50);c.clip();c.setTransform(0,1,-1,0,L,0);
 if(!go)c.drawImage(A,0,0);else{const t=ease(go.t);if(go.from){const q=go.from,k=go.back?1-t:t,x=q.x*(1-k),y=q.y*(1-k),w=q.s+(W-q.s)*k,h=q.s+(L-q.s)*k;c.drawImage(go.back?A:B,0,0);c.save();c.beginPath();c.roundRect(x,y,w,h,q.s*.24+(50-q.s*.24)*k);c.clip();c.drawImage(go.back?B:A,0,0,W,L,x,y,w,w*L/W);if(k<.6){c.globalAlpha=1-k/.6;c.translate(x,y);icons[go.id](c,w);if(h>w){c.fillStyle=apps[go.id].b[1];c.fillRect(0,w,w,h-w)}}c.restore()}else{const x=(go.back?-1:1)*W*(1-t);c.drawImage(B,x-(go.back?-1:1)*W,0);c.drawImage(A,x,0)}}
 c.restore();redrawn=true}
function to(pg,id){const was=[page,app];if(pg===page&&id===app)return;B.getContext('2d').drawImage(A,0,0);page=pg;app=pg==='home'?null:id;paint(A,page,app);
 const back=pg==='home'||pg==='intro'&&was[0]==='about',s=(pg==='home'||was[0]==='home')&&spots.find(q=>q.id===(id||was[1]));go=calm?null:{t:0,back,from:s||null,id:id||was[1]};show();onChange(app?{id:app,page,more:about[app],...apps[app]}:null)}
const inn=(x,y,a,b,w,h)=>x>=a&&x<=a+w&&y>=b&&y<=b+h,again=()=>{paint(A,page,app);show()};
/* dokunulan yere göre iş yapar; bir şeye denk geldiyse true döner */
function tap(x,y,dry){const does=f=>{if(!dry)f();return true};if(go)return true;
 if(page==='home'){const q=spots.find(q=>inn(x,y,q.x-28,q.y-24,q.s+56,q.s+100));return q?does(()=>to('intro',q.id)):false}
 if(y>1366)return does(()=>to('home'));if(inn(x,y,0,60,160,140))return does(()=>page==='about'?to('intro',app):to('home'));
 if(page==='intro')return inn(x,y,30,1220,580,150)?does(()=>to('about',app)):false;
 return false}
let shownAt='';
/* her karede çağrılır; 1: ekran yeniden çizildi */
function tick(dt){if(go){go.t=Math.min(1,go.t+dt/420);if(go.t>=1)go=null;show()}
 else if(page==='home'){const n=clock()[0];if(n!==shownAt){shownAt=n;again()}}
 if(redrawn){redrawn=false;return 1}return 0}
function redraw(){crewScreen(crew.getContext('2d'));paint(A,page,app);show()}
logo.addEventListener('load',redraw);
return{canvas:out,crew,tap,tick,redraw,to,home(){if(page!=='home')to('home')},open:()=>page!=='home',app:()=>app,page:()=>page,apps,ids}}
