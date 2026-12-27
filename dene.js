/* TanıKode örnek gösterimi: laptop ekranına çizilir. Cevaplar hazırdır; yalnızca projenin çalışma fikrini anlatır. */
self.DENE=(()=>{
const L=q=>self.L?self.L(q):q,SC=" 'Saira Condensed',sans-serif",SA=" Saira,sans-serif",MO="px ui-monospace,Menlo,Consolas,monospace";
const kod=['decimal Topla()','{',' var ara = Urunler',' .Sum(u => u.Tutar);',' var ind = Indirim.Bul();',' return ara - ind;','}'];
/* kanıt: [dosya, satır, doğrulandı mı] ; hl: sol tarafta işaretlenen satırlar */
const Q=[
 {q:'Topla değişirse ne etkilenir?',hl:[0],k:[['OdemeServisi.cs',41,1],['FaturaYazici.cs',18,1],['SepetTesti.cs',9,1],['RaporEkrani.cs',30,0]],
  a:'3 yer etkilenir: ödeme, fatura ve bir test.',b:'Üç yer etkilenir: ödeme, fatura ve bir test. Rapor ekranı da öne sürülmüştü; derleyici verisinde öyle bir çağrı bulunmadığı için cevaptan çıkarıldı.'},
 {q:'İndirim nereden geliyor?',hl:[4],k:[['Sepet.cs',16,1],['Indirim.cs',7,1],['Uye.cs',22,1]],
  a:'Üyenin seviyesinden geliyor.',b:'Üyenin seviyesinden geliyor. Topla, Indirim.Bul’u çağırıyor; o da üyenin seviyesine bakıyor. Üç adımın da satırı gösteriliyor.'},
 {q:'Kargo ücreti nasıl hesaplanıyor?',hl:[],k:[],
  a:'Bu kodda kargo hesabı yok.',b:'Bu kodda kargo hesabı yok. Kanıt bulamadığı için tahmin yürütmüyor, bulamadığını söylüyor.'}];
const son=n=>Q[n].k.length?1500+Q[n].k.length*900+500:2900,cl=v=>Math.min(1,Math.max(0,v));
const rr=(c,x,y,w,h,r,f)=>{c.fillStyle=f;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()};
const tx=(c,s,x,y,f,col,max)=>{c.font=f;c.fillStyle=col;c.textAlign='left';if(max){const w=c.measureText(s).width;if(w>max){c.save();c.translate(x,y);c.scale(max/w,1);c.fillText(s,0,0);c.restore();return}}c.fillText(s,x,y)};
const tik=(c,x,y,ok)=>{c.strokeStyle=ok?'#7fe0b0':'#ff9b86';c.lineWidth=7;c.lineCap=c.lineJoin='round';c.beginPath();if(ok){c.moveTo(x-13,y);c.lineTo(x-3,y+11);c.lineTo(x+15,y-12)}else{c.moveTo(x-11,y-11);c.lineTo(x+11,y+11);c.moveTo(x+11,y-11);c.lineTo(x-11,y+11)}c.stroke()};
function draw(c,n,t){const s=Q[n],N=s.k.length,END=son(n),t2=1500+N*380,done=t>=END;
 rr(c,0,0,1440,900,0,'#0d1626');
 rr(c,40,26,60,60,14,'#39c5ee');c.textAlign='center';c.font='700 48px'+SC;c.fillStyle='#0d1626';c.fillText('T',70,73);tx(c,'TanıKode',120,74,'700 56px'+SC,'#fff');c.font='500 34px'+SA;const or=L('Örnek gösterim');tx(c,or,1400-c.measureText(or).width,70,'500 34px'+SA,'#9fb2cd');
 rr(c,40,108,1360,90,18,'#1b2b49');const q=L(s.q),kac=Math.ceil(q.length*cl(t/600));tx(c,'›',66,170,'700 56px'+SC,'#39c5ee');tx(c,q.slice(0,kac),104,169,'600 48px'+SA,'#fff',1270);
 /* sol: kod */
 rr(c,40,222,620,590,18,'#14213a');tx(c,'Sepet.cs',66,276,'600 36px'+SA,'#9fb2cd');
 kod.forEach((l,i)=>{const y=350+i*70;if(s.hl.includes(i)&&t>700)rr(c,40,y-48,620,66,0,'rgba(255,212,121,'+(.2*cl((t-700)/300))+')');tx(c,String(12+i),60,y,'500 32'+MO,'#7f92b0');tx(c,l,118,y,'500 36'+MO,s.hl.includes(i)?'#ffd479':'#d7e3f5',524)});
 /* sağ: arama, denetim, cevap */
 const asama=done?null:t<700?'':t<t2?'Kodda kanıt arıyor':N?'Derleyici verisiyle denetliyor':'Kanıt var mı, bakıyor';
 if(asama)tx(c,L(asama),700,276,'600 42px'+SA,'#39c5ee',700);if(done)tx(c,L(N?'Denetlenmiş kanıtlar':'Kanıt bulunamadı'),700,276,'600 42px'+SA,N?'#7fe0b0':'#ffd479',700);
 s.k.forEach(([f,sat,ok],i)=>{const g=cl((t-1000-i*380)/260);if(g<=0)return;const y=306+i*86,chk=t>t2+i*480;c.globalAlpha=g;rr(c,700,y,700,74,14,chk&&!ok?'#2b1f2c':'#14213a');if(chk)tik(c,740,y+37,ok);else{c.strokeStyle='#7f92b0';c.lineWidth=5;c.beginPath();c.arc(740,y+37,12,0,7);c.stroke()}
  tx(c,f,780,y+51,'600 40px'+SA,chk&&!ok?'#c9a3a3':'#fff');const w=c.measureText(f).width;if(chk&&!ok){c.strokeStyle='#ff9b86';c.lineWidth=4;c.beginPath();c.moveTo(780,y+39);c.lineTo(780+w,y+39);c.stroke()}
  tx(c,chk&&!ok?L('çağrı yok'):L('satır')+' '+sat,1194,y+50,'500 36px'+SA,chk&&!ok?'#ff9b86':'#9fb2cd',186);c.globalAlpha=1});
 if(done){const g=cl((t-END)/300),y=N?666:420;c.globalAlpha=g;rr(c,700,y,700,146,18,'#39c5ee');c.font='600 44px'+SA;let l='',yy=0;const out=[];for(const w of L(s.a).split(' ')){if(l&&c.measureText(l+' '+w).width>640){out.push(l);l=w}else l=l?l+' '+w:w}out.push(l);yy=y+73-(out.length-1)*27+15;for(const o of out){tx(c,o,730,yy,'600 44px'+SA,'#08131f',645);yy+=54}c.globalAlpha=1}}
return{Q,draw,son:n=>son(n)+350}})();
