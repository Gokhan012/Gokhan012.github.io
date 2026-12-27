// Robot yüzü motoru. Kütüphane gerektirmez; sayfada da Android WebView içinde de aynı çalışır.
//   const yuz = new RobotYuzu(canvas);
//   yuz.durum("ariyor");      görevin adımını gösterir (adlar: RobotYuzu.DURUMLAR); eşyalı adımlar küçük birer sahnedir
//   yuz.nesne("sise");        alınacak eşya (RobotYuzu.NESNELER); modelin İngilizce etiketi de olur: yuz.nesne("bottle")
//   yuz.huy("esne");          kısa davranış (adlar: RobotYuzu.HUYLAR); beklerken kendiliğinden de gelir
//   yuz.soyle("Merhaba");     ağız cümlenin harflerine göre oynar, saniye olarak süreyi döndürür
//   yuz.bak(x, y);            gözleri çevirir (-1..1), yuz.birak() serbest bırakır
//   yuz.kisi(x, y, boy);      kameradaki yüzün yeri ve kareye göre boyu (0..1); yuz.kisi(null) kişi gitti
//   yuz.don(-1..1);           robot dönerken: gözler önce, baş arkadan gider; 0 düz
//   yuz.gece(true);           ekranı kısar
//   yuz.kiyafet = "yilbasi";  RobotYuzu.KIYAFETLER; yuz.gozRenk ve yuz.gozSekil de seçilebilir
//   yuz.sayac(10);            gözlerde geri sayım
//   yuz.oyna("tas");          taş kağıt makas; {ben, sonuc} döndürür. yuz.yaris() göz kırpmama yarışı, yuz.kirptim() sen kırptın
//   yuz.sarjYuzde = .6;       "sarjda" ifadesinde gözlerdeki pilin doluluğu (boşsa kendi kendine dolar)
//   yuz.mirilda("sevinc");    robotun sesi ve efektler (RobotYuzu.SESLER); yuz.ses = true olmalı
//   yuz.karistir("saskin",.5); o anki yüze başka bir ifadeden katar; yuz.karistir(null) kaldırır
//   yuz.isik(-1..1, -1..1);   göz parıltısını kaydırır (telefonun eğimi); verilmezse kameradaki kişiye göre kayar
//   yuz.ivme(x, y, z, dt);    ivmeölçerin ham değeri (m/s², yer çekimi dahil; x: yüzün sağı, y: yukarısı, z: ekrandan dışarı).
//                             Eğimi, sarsıntıyı, çarpmayı, kaldırılmayı ve düşmeyi kendisi ayırt eder
//   yuz.egim(yan, on);        ya da eğimi derece olarak ver (yan > 0: sağ taraf aşağıda, on > 0: arkaya yatık)
//   yuz.ikisi("elma","portakal");  iki eşyadan hangisi? Yana dokununca olay("secim", ad)
//   yuz.onay("sise");         "Şişeyi mi getireyim?" Dokunma ya da kamerada baş sallama ile olay("cevap", true/false); yuz.cevap(b) elle
//   yuz.ilerleme = .4;        alttaki yol çizgisi (0..1), null gizler
//   yuz.duygu("sevinc",.8);   dereceli duygu (RobotYuzu.DUYGULAR): 0..1; tutar, sonra yavaşça söner. ekle: true verilirse üstüne biner
//   yuz.karakter = "neseli";  RobotYuzu.KARAKTERLER: hız, ses, duruş, duygu gücü ve boş dururken seçtikleri değişir
//   yuz.gunluk = true;        saate göre yaşar: sabah kalkar, gece başlığını takıp uyur
//   yuz.gucModu = "oto";         "oto" | "tam" | "tasarruf": kare hızı ve çözünürlük; yuz.olcum anlık değerleri verir
//   yuz.hafiza                keyif, üst üste başarı/kaçırma; saklayıp geri verilebilen düz nesne
//   yuz.olay = (ad, veri) => {};  "hafiza", "yaris", "sayac", "kapandi" haberleri
//   yuz.degisti = ad => {};   ifade kendiliğinden değişince haber verir
// Çizim birimi: ekran yüksekliği = 100, orta nokta (0,0).
{
const TAU = Math.PI*2, kis = (x,a,b) => Math.min(b,Math.max(a,x));
const ara = (a,b,q) => a+(b-a)*q, yum = (a,b,s) => { s=kis((s-a)/(b-a),0,1); return s*s*(3-2*s) };
const NORMAL = {
  en:1, boy:1, kapak:0, kapakR:0, aci:0, mutlu:0, uyku:0, parilti:1, sasi:0,   // göz
  kasY:0, kasA:0, kasFark:0, kasG:1,                                          // kaş
  gx:0, gy:0, egim:0, bx:0, by:0, esne:1, boyut:1,                            // bakış; başın eğimi, yeri, esnemesi, büyüklüğü
  agizEn:9, agizK:3.2, agizA:0, agizG:1, yanak:.35,                           // ağız, yanak
  yansi:0, kase:0, balon:0, dalga:0, ter:0, pil:0, unlem:0, gece:0, gozD:0, mercek:0, durbun:0, perde:0, sapka:1, gozluk:1, dis:0, dil:0, buk:0, isikX:0, isikY:0,           // ek çizimler
};
// Yaylar [sertlik, sönüm]: gözler hızlı, baş ağır ve hafif sallanarak gelir.
const YAY = {gx:[420,34], gy:[420,34], agizA:[620,42], agizEn:[420,34], bx:[75,11], by:[95,11], egim:[70,9], esne:[330,13], boyut:[150,14], kase:[190,17], gece:[40,13], perde:[60,16], isikX:[60,14], isikY:[60,14], gozD:[260,20], mercek:[160,15], durbun:[160,17]};
const D = (ad, zemin, ne, fark, nota, ornek=.35) => ({ad, zemin, ne, p:{...NORMAL, ...fark}, nota, ornek});
const DURUMLAR = {
  bekliyor:  D("Bekliyor","#f7ead2","Görev yok, komut bekliyor.",{},"hm"),
  dinliyor:  D("Dinliyor","#a6dbee","Mikrofon açık, sen konuşuyorsun.",{boy:1.08,en:1.04,kasY:3,egim:-.07,dalga:1,agizEn:5,agizK:1.6,parilti:1.15},"efendim"),
  dusunuyor: D("Düşünüyor","#cdc3f2","Laptoptaki modelden plan bekliyor.",{gx:.8,gy:-.7,bx:-.9,kasY:2,kasFark:4,kapak:.12,egim:.05,agizEn:5,agizK:-.8,balon:1},"dusun",2),
  konusuyor: D("Konuşuyor","#ffe2a3","Sana sesli cevap veriyor.",{kasY:1.5,agizEn:9,agizK:3},null),
  ariyor:    D("Arıyor","#79c5ea","Kamera eşyayı arıyor, robot dönüyor.",{boy:.9,kapak:.1,kapakR:.24,kasFark:5,agizEn:5,agizK:0},"ara",2.4),
  buldu:     D("Buldu","#ffd033","Eşya tanındı, robot ona yöneliyor.",{en:1.12,boy:1.14,kasY:5,agizEn:9,agizK:4,agizA:7,yansi:1,yanak:.7,parilti:1.25},"buldum"),
  aliyor:    D("Alıyor","#ffc08f","Kol çalışıyor, gözler eşyada.",{boy:.94,kapak:.22,aci:.16,kasA:.22,kasY:-3,agizEn:4,agizK:-.6,yansi:1,bx:-1.15,parilti:.75},"kol",1.95),
  oynuyor:   D("Eşyaya tepki","#ffd9a0","Aldığı eşyaya göre davranır.",{},null,1.6),
  tasiyor:   D("Taşıyor","#7ed6c9","Eşya haznede, sana dönüyor.",{kasY:1,by:1.55,agizEn:9,agizK:5,kase:1,yanak:.7},null,1.6),
  teslim:    D("Teslim etti","#ffa9b8","Yanına vardı, görev bitti.",{mutlu:1,kasY:3,agizEn:11,agizK:6,agizA:9,yanak:1},null,3),
  dusurdu:   D("Düşürdü","#f7b7a3","Eşya elinden kaydı, yeniden deneyecek.",{bx:-1.15},null,1.05),
  bulamadi:  D("Bulamadı","#9fb7d3","Eşya ortada yok, sana haber veriyor.",{boy:.94,gy:.45,kapak:.2,aci:-.24,kasA:-.34,kasY:1,agizEn:7,agizK:-4,yanak:0,ter:1,egim:-.06,by:.4,parilti:.9},"uzgun"),
  saskin:    D("Şaşkın","#f3a2cf","Komutu anlamadı, tekrar soruyor.",{en:1.05,boy:1.12,kasFark:8,kasY:2,egim:.13,agizEn:3.6,agizK:1,agizA:5},"soru"),
  dur:       D("Yol kapalı","#f2664a","Önünde engel var, tekerler durdu.",{kapak:.3,aci:.3,kasA:.4,kasY:-5,agizEn:8,agizK:-2.4,yanak:0,unlem:1,parilti:.8},"dur"),
  sarj:      D("Şarjı az","#e8b27c","Batarya azaldı, şarja dönmek istiyor.",{kapak:.46,kasA:-.2,kasY:-4,gy:.25,agizG:0,pil:1,yanak:0,by:.4},"yorgun"),
  sarjda:    D("Şarj oluyor","#bfe3b4","Yuvasında doluyor, gözleri pil oldu.",{gozD:1,agizEn:7,agizK:3,kasY:1},"dolu",1),
  ikisi:     D("Emin değil","#d8e6a8","İki eşya gördü, hangisini istediğini soruyor.",{yansi:1,kasFark:6,kasY:2,agizEn:5,agizK:-.4,parilti:1.1},"soru",1),
  onay:      D("Onay istiyor","#ffe08a","Doğru anladı mı diye soruyor.",{kasY:4,kasFark:3,egim:.09,agizEn:7,agizK:2.4,parilti:1.25,bx:-.5},null,1.5),
  yardim:    D("Yardım istiyor","#f5b5a0","Tek başına yapamadı, seni çağırıyor.",{kasA:-.28,kasY:3,agizEn:7,agizA:4,agizK:0,ter:1,parilti:1.25,bx:-.4},"yardim",1),
  yolda:     D("Yolda","#bcd9c4","Hedefe doğru gidiyor.",{kasY:1,agizEn:8,agizK:3.4,parilti:1.05},"kararli",1),
  uyku:      D("Uyuyor","#262b52","Uzun süredir komut yok, ekran kısık.",{uyku:1,kasG:0,agizEn:4,agizK:1.6,yanak:.5,egim:.05,by:.5},"uyku"),
};
// Bu ifadelerde gözler kameradaki kişiyi izler ve huylar çalışır; diğerlerinde bakış göreve aittir.
const IZLER = ["yardim","bekliyor","dinliyor","konusuyor","bulamadi","saskin","dur","sarj"];
const KOYU = [29,25,38], ACIK = [246,230,200], RENK=["#f47b2a","#ffd033","#2fb3a3","#8a5bd6","#e23b3b","#fff"];
const rgb = h => [1,3,5].map(i => parseInt(h.slice(i,i+2),16));
const css = (c,a=1) => `rgba(${c.map(Math.round)},${a})`;

// Eşya çizimleri: merkez (0,0), boy yaklaşık 20 birim. etiket: COCO modelinin verdiği ad.
const kutu4=(c,r,x,y,w,h,k)=>{ c.fillStyle=r; c.beginPath(); c.roundRect(x,y,w,h,k); c.fill() };
const daire=(c,r,x,y,q,z=q)=>{ c.fillStyle=r; c.beginPath(); c.ellipse(x,y,q,z,0,0,TAU); c.fill() };
const AGIR=new Set(["oku","hayal","uyukla","sikil","cene","esne","kokla","yagmur","durbun","etraf","ayna"]);                                  // ağır hareketli huylara 30 kare yeter
const YOLLAR=new Map(), GORULDU=new Set();                                     // değişmeyen çizimlerin yolu bir kez çözülür; hareketli yollar saklanmaz
const P2=d=>{ let p=YOLLAR.get(d); if(p) return p; p=new Path2D(d); if(GORULDU.has(d)){ if(YOLLAR.size<900) YOLLAR.set(d,p) } else { if(GORULDU.size>1500) GORULDU.clear(); GORULDU.add(d) } return p };
const yol=(c,r,d)=>{ c.fillStyle=r; c.fill(P2(d)) };
const cizgi=(c,r,k,d)=>{ c.strokeStyle=r; c.lineWidth=k; c.lineCap=c.lineJoin="round"; c.stroke(P2(d)) };
const NESNELER={
  kutu:{ad:"Kutu kola",i:"Kolayı",etiket:["can"],ciz(c){
    kutu4(c,"#d9382e",-6,-10,12,20,2.2); kutu4(c,"#a92620",2.6,-10,3.4,20,[0,2.2,2.2,0]); daire(c,"#ffd9a8",-1.2,0,3.1);
    kutu4(c,"#dfe3e8",-5.2,-11.6,10.4,2.4,1); kutu4(c,"#dfe3e8",-5.2,9.2,10.4,2.2,1) }},
  sise:{agirlik:1,ad:"Şişe",i:"Şişeyi",etiket:["bottle"],ciz(c){
    yol(c,"#7fd3ee","M-2.4-8h4.8v2.4c0 2 3.1 2.6 3.1 6V9.4q0 2-2 2h-7q-2 0-2-2V.4c0-3.4 3.1-4 3.1-6z"); yol(c,"#4fb0d3","M2.4-5.6c0 2 3.1 2.6 3.1 6V9.4q0 2-2 2H2z");
    kutu4(c,"#fff",-5.5,1.4,11,5,0); kutu4(c,"#2f6fd6",-2.9,-11.4,5.8,3.6,1) }},
  bardak:{ad:"Bardak",i:"Bardağı",etiket:["cup","wine glass"],ciz(c){
    cizgi(c,"#d99a55",2.4,"M5-3.5h2.2q3 0 3 3.4t-3 3.4H5"); yol(c,"#fff3dc","M-8-7H6V5q0 4-4 4h-6q-4 0-4-4z"); yol(c,"#ffd9a8","M2.4-7H6V5q0 4-4 4H.4q2-1 2-4z");
    daire(c,"#7a4527",-1,-7,7,1.9) }},
  kumanda:{agirlik:-1,ad:"Kumanda",i:"Kumandayı",etiket:["remote"],ciz(c){
    c.rotate(.35); kutu4(c,"#dfe3e8",-4.6,-11,9.2,22,3); kutu4(c,"#aeb6c2",2.2,-11,2.4,22,[0,3,3,0]); daire(c,"#d9382e",-.8,-7.6,1.7);
    for(const y of [-3,.4,3.8]) for(const x of [-2.4,.8]) daire(c,"#33406f",x,y,1.1); daire(c,"#ffd033",-.8,7.6,1.5) }},
  top:{ad:"Top",i:"Topu",etiket:["sports ball"],ciz(c){
    daire(c,"#ff8a3c",0,0,9.6); c.save(); c.beginPath(); c.arc(0,0,9.6,0,TAU); c.clip(); daire(c,"#d9621b",7,6,8); daire(c,"#ff8a3c",-1.4,-1.4,9);
    cizgi(c,"#7a2f10",1.3,"M-10 0Q0-3 10 0M0-10Q-3 0 0 10M-8-8Q0 0-8 8M8-8Q1 0 8 8"); c.restore() }},
  telefon:{agirlik:-1,ad:"Telefon",i:"Telefonu",etiket:["cell phone"],ciz(c){
    kutu4(c,"#f6e6c8",-6,-11,12,22,2.6); kutu4(c,"#2fb3a3",-4.7,-9.4,9.4,18.8,1.4); yol(c,"#7ce0d3","M-4.7 3L4.7-6v13.9q0 1.5-1.5 1.5h-6.4q-1.5 0-1.5-1.5z"); daire(c,"#1d1926",0,-7.8,.9) }},
  kitap:{agirlik:1,ad:"Kitap",i:"Kitabı",etiket:["book"],ciz(c){
    kutu4(c,"#8a5bd6",-7.6,-10,15.2,20,1.8); kutu4(c,"#fff3dc",-6,6.4,13.6,2.6,.8); kutu4(c,"#6a3fb3",-7.6,-10,3.2,20,[1.8,0,0,1.8]);
    kutu4(c,"#ffd033",-2.2,-6.4,7.4,2.2,1); kutu4(c,"#ffd033",-2.2,-2.6,5,2,1) }},
  muz:{agirlik:-1,ad:"Muz",i:"Muzu",etiket:["banana"],ciz(c){
    yol(c,"#ffd033","M6.4-10.4C8 2-1 9.6-9.6 7.6c-1.6-.5-1.4-2.6.2-2.8C-2 3.6 2.6-2 3.4-10z"); yol(c,"#e0a818","M6.4-10.4C8 2-1 9.6-9.6 7.6C0 7.4 5.4-1 5-10.2z");
    yol(c,"#6b4a1c","M3.2-9.4l.4-2.6 2.6-.2.4 2.6z"); daire(c,"#6b4a1c",-9.6,6.2,1.1,1.5) }},
  elma:{ad:"Elma",i:"Elmayı",etiket:["apple"],ciz(c){
    cizgi(c,"#6b4a1c",1.7,"M0-5.4Q.2-9 2-10.6"); yol(c,"#7bbf4b","M1.6-7.6Q4-12 9-10.4 7-6 1.6-7.6z");
    yol(c,"#e23b3b","M0-5C-4-8-9.4-5.4-9.2.6-9 7-4.6 11 0 9 4.6 11 9 7 9.2.6 9.4-5.4 4-8 0-5z"); yol(c,"#b32430","M5.6-6.2C8-5 9.3-2.6 9.2.6 9 7 4.6 11 0 9 6 8 8.4 0 5.6-6.2z") }},
  portakal:{ad:"Portakal",i:"Portakalı",etiket:["orange"],ciz(c){
    daire(c,"#e57a12",0,1,9); daire(c,"#ff9d2e",-1,0,7.9); yol(c,"#4f9a3d","M0-7.4Q3-12.4 8.4-10.6 6-6 0-7.4z"); for(const [x,y] of [[-3,2],[1,4],[-5,-2]]) daire(c,"#e57a12",x,y,.6) }},
  makas:{agirlik:-1,ad:"Makas",i:"Makası",etiket:["scissors"],ciz(c){
    cizgi(c,"#dfe3e8",2.6,"M-4.4-10.6L2.6 3M4.4-10.6L-2.6 3"); cizgi(c,"#d9382e",2.4,"M-1.8 6.8a3.4 3.4 0 1 1-6.8 0a3.4 3.4 0 1 1 6.8 0M8.6 6.8a3.4 3.4 0 1 1-6.8 0a3.4 3.4 0 1 1 6.8 0"); daire(c,"#8d96a5",0,-2,1.1) }},
  ayicik:{agirlik:-1,ad:"Oyuncak ayı",i:"Ayıcığı",etiket:["teddy bear"],ciz(c){
    for(const s of [-1,1]){ daire(c,"#a8683a",s*6.4,-6.4,3.5); daire(c,"#f1c08e",s*6.4,-6.4,1.7) } daire(c,"#c07d49",0,0,9.4,8.8); daire(c,"#f7ddb8",0,3.4,4.6,3.6);
    daire(c,"#1d1926",-3.6,-1.4,1.2); daire(c,"#1d1926",3.6,-1.4,1.2); daire(c,"#1d1926",0,2,1.6,1.1) }},
  paket:{agirlik:1,ad:"Paket",i:"Paketi",etiket:[],ciz(c){
    kutu4(c,"#d39a5b",-9,-8,18,17,1.4); kutu4(c,"#b57c40",4.6,-8,4.4,17,[0,1.4,1.4,0]); kutu4(c,"#f3dcb4",-2.2,-8,4.4,17,0); kutu4(c,"#8f5e2c",-9,-3.6,18,1.1,0) }},
};
const nesneBul=a=>NESNELER[a]?a:Object.keys(NESNELER).find(k=>NESNELER[k].etiket.includes(a))||"paket";
function nesneCiz(c,ad,x,y,s){ c.save(); c.translate(x,y); c.scale(s,s); NESNELER[ad].ciz(c); c.restore() }
function yildiz(c,x,y,r,d){
  c.save(); c.translate(x,y); c.rotate(d); c.beginPath();
  for(let i=0;i<8;i++){const a=i*TAU/8, q=i%2?r*.36:r; c.lineTo(Math.cos(a)*q,Math.sin(a)*q)}
  c.closePath(); c.fill(); c.restore();
}
function kalp(c,x,y,r){
  c.beginPath(); c.moveTo(x,y+r);
  c.bezierCurveTo(x-r*1.7,y-r*.1,x-r*.9,y-r*1.3,x,y-r*.45);
  c.bezierCurveTo(x+r*.9,y-r*1.3,x+r*1.7,y-r*.1,x,y+r); c.fill();
}


// Sahneler. s: ifadenin başından beri geçen süre, h: hedef yüz, S: yüzün üstüne çizilenler, an(T,f): T anında bir kez çalışır.
const EX=76, bakEsya=(h,S,k=1)=>{ if(S.esya){ h.gx=kis((S.esya.x+15)/70,-1,1)*k; h.gy=kis((S.esya.y+7)/36,-1,1)*k } };
const SAHNE = {
  aliyor(s,h,S,an,m){
    const w=NESNELER[m.esya]?.agirlik||0, bit=w>0?4:3;                                                       // ağır eşya daha uzun ve zor kalkar
    const g=1-(1-kis(s/.9,0,1))**3, kalk=w>0?.35*yum(2.1,2.6,s)-.25*yum(2.6,2.9,s)+.9*yum(3,bit,s):yum(2.15,w<0?2.6:3,s), y=ara(27,-3,kalk)+(s>bit?Math.sin(s*2.4)*1.2:0);
    S.esya={x:ara(m.yari+16,EX,g)+(kalk>0&&s<bit?Math.sin(s*46)*(w>0?1.5:w<0?0:.8):0), y, d:(1-g)*3, o:1};
    if(s>.55) S.pence={x:EX, y:s<1.5?ara(-75,27,yum(.55,1.45,s)):y, ac:1-yum(1.5,1.78,s)};
    if(s<.95) Object.assign(h,{boy:1.12,kapak:0,aci:0,kasA:0,kasY:4,parilti:1.2,agizEn:3.4,agizA:3});       // merak
    else if(s>bit){ Object.assign(h,{boy:1,kapak:0,aci:0,kasA:0,kasY:2,agizEn:8,agizK:4.5,yanak:.7,parilti:1.15});
      if(w<0) Object.assign(h,{kasFark:7,kapakR:s<bit+.9?1.12:.15,agizK:4,agizA:4,agizEn:9,dis:1,egim:.07}); if(w>0) Object.assign(h,{ter:1,agizA:4+Math.sin(s*9)*2,agizEn:6,kasA:-.15}) }   // hafifse havalı, ağırsa soluk soluğa
    else if(s>1.8){ Object.assign(h,{kapak:.32,agizK:-1.4,agizEn:5}); if(w>0&&s>2.1) Object.assign(h,{ter:1,yanak:1.6,kapak:.42,aci:.24,egim:.06+Math.sin(s*42)*.02}); if(w<0) Object.assign(h,{kapak:.12,aci:0,agizK:2}) }
    if(m.dikkat){ if(s>.95&&s<bit) Object.assign(h,{dil:.75,agizEn:6,agizK:1.6,agizA:2,ter:1,kasA:-.1,aci:.08,parilti:.8,boyut:1.05}); else if(s>=bit) Object.assign(h,{mutlu:s>bit+.5?1:0,agizEn:12,agizA:8,dis:1,kapakR:0,yanak:1}) }      // geçen sefer düşürdüyse çok dikkatli, başarınca iki kat sevinir
    bakEsya(h,S); if(s>bit&&w<0&&s<bit+.9&&!m.dikkat){ h.gx=0; h.gy=0 }
    an(1.78,()=>{ m.v.esne-=1.6; m.vur(.35); m.cal("kavra") }); an(bit+.05,()=>{ m.v.esne+=1.8; m.sac("yildiz",4,EX,-10,24); m.cal("oldu") });
  },
  ikisi(s,h,S,an,m){ S.iki=m.adaylar||["elma","portakal"]; S.ikiQ=yum(0,.35,s); const k=Math.floor(s/1.1)%4; if(s>.5&&k!==3) S.eller=[k===1?{x:84,y:53,d:0,i:1,poz:"isaret",b:.95}:{x:-84,y:53,d:0,i:-1,poz:"isaret",b:.95}]; h.gx=[-.8,.8,-.8,0][k]; h.gy=k===3?-.1:.15; h.bx=h.gx*.35; h.egim=h.gx*.07; if(k===3){ h.kasY=5; h.agizEn=6; h.agizK=1.5 } },
  onay(s,h,S,an,m){ S.soru=yum(.1,.45,s); if(s%4>2.8) Object.assign(h,{gx:.85,gy:-.3}); else h.gx=-.1; if(s>5) h.kasY=6; an(.15,()=>m.soyle(m.soruMetni())) },
  yardim(s,h,S,an,m){ S.eller=[{x:84,y:6+Math.sin(s*2)*2,d:Math.sin(s*9)*.4,i:1}]; const k=s%3.4>2.1; h.gx=k?-.7:0; h.gy=k?.8:-.1; h.by=k?.2:-.1-.12*Math.abs(Math.sin(s*5)); an(3.4,()=>m.cal("yardim")) },
  yolda(s,h,S,an,m){ h.by+=Math.abs(Math.sin(s*5.2))*.12-.05; h.egim+=Math.sin(s*2.6)*.03; const k=s%4.6; h.gx+=k<1.1?-.55:k<2.2?.55:0; h.bx+=h.gx*.35; h.gy+=.12; if(k>3.3) h.kasY=4 },
  oynuyor(s,h,S,an,m){ (TEPKI[m.esya]||TEPKI.paket)(s,h,S,an,m); if(m.esya!=="top"){ S.tutQ=1; S.tutCift=["kitap","paket","ayicik"].includes(m.esya)?1:0 } },
  tasiyor(s,h,S,an,m){
    const q=yum(0,.9,s), otur=s>.95;
    S.esya={x:ara(EX,0,q)+(otur?Math.sin(s*2.2)*1.1:0), y:ara(-3,-34,q)-Math.sin(Math.PI*q)*7, d:otur?Math.sin(s*2.2)*.09:0, o:1};
    if(s<1.5) S.pence={x:ara(EX,0,q), y:s<.95?S.esya.y:ara(-34,-85,yum(.95,1.45,s)), ac:yum(.88,1,s)};
    { const w=NESNELER[m.esya]?.agirlik||0; if(otur&&w>0) Object.assign(h,{by:h.by+.28,kasA:-.16,kapak:.12,ter:1,agizEn:6,agizK:1.4}); if(otur&&w<0) h.by-=Math.abs(Math.sin(s*5.6))*.3 }   // ağır eşya başını bastırır, hafif eşyayla sekerek gider
    if(s<1.2) bakEsya(h,S,.9); else if(s%3.4>2.5){ h.gy=-.95; h.kasY=4 }
    if(otur){ h.by+=Math.abs(Math.sin(s*4.4))*.14; h.egim+=Math.sin(s*2.2)*.03 }                             // yürüyüş sallantısı
    an(.95,()=>{ m.v.esne-=2.8; m.vur(.55); m.sac("yildiz",5,0,-30,60); m.cal("oturt") });
  },
  teslim(s,h,S,an,m){
    const q=yum(.3,1.15,s), git=yum(2,2.5,s);
    if(git<1) S.esya={x:0, y:ara(-34,22,q)+git*62, d:Math.sin(q*Math.PI)*.35, o:ara(1,2.15,q)};
    if(s<.45) h.kase=1; if(s<.3) h.by=1.55;
    if(s<1.35) Object.assign(h,{mutlu:0,gy:ara(-.9,.7,q),parilti:1.35,kasY:5,agizG:q>.5?0:1,agizA:3});
    else if(m.cesit===1&&s>2.5&&m.hafiza.basari<3){ Object.assign(h,{mutlu:0,kapakR:s<3.6?1.12:0,dil:s<3.6?1:0,agizEn:11,agizA:s<3.6?6:4,agizK:5,egim:.1,parilti:1.3}); an(2.55,()=>m.cal("hihi")) }                  // göz kırpıp dil çıkarır
    else if(m.cesit===2&&s>2.5&&m.hafiza.basari<3){ Object.assign(h,{mutlu:s>3.3?1:0,kapak:.14,gx:s<3.3?.7:0,gy:.45,yanak:1.7,agizA:0,agizEn:7,agizK:4,egim:.04,bx:0,by:-.75}); S.eller=[-1,1].map(i=>({x:i*16,y:34,d:0,i,poz:"kalp",b:1.05})); S.kalpQ=yum(2.8,3.1,s); S.kalpX=0; S.kalpY=31; h.agizG=0; an(2.6,()=>m.cal("oksa")) }   // utanarak sevinir
    else { if(git<.22) h.agizG=0; h.dis=1; const z=m.guc*Math.abs(Math.sin(s*6.5)); h.by-=z*.45*(s<4?1:.3); h.egim+=Math.sin(s*6.5)*.045*(s<4?1:.4) }
    if(m.karakter==="huysuz"&&s>2.5) Object.assign(h,{mutlu:0,kapak:.26,kasA:.2,kasY:-2,gx:.85,gy:-.1,agizA:0,dis:0,dil:0,kapakR:0,agizEn:6,agizK:s>3.4?1.6:-1.6,yanak:1.5,by:0,egim:.07});       // sevindiğini saklar
    if(m.karakter==="uykucu"&&s>2.7){ const q=Math.sin(Math.PI*kis((s-2.7)/1.6,0,1)); if(q>.05) Object.assign(h,{mutlu:0,kapakR:0,dil:0,dis:0,agizEn:7,agizA:13*q,boy:1-.8*q,kasY:6*q}) }
    if(m.hafiza.basari>=3 && s>1.6){ S.tac=yum(1.6,2,s); if(s>3.4) Object.assign(h,{mutlu:0,kapak:.3,kasFark:6,kasY:0,agizA:0,agizEn:9,agizK:4,egim:-.08}) }   // üst üste üç teslim: taç ve gurur
    an(1.2,()=>{ m.v.esne+=2.4; m.sac("konfeti",m.hafiza.basari>=3?44:26,0,-30,180); m.cal("sevinc") }); an(2.4,()=>m.sac("kalp",6,0,0,140));
  },
  dusurdu(s,h,S,an,m){
    const f=s-.4, d1=.55, zy=38, ilk=-3; let y=ilk,x=EX;                                                      // düşer, iki kez seker, yuvarlanır
    if(f>0){ if(f<d1) y=ilk+(zy-ilk)*(f/d1)**2; else { const a=f-d1; y=a<.5?zy-22*Math.sin(Math.PI*a/.5):a<.8?zy-7*Math.sin(Math.PI*(a-.5)/.3):zy; x=EX-14*yum(0,1.1,a) } }
    S.esya={x, y, o:1, d:f>0?-yum(0,1.6,f)*4.6:Math.sin(s*50)*.05};
    S.pence={x:EX, y:ara(-3,-85,yum(.8,1.5,s)), ac:yum(.34,.42,s)};
    if(s<.4) Object.assign(h,{kasY:2,agizK:4});
    else if(s<1.8) Object.assign(h,{en:1.08,boy:1.2,kasY:7,agizEn:4,agizA:7,parilti:.7});
    else if(s<2.7) Object.assign(h,{kapak:.2,aci:-.22,kasA:-.32,agizEn:6,agizK:-3.4,ter:1,yanak:0});
    else if(m.hafiza.kacirma>=2) Object.assign(h,{kapak:.34,aci:-.26,kasA:-.36,kasY:-1,agizEn:6,agizK:-3.6,by:.9,ter:0,yanak:0,buk:1});   // üst üste kaçırdı: morali bozuk
    else Object.assign(h,{kapak:.2,aci:.24,kasA:.3,kasY:-3,agizEn:7,agizK:1.6,parilti:1.1});                 // kararlı: bir daha
    bakEsya(h,S); if(s>3.1){ h.gx=0; h.gy=m.hafiza.kacirma>=2?.8:0; h.bx=-.4 }
    an(.4,()=>m.cal("kay")); an(.95,()=>{ m.v.by+=5; m.vur(1.1); m.cal("dus") }); an(1.45,()=>m.cal("sek")); an(1.75,()=>m.cal("sek")); an(2.7,()=>{ m.v.esne-=1.8; m.cal("kararli") }); an(3.2,()=>{ m.v.by+=9 });
  },
  dusunuyor(s,h,S,an,m){ S.eller=[{x:(m.ox||0)-6+Math.sin(s*5)*2,y:47+(m.oy||0)+Math.sin(s*10)*.8,d:.5,i:-1,poz:s>1.3?"isaret":"yumruk",b:.92}]; h.gx=.8+.15*Math.cos(s*.9); h.egim=.05+.03*Math.cos(s*.9); S.balonEsya=yum(1.3,1.7,s); if(s>1.3){ h.agizK=1.6; h.kasY=4 } },
  ariyor(s,h,S,an,m){                                                          // sola uzanır, yok; büyüteçle sağa, orada da yok; ortaya bakar
    const q=s%6.6, y=q<2.6?-1:q<5.4?1:0, k=q<2.6?q:q-2.6;
    if(y){ h.bx=y*1.7*yum(0,.5,k); h.egim=y*.11; h.gx=y*(k<1.1?.95:.5); h.gy=[.1,.55,.3,.6][Math.floor(k/.4)%4];
      if(k>1.7&&k<2.4){ h.gx=0; h.gy=.1; h.egim=Math.sin(k*17)*.09; h.kapak=.24; h.kapakR=0; h.kasFark=0; h.agizK=-2 } }
    else { h.gx=Math.sin(q*5)*.5; h.kapak=0; h.kapakR=0; h.boy=1.06; h.kasY=4 }
    h.mercek=y>0&&k<1.7?1:0; if(h.mercek){ h.kapakR=0; h.kapak=.3; h.kasFark=9 }
    an(1.7,()=>m.cal("yok")); an(4.3,()=>m.cal("yok"));
  },
  sarjda(s,h,S,an,m){ S.gozTur="pil"; S.dolu=m.sarjYuzde??(s%9)/8; h.by=.25+.2*Math.sin(s*1.6); if(S.dolu>=1) Object.assign(h,{agizK:6,agizA:4,yanak:1}); },
  buldu(s,h,S,an,m){
    if(m.cesit===1){ if(s<.55) Object.assign(h,{gx:-.8,bx:-.7,parilti:1,agizA:0,yansi:0}); else if(s<1.1) Object.assign(h,{boy:1.26,kasY:8,agizEn:4,agizA:6,boyut:1.05}); an(.55,()=>{ m.v.by-=11*m.guc; m.sac("yildiz",9,0,0,170); m.cal("irkil") }); return }   // önce gözden kaçırır, dönüp bir daha bakar
    if(m.cesit===2){ if(s<1.3) Object.assign(h,{agizEn:4.5,agizA:7,kasY:8,boyut:ara(1,1.14,yum(0,1.1,s))}); an(1.3,()=>{ m.v.esne+=2.2*m.guc; m.sac("yildiz",9,0,0,170); m.cal("oldu") }); return }   // "ooo" diye yaklaşır
    h.dis=1; if(s>.35&&s<2.6) S.eller=[{x:84+Math.sin(s*9)*3,y:28,d:.55,i:1,poz:"isaret",b:1.1}]; if(s<.5) h.boyut=1.1; an(.16,()=>{ m.v.by-=9*m.guc; m.sac("yildiz",9,0,0,170) }) },
  bulamadi(s,h,S,an,m){
    if(m.cesit===1){ const k=s%3; h.gx=k<.7?-.8:k<1.4?.8:0; h.gy=k<1.4?.1:.4; h.bx=h.gx*.4; if(k>1.4){ h.kasY=5; h.buk=1; h.boyut=.97; h.by=.1 } }       // iki yana bakıp omuz silker
    else if(m.cesit===2){ h.buk=1; h.by=.4+.4*yum(0,1.2,s); if(s%4>2.6) Object.assign(h,{gx:0,gy:-.35,kapak:.05,parilti:1.3}) }                          // dudağını büküp alttan bakar
  },
  dur(s,h,S){ S.eller=[{x:80,y:30+Math.sin(s*3)*1.5,d:.05,i:1,poz:"dur",b:1.12}]; if(s<.5) h.egim=Math.sin(s*40)*.06; if(s<.35) h.boyut=1.09 },
  uyku(s,h,S,an,m){ h.boy=1+.05*Math.sin(s*1.7); h.by=.5+.18*Math.sin(s*1.7); if(m.cesit===1) S.balonB=2.5+4.5*(.5+.5*Math.sin(s*1.7)); if(m.cesit===2){ h.agizA=2.4+2*Math.sin(s*1.7); h.agizEn=4.4; h.egim=.12 } if(s>(m.zSonra||.8)){ m.zSonra=s+1.3; m.at("z",44,-20,{vx:9,vy:-10,o:2.4}) } },
};
// Alınan eşyaya göre küçük oyunlar
const yakin=(S,x,y,o=1.5,d=0)=>S.esya={x,y,o,d};
const yiyecek=(s,h,S,an,m)=>{                                                 // canı çeker, sonra senin olduğunu hatırlar
  const q=yum(.3,1.5,s)*(1-yum(2.1,2.6,s)); yakin(S,ara(58,30,q),ara(12,26,q),1.5,-q*.5); bakEsya(h,S,.8);
  Object.assign(h,{parilti:1.35,agizEn:8,agizA:2+10*q,agizK:3,yanak:.8,bx:-.3});
  if(s>.6&&s<2.1) S.salya=yum(.6,2,s); if(s>2.1){ Object.assign(h,{gx:-.2,gy:0,agizA:0,agizK:s<3?-1:3.5,agizEn:6,yanak:1.4,kasA:-.2,parilti:1}); if(s<2.8) h.egim=Math.sin(s*20)*.08 }
  an(.4,()=>m.cal("soru")); an(2.2,()=>m.cal("yok")) };
const TEPKI_YAZI={ayicik:"Ayıcığa sarıldı, bırakmak istemiyor.",top:"Topu sektirmeden duramadı.",muz:"Canı çekti ama bu senin.",elma:"Canı çekti ama bu senin.",portakal:"Canı çekti ama bu senin.",bardak:"Kokusunu içine çekiyor.",kitap:"İki satır okuyup getirecek.",telefon:"Önce bir özçekim.",kumanda:"Düğmelere basmadan olmazdı.",makas:"Çok dikkatli tutuyor.",sise:"Sallamaması gerekirdi.",kutu:"Sallamaması gerekirdi.",paket:"İçinde ne var acaba?"};
const TEPKI={
  ayicik(s,h,S,an,m){ const q=yum(0,.8,s); yakin(S,ara(80,34,q)+Math.sin(s*3)*2*q,ara(10,24,q),1.9,Math.sin(s*3)*.12); if(q>.9) Object.assign(h,{mutlu:1,yanak:1.5,agizEn:8,agizK:5,egim:.1+Math.sin(s*3)*.07,bx:.25}); [.8,1.5,2.2,2.9].forEach(T=>an(T,()=>{ m.at("kalp",30,-4); m.cal([784]) })) },
  top(s,h,S,an,m){ const f=(s/.62)%1, z=4*f*(1-f); yakin(S,64+Math.sin(s*1.3)*8,37-z*46,1.15,s*3); bakEsya(h,S); Object.assign(h,{bx:-.6,agizEn:9,agizK:5,agizA:3,kasY:2+z*3,by:z*-.4+.2}); for(let i=1;i<9;i++) an(i*.62,()=>{ m.v.esne-=.9; m.cal("sek") }) },
  muz:yiyecek, elma:yiyecek, portakal:yiyecek,
  bardak(s,h,S,an,m){ yakin(S,46,30+Math.sin(s*2),1.7); const k=s%1.8<1; Object.assign(h,{gx:.5,gy:.7,bx:-.2,uyku:k&&s>.5?1:0,agizEn:7,agizK:4,yanak:.9,by:k?-.3:.3,kasG:1}); for(let i=0;i<9;i++) an(.3+i*.4,()=>m.at("puf",44,14,{vx:2,vy:-11,g:0,o:1.3,r:2.4})) },
  kitap(s,h,S,an,m){ yakin(S,0,40,2.3); Object.assign(h,{gy:.95,gx:((s*.9)%1)*1.4-.7,kapak:.18,by:-.7,agizEn:4,agizK:1.4,kasY:3}); S.numara=1; if(s>2.7) Object.assign(h,{gx:0,gy:-.3,agizA:5,agizEn:5,kasY:7}) },
  telefon(s,h,S,an,m){ yakin(S,70,-6,1.5,.15); Object.assign(h,{gx:.8,gy:-.1,bx:-.4,egim:-.09,kapakR:s>.9&&s<2?1.12:0,agizEn:10,agizK:5,yanak:.9}); S.flas=s>1.4&&s<1.8?1-(s-1.4)/.4:0; if(s>2){ h.parilti=1.4; h.agizA=5 } an(1.4,()=>m.cal("cek")) },
  kumanda(s,h,S,an,m){ yakin(S,58,22,1.6,-.3+Math.sin(s*4)*.05); Object.assign(h,{gx:-.6,gy:-.2,bx:-.3,agizEn:7,agizK:2,kapak:.1}); S.isik=Math.floor(s/.55)%6; for(let i=1;i<6;i++) an(i*.55,()=>{ m.kirpT=[m.t,m.t]; m.v.esne+=.7; m.cal([500+i*90]) }) },
  makas(s,h,S,an,m){ yakin(S,62+Math.sin(s*14)*.5,16,1.4,Math.PI); bakEsya(h,S); Object.assign(h,{boy:1.14,parilti:.65,ter:1,kasY:5,kasA:-.2,agizEn:9,agizK:-.6,bx:-.8,egim:Math.sin(s*30)*.008}) },
  sise(s,h,S,an,m){ salla(s,h,S,an,m) }, kutu(s,h,S,an,m){ salla(s,h,S,an,m) },
  paket(s,h,S,an,m){ const k=s<2.2; yakin(S,66+(k?Math.sin(s*26)*3:0),2,1.5,k?Math.sin(s*26)*.1:0); Object.assign(h,{gx:k?-.4:.9,gy:k?-.6:.1,bx:-.1,egim:k?.15:0,kasFark:k?7:0,uyku:0,agizEn:4,agizK:1,parilti:k?1:1.4}); if(!k) Object.assign(h,{agizA:6,agizEn:7,kasY:5}); an(.2,()=>m.cal("dusun")); an(2.2,()=>m.cal("selam")) },
};
function salla(s,h,S,an,m){                                                   // içeceği sallar, köpürünce suçlu suçlu bakar
  const k=s>.3&&s<1.5; yakin(S,62,10+(k?Math.sin(s*30)*5:0),1.5,k?Math.sin(s*30)*.15:0); bakEsya(h,S);
  Object.assign(h,k?{agizEn:10,agizK:5,agizA:4,kasY:4,bx:-.5}:s<2.4?{boy:1.2,parilti:.6,agizEn:4,agizA:6,kasY:7,bx:-.9}:{gx:-.3,gy:-.3,agizEn:9,agizK:3,yanak:1.6,kasA:-.2,bx:-.5});
  for(let i=0;i<7;i++) an(1.5+i*.1,()=>m.at("puf",62+(i%3-1)*4,-8,{vx:(i%3-1)*14,vy:-26,g:46,o:.9,r:3})); an(1.5,()=>{ m.v.by-=8; m.cal("fis") });
}
// Karakterler. ton/tempo: ses, yay: hareketin çevikliği, durus: beklerken yüze eklenen, duygu: gücün katı, bos: seçim ağırlığı, ara: iki hareket arası, uyku: kaç sn sonra uyur
const KARAKTERLER={
  dengeli:{ad:"Dengeli",ne:"Her şeyden biraz.",ton:1,tempo:1,yay:1,durus:{},duygu:{},bos:{},ara:1,uyku:150,kirp:[1,1],durt:4},
  neseli:{ad:"Neşeli",ne:"Çabuk sevinir, yerinde duramaz, çok dans eder.",ton:1.13,tempo:.9,yay:1.22,durus:{agizK:1.3,agizEn:1,yanak:.2,parilti:.14,kasY:1},duygu:{sevinc:1.4,uzuntu:.6,kizgin:.5,saskin:1.2},bos:{dans:3,dansDisko:3,dansRobot:2,muzik:2,jonglor:2,alkis:4,kasOyna:2,sikil:0,uyukla:.1,esne:.3},ara:.7,uyku:240,kirp:[.85,.9],durt:7},
  uykucu:{ad:"Uykucu",ne:"Ağır hareket eder, sık esner, fırsat buldukça uyuklar.",ton:.85,tempo:1.4,yay:.62,durus:{kapak:.22,kasY:-1,agizEn:-1.5,agizK:-1,by:.14,parilti:-.08},duygu:{sevinc:.75,saskin:.7,kizgin:.7},bos:{uyukla:6,esne:5,hayal:3,gerin:3,sakiz:.3,dans:.1,dansDisko:0,dansRobot:0,jonglor:.1,alkis:0},ara:1.35,uyku:70,kirp:[.8,2.1],durt:6},
  huysuz:{ad:"Huysuz",ne:"Kaşları çatık, çabuk kızar. Okşarsan yumuşar ama belli etmez.",ton:.78,tempo:1.05,yay:.95,durus:{kasA:.13,kasY:-2,aci:.06,kapak:.07,agizK:-3.4,agizEn:-1,yanak:-.15},duygu:{sevinc:.6,kizgin:1.55,utanc:1.2},bos:{tempo:5,kizginGul:2.5,sikil:3,cene:2,dans:.05,dansDisko:0,dansHalay:.1,dansVals:0,dansRobot:.1,muzik:.3,alkis:0,kalpYap:0,seniGoster:.1,sinek:2},ara:1.1,uyku:140,kirp:[1.2,1.1],durt:2},
  utangac:{ad:"Utangaç",ne:"Göz göze gelince kızarır, kitap okumayı ve hayal kurmayı sever.",ton:1.22,tempo:1.05,yay:.9,durus:{yanak:.5,agizEn:-2,kasA:-.07,gy:.12,egim:.03,boyut:-.03},duygu:{utanc:1.45,korku:1.3,sevinc:.85,kizgin:.4},bos:{utan:2.5,oku:3,hayal:3,yabanci:1.5,kelebek:2,dans:.3,dansDisko:.1,dansVals:2,seniGoster:0,tamamdir:.4},ara:1.15,uyku:150,kirp:[.8,1],durt:5},
};
// Dereceli duygular: [az, orta, çok]. Aradaki değerler karıştırılır, böylece duygu birden bitmez, basamak basamak söner.
const DUYGULAR={
  sevinc:{ad:"Sevinç",ses:["hm","oldu","sevinc"],d:[{agizK:4.6,agizEn:10,yanak:.6,kasY:1.5,parilti:1.12},{agizK:5,agizEn:11,agizA:5,dis:1,yanak:.9,kasY:3.5,parilti:1.35,mutlu:.22},{agizK:5,agizEn:12.5,agizA:10,dis:1,yanak:1.25,kasY:5,mutlu:1}]},
  uzuntu:{ad:"Üzüntü",ses:["ic","yok","uzgun"],d:[{agizK:.6,agizEn:7,kasA:-.12,gy:.2,yanak:.2},{agizK:-2.6,agizEn:7,kasA:-.28,aci:-.14,kapak:.12,gy:.45,by:.25,yanak:0},{agizK:-4,agizEn:7.5,buk:1,kasA:-.38,aci:-.24,kapak:.18,gy:.4,by:.55,parilti:1.5,yanak:0}]},
  kizgin:{ad:"Kızgınlık",ses:["hih","hih","dur"],d:[{agizK:-.4,agizEn:7,kasA:.12,kasY:-1.5},{agizK:-2,agizEn:7,kasA:.27,aci:.16,kapak:.16,kasY:-3.5,yanak:.7},{agizK:-2.6,agizEn:10,agizA:3.6,dis:1,kasA:.42,aci:.32,kapak:.28,kasY:-5,yanak:1.3}]},
  korku:{ad:"Korku",ses:["hm","soru","irkil"],d:[{kasA:-.1,kasY:2,agizK:.4,agizEn:6,parilti:.9},{kasA:-.24,kasY:5,boy:1.1,parilti:.72,agizK:-.8,agizEn:6,buk:.6,yanak:0},{kasA:-.32,kasY:8,boy:1.24,en:1.06,parilti:.45,agizK:0,agizEn:8,agizA:6,dis:1,ter:1,yanak:0,boyut:.9}]},
  saskin:{ad:"Şaşkınlık",ses:["hm","soru","buldum"],d:[{kasY:3,kasFark:2,agizEn:6,agizK:1},{kasY:6,boy:1.1,agizEn:4,agizA:3,agizK:.5,parilti:1.1},{kasY:9,boy:1.26,en:1.08,agizEn:5,agizA:9,agizK:0,parilti:.85,boyut:1.05}]},
  utanc:{ad:"Utanma",ses:["hm","oksa","hihi"],d:[{yanak:.9,agizK:3,agizEn:7,gx:.25},{yanak:1.4,agizK:3,agizEn:6,gx:.6,gy:.35,egim:.06,kasA:-.1},{yanak:1.95,agizK:3.4,agizEn:5,gx:.85,gy:.6,egim:.12,kasA:-.18,kapak:.24,by:.35}]},
};
function duyguKat(h,ad,s){                                                   // s: 0..1
  const L=DUYGULAR[ad].d, q=kis(s,0,1)*3, i=Math.min(2,Math.floor(q)), u=q-i, A=i?L[i-1]:null, B=L[i], anahtar=new Set([...Object.keys(B),...(A?Object.keys(A):[])]);
  for(const k of anahtar){ const a=A&&k in A?A[k]:h[k], b=k in B?B[k]:h[k]; h[k]=ara(a,b,u) }
}
// Kısa davranışlar: [ad, süre, oynatan]
const HUYLAR = {
  esne:{ad:"Esne",sure:2.6,f(s,h,S,an,m){ const q=Math.sin(Math.PI*s/2.6)**1.4; Object.assign(h,{agizEn:5+4*q,agizA:15*q,agizK:1,kasY:7*q,boy:1-.8*q,egim:-.09*q,by:-.5*q,yanak:.6,gx:0,gy:0}); an(.5,()=>m.cal("esne")) }},
  islik:{ad:"Islık çal",sure:3.4,f(s,h,S,an,m){ Object.assign(h,{agizEn:2.4,agizA:2.6+Math.sin(s*12)*.6,agizK:.4,gx:.75,gy:-.75,kasY:3,egim:Math.sin(s*3.8)*.07,bx:Math.sin(s*3.8)*.25});
    [.3,.8,1.3,2,2.5].forEach((T,i)=>an(T,()=>{ m.at("nota",26,27,{vx:44,vy:-17,g:0,o:1.6,r:4.4}); m.cal([[784],[988],[880],[1175],[988]][i]) })) }},
  sinek:{ad:"Sinek gelsin",sure:5.6,f(s,h,S,an,m){
    let x=Math.sin(s*2.1)*70, y=-14+Math.sin(s*3.7)*22; const g=1-yum(0,.7,s); x-=g*70;
    const kon=yum(2,2.5,s)*(1-yum(4,4.3,s)); x=ara(x,m.ox||0,kon); y=ara(y,(m.oy||0)+8,kon); const k=yum(4.3,5.4,s); x+=k*150; y-=k*50;
    S.sinek={x,y,kon:kon>.98}; h.gx=kis(x/60,-1,1)*(1-kon); h.gy=ara(kis((y+7)/36,-1,1),.75,kon); h.sasi=kon; h.kasY=3;
    if(kon>.9) Object.assign(h,{agizEn:4,agizK:-1,kasA:-.2});
    if(s>3.7&&s<4.3){ h.egim=Math.sin(s*38)*.12; h.boy=.25; h.sasi=0 } if(s>4.6) Object.assign(h,{agizK:4.5,yanak:.6});
    an(.1,()=>m.cal("viz")); an(3.7,()=>m.cal("hapsu")) }},
  sikil:{ad:"Sıkıl",sure:5,f(s,h,S,an,m){ const q=yum(0,.8,s)*(1-yum(4.5,5,s)); Object.assign(h,{kapak:.42*q,kasY:-3*q,gx:s<2.6?-.7:.7,gy:.45,agizEn:7,agizK:-.8,by:s<1.1?-.7:.9*q,egim:.08*q,yanak:.2,parilti:.85});
    if(s>1.1&&s<1.7) Object.assign(h,{agizEn:3,agizA:3}); an(1.1,()=>{ m.at("puf",14,31,{vx:30,vy:4,g:0,o:1,r:4}); m.cal("ic") }) }},
  utan:{ad:"Utan",sure:3,f(s,h,S,an,m){{ const k=s<.35?0:s<1.6?1:s<2.1?.45:s<2.7?1:0; if(k) S.eller=[-1,1].map(i=>({ustte:1,x:(m.ox||0)+8+i*(k===1?27:36),y:k===1?8:18,d:-i*.12,i,poz:k===1?"dur":"acik",b:1.05})) }  const kac=!(s>1.6&&s<2.1); Object.assign(h,{yanak:1.8,gx:kac?.8:0,gy:kac?.55:0,kapak:.16,kasA:-.16,agizEn:5,agizK:3,egim:.12,bx:.35,boyut:.95}) }},
  irkil:{sakli:1,ad:"İrkil",sure:1.5,f(s,h,S,an,m){ Object.assign(h,{en:1.12,boy:1.24,parilti:.55,kasY:8,agizEn:3.6,agizA:6.5,agizK:0,boyut:s<1.05?.84:1,egim:s<.6?Math.sin(s*60)*.025:0,yanak:.1}); an(.01,()=>{ m.v.by-=12; m.cal("irkil") }) }},
  huysuz:{ad:"Huysuzlan",sure:5,f(s,h,S,an,m){ Object.assign(h,{kapak:.3,aci:.28,kasA:.38,kasY:-4,agizEn:5,agizK:-3.4,yanak:1.3,gx:-.85,gy:-.1,bx:-.5,egim:-.08}); if(s>2.2&&s<2.8) h.gx=.1; an(.12,()=>{ m.v.esne-=2; m.at("puf",-30,30,{vx:-30,vy:2,g:0,o:.9,r:4}); m.cal("hih") }) }},
  durbun:{ad:"Uzağa bak",sure:3.6,f(s,h,S,an,m){ h.durbun=s<3?1:0; Object.assign(h,{gx:s<1.6?-.8:.8,gy:-.1,bx:s<1.6?-.8:.8,kasG:s<3?0:1,agizEn:4,agizK:.6}); an(.05,()=>m.cal("kararli")) }},
  muzik:{ad:"Müzik",sure:7.4,f(s,h,S,an,m){ const v=s*Math.PI/.46, z=Math.abs(Math.sin(v)); S.kulaklik=yum(0,.4,s)*(1-yum(7,7.4,s)); S.ritim=1;
    Object.assign(h,{mutlu:s%3.68>1.84?1:0,by:.5-z*.9,egim:Math.sin(v)*.11,bx:Math.sin(v)*.4,esne:.93+z*.1,agizEn:8+z*2,agizK:4.5,agizA:z*5,gx:0,gy:0,yanak:.8});
    [523,659,784,659,587,698,880,698,523,659,784,1047,988,784,659].forEach((f,i)=>an(.3+i*.46,()=>{ m.cal([f]); if(i%2) m.at("nota",i%4>1?70:-70,10,{vx:(i%4>1?1:-1)*10,vy:-26,g:0,o:1.5,r:4}) })) }},
  cee:{ad:"Ce-e yap",sure:4.2,f(s,h,S,an,m){ const ac=yum(2.1,2.35,s), q=yum(0,.45,s)*(1-yum(3.4,4,s)); const y=ara(80,-4,q);
    S.eller=[-1,1].map(i=>({ustte:1,x:i*(33+ac*50),y:y-(ac*10),d:i*(ac*.5-.05),i})); Object.assign(h,{gx:0,gy:0,agizEn:6,agizK:3}); if(s>2.1) Object.assign(h,{boy:s<2.7?1.15:1,mutlu:s>2.8?1:0,agizEn:11,agizA:10,agizK:4,kasY:6,yanak:1,by:-.4*Math.abs(Math.sin(s*8))});
    if(s>1.2&&s<1.6) S.eller[1].x+=10; an(2.12,()=>{ m.v.esne+=2.4; m.sac("yildiz",8,0,0,170); m.cal("cee") }) }},
  acilis:{gizli:1,sure:5.4,f(s,h,S,an,m){ h.perde=s<.15?1:0; Object.assign(h,{gx:0,gy:0,by:0,agizEn:7,agizK:2});
    m.tekGoz=[s<.7?1:s<1.5?ara(1,0,yum(.7,1,s)):0, s<1.7?1:ara(1,0,yum(1.7,1.95,s))]; h.kasG=s<1?0:1; if(s>1&&s<1.7){ h.gx=.7; h.agizK=0 }
    if(s>2.3){ const q=yum(2.3,2.7,s)*(1-yum(4.8,5.3,s)); S.eller=[{x:86,y:ara(80,2,q),d:Math.sin(s*11)*.35,i:1}]; Object.assign(h,{bx:-.4,agizK:5,agizEn:10,yanak:.9,kasY:3}) }
    an(.72,()=>m.cal([392])); an(1.72,()=>m.cal([523])); an(2.4,()=>{ m.soyle("Merhaba, ben senin robotunum!"); m.cal([659,784,1047]) }) },son(m){ m.tekGoz=null }},
  kapanis:{gizli:1,sure:4.4,f(s,h,S,an,m){ const q=yum(0,.4,s)*(1-yum(2,2.4,s)); S.eller=[{x:86,y:ara(80,2,q),d:Math.sin(s*11)*.35,i:1}]; Object.assign(h,{bx:s<2.2?-.4:0,gx:0,gy:0,agizK:5,agizEn:9,yanak:.8});
    if(s>2.3) Object.assign(h,{uyku:1,agizEn:5,agizK:2,by:.4}); h.perde=s>2.9?1:0; an(.3,()=>{ m.soyle("Görüşürüz!"); m.cal("hosca") }); an(2.4,()=>m.cal([392,330,262])) },son(m){ m.p.uyku=1; m.p.perde=1; m.durum("uyku"); m.olay?.("kapandi") }},
  sayac:{gizli:1,sure:12,f(s,h,S,an,m){{ const n=(m.H?.sure||12)-2.4-s; if(n>0&&n<=3) S.eller=[{x:86,y:22,d:.08,i:1,poz:["isaret","iki","uc"][Math.ceil(n)-1],b:1.15}]; else if(n<=0) S.eller=[-1,1].map(i=>({x:i*84,y:22+Math.sin(s*20+i)*6,d:i*.2+Math.sin(s*24)*.2,i})) }  const n=m.H?.sure-2.4, k=n-s; S.gozTur="sayac"; S.sayi=Math.max(0,Math.ceil(k)); h.gozD=k>-.15?1:0; Object.assign(h,{gx:0,gy:0,agizEn:6,agizK:k<4?0:2,kasY:k<4?5:2});
    const f=k-Math.floor(k); if(k>0&&f>.9) h.esne=1.06; if(k<=0){ Object.assign(h,{unlem:1,egim:Math.sin(s*38)*.07,agizA:9,agizEn:9,kasY:7}) }
    for(let i=1;i<=3;i++) an(n-i,()=>m.cal([660])); an(n,()=>{ m.v.by-=9; m.cal([1047,1047,1047,1319]); m.olay?.("sayac") }) }},
  tkm:{gizli:1,sure:4.6,f(s,h,S,an,m){ const O=m.oyun; if(!O) return; S.tkm={...O,acik:s>1.45,y:s<1.45?-Math.abs(Math.sin(s*Math.PI/.48))*12:0}; h.boyut=.86; h.by=.3; h.gx=0; h.gy=.2;
    if(s<1.45) Object.assign(h,{kapak:.18,aci:.15,kasA:.2,agizEn:6,agizK:1.5}); else if(s>1.9){ Object.assign(h,O.sonuc==="ben"?{kapak:.28,kasFark:7,agizEn:10,agizK:5,agizA:4,dil:s>2.4?1:0,egim:-.08,yanak:.8}:O.sonuc==="sen"?{kapak:.2,aci:-.24,kasA:-.32,agizEn:6,agizK:-3.5,gx:-.7}:{boy:1.14,kasY:6,agizEn:4,agizA:6}) } else h.gx=s<1.7?-.8:.8;
    [.24,.72,1.2].forEach(T=>an(T,()=>m.cal([330]))); an(1.45,()=>{ m.v.esne+=1.6; m.cal([660]) }); an(1.95,()=>m.cal(O.sonuc==="ben"?[523,659,784]:O.sonuc==="sen"?[392,330,262]:[440,440])) }},
  yaris:{gizli:1,sure:40,f(s,h,S,an,m){ const O=m.oyunY; if(!O) return; const z=kis(s/O.T,0,1); m.sonraki=m.t+3;
    if(!O.bitti&&s>=O.T) m.yarisBit("sen"); if(!O.bitti) Object.assign(h,{boy:1.1+z*.12,en:1.05+z*.06,parilti:1.1-z*.5,gx:0,gy:0,kasY:2+z*7,ter:z>.45?1:0,yanak:.35+z*1.2,agizEn:6+z*4,agizK:-z*2.4,egim:z>.6?Math.sin(s*44)*(z-.6)*.07:0});
    else Object.assign(h,O.bitti==="ben"?{mutlu:1,agizEn:11,agizA:9,agizK:5,yanak:1,by:-.4*Math.abs(Math.sin(s*8))}:s-O.b<.7?{boy:.06,kasA:-.3,agizEn:9,agizK:-1}:{kapak:.1,kasA:-.2,agizEn:7,agizK:3,yanak:1.3}) }},
  dilli:{ad:"Dil çıkar",sure:2,f(s,h,S,an,m){ Object.assign(h,{dil:s>.15&&s<1.7?1:0,kapakR:1.12,kapak:.05,agizEn:10,agizA:5,agizK:4,egim:.1+Math.sin(s*9)*.03,gx:0,gy:0}); an(.15,()=>m.cal("dilli")) }},
  buk:{ad:"Dudak bük",sure:3,f(s,h,S,an,m){ Object.assign(h,{buk:1,agizEn:7,agizK:-3,kasA:-.36,aci:-.2,kapak:.1,parilti:1.45,gy:-.2,gx:0,by:.5,yanak:.5}); an(.2,()=>m.cal("uzgun")) }},
  basdon:{sakli:1,ad:"Başı dönsün",sure:3.6,f(s,h,S,an,m){ const q=1-yum(2.6,3.5,s); S.gozTur="spiral"; h.gozD=s<2.9?1:0; Object.assign(h,{gx:0,gy:0,agizEn:9,agizK:-1,buk:q>.4?1:0,yanak:.6,kasA:-.2,kasY:3}); h.egim+=Math.sin(s*5)*.16*q; h.bx+=Math.sin(s*2.5)*.7*q; S.donen=q; an(.05,()=>m.cal("basdon")); an(3,()=>{ m.v.egim+=4; m.cal("oh") }) }},
  oh:{sakli:1,ad:"Oh çek",sure:1.9,f(s,h,S,an,m){ Object.assign(h,s<.75?{boy:1.08,kasY:5,agizEn:4,agizA:4,by:-.4}:{uyku:1,agizEn:8,agizK:4,agizA:0,by:.6,yanak:.8}); an(.8,()=>{ m.at("puf",16,31,{vx:30,vy:5,g:0,o:1,r:4}); m.cal("oh") }) }},
  havalan:{sakli:1,ad:"Havalansın",sure:2.6,f(s,h,S,an,m){ Object.assign(h,s<.7?{boy:1.24,en:1.08,parilti:.7,kasY:8,agizEn:4,agizA:7,by:.8,gy:.9}:{mutlu:s>1.5?1:0,parilti:1.4,kasY:5,agizEn:11,agizA:9,agizK:4,dis:1,by:-.4+Math.sin(s*5)*.25}); h.egim+=s>.7?Math.sin(s*4)*.07:0;
    if(s>.5) S.eller=[-1,1].map(i=>({x:i*84,y:34+Math.sin(s*9+i)*5-6,d:i*(.5+Math.sin(s*9)*.25),i})); an(.03,()=>m.cal("irkil")); an(.8,()=>m.cal("yupi")) }},
  carp:{sakli:1,ad:"Çarpsın",sure:1.9,f(s,h,S,an,m){ Object.assign(h,s<.5?{boy:.12,kasA:.4,kasY:-5,agizEn:10,agizK:-1,dis:1,agizA:4}:{kapakR:.22,kapak:.25,kasA:-.2,agizEn:6,agizK:-2.6,ter:1}); S.yildizlar=1-yum(1.3,1.9,s); an(.02,()=>{ m.v.bx+=(m.yanH>0?1:-1)*9; m.v.esne-=3; m.vur(1.6); m.cal("of") }) }},
  dusus:{gizli:1,sure:1.3,f(s,h,S,an,m){ Object.assign(h,{boy:1.3,en:1.15,parilti:.4,kasY:9,agizEn:9,agizA:15,agizK:0,by:-.9,yanak:0}); h.egim+=Math.sin(s*50)*.03; S.eller=[-1,1].map(i=>({x:i*82,y:8+Math.sin(s*30+i)*4,d:i*.4,i})); an(.02,()=>m.cal("ciglik")) }},
  // danslar
  dansRobot:{ad:"Robot dansı",g:"dans",sure:7,f(s,h,S,an,m){ const B=.44, k=Math.floor(s/B), u=(s-k*B)/B, P=[[0,0],[-.9,.08],[-.9,-.06],[.9,-.08],[.9,.06],[0,0],[0,.1],[0,-.1]][k%8], vur=u<.18?1:0;       // kesik kesik, her vuruşta yeni duruş
    Object.assign(h,{bx:P[0],egim:P[1],gx:P[0],gy:k%4===3?-.5:.1,by:k%2?.35:-.1,esne:vur?.95:1,agizEn:9,agizK:k%2?0:.2,agizA:vur?4:0,dis:1,kapak:k%8>5?.3:.08,kasFark:k%8===4?9:0,boyut:.92});
    const d=[[24,.1,-10,-.1],[-6,.9,24,0],[-6,1.4,10,.3],[24,0,-6,-.9],[10,-.3,-6,-1.4],[4,.1,4,-.1],[-14,0,30,0],[30,0,-14,0]][k%8]; S.eller=[{x:-82,y:d[0],d:d[1]*.6,i:-1,poz:k%2?"dur":"yumruk"},{x:82,y:d[2],d:d[3]*.6,i:1,poz:k%2?"yumruk":"dur"}]; if(s>6.4) S.eller=undefined;
    for(let i=0;i<15;i++) an(.02+i*B,()=>{ m.cal(i%2?"sak":"davul"); m.cal([[220,330],[220],[262,392],[220]][i%4]) }) }},
  dansVals:{ad:"Vals",g:"dans",sure:9,f(s,h,S,an,m){ const v=s*TAU/2.7, q=yum(0,.6,s)*(1-yum(8.2,8.8,s)); Object.assign(h,{bx:Math.sin(v)*1.15*q,by:.2-Math.abs(Math.cos(v))*.45,egim:Math.sin(v-.5)*.13*q,gx:Math.sin(v+.4)*.4,gy:-.1,mutlu:Math.sin(v/2)>.2?1:0,agizEn:9,agizK:4.6,yanak:1,parilti:1.3,boyut:.93});
    S.eller=q>.02?[{x:-74+Math.sin(v)*14,y:ara(90,14-Math.cos(v)*8,q),d:.25,i:-1},{x:74+Math.sin(v)*14,y:ara(90,6+Math.cos(v)*8,q),d:-.2,i:1}]:undefined; const N=[523,659,784,698,659,587,587,698,880,784,698,659,494,587,698,659,587,523,440,523,659,587,523,494,523,659,784];
    for(let i=0;i<19;i++) an(.15+i*.45,()=>{ m.cal([N[i]]); if(i%3===0){ m.cal([N[i]/4]); m.at("nota",(i%2?1:-1)*66,6,{vx:(i%2?1:-1)*8,vy:-20,g:0,o:1.6,r:4}) } }) }},
  dansHalay:{ad:"Halay",g:"dans",sure:8,f(s,h,S,an,m){ const B=.4, v=s*Math.PI/B, z=Math.abs(Math.sin(v)), k=Math.floor(s/B)%4, q=yum(0,.4,s)*(1-yum(7.3,7.8,s)); Object.assign(h,{bx:(k<2?-.35:.45)+Math.sin(v)*.12,by:.4-z*.85,egim:(k<2?-.05:.06),esne:.94+z*.09,gx:.4,gy:-.25,agizEn:12,agizA:7+z*3,agizK:5,dis:1,yanak:1.1,mutlu:s%3.2>1.9?1:0,kasY:5,boyut:.92});
    const x=78, y=ara(90,-2-z*7,q), d=Math.sin(s*TAU/.8)*.3; S.eller=[{x,y,d,i:1,poz:"yumruk"},{x:-86,y:ara(90,30-z*6,q),d:-.12,i:-1,poz:"yumruk"}]; S.mendil={x:x+Math.sin(d)*16,y:y-14*1.25,q,w:s};
    const N=[440,494,523,494,440,392,440,440,523,587,659,587,523,494,440,392,440,494,523,440]; for(let i=0;i<19;i++) an(.05+i*B,()=>{ m.cal(i%4===0?"davul":i%4===2?"davul2":"sak"); m.cal([N[i]]) }) }},
  dansDisko:{ad:"Disko",g:"dans",sure:8,f(s,h,S,an,m){ const B=.48, k=Math.floor(s/B), v=s*Math.PI/B, z=Math.abs(Math.sin(v)); S.disko=yum(0,.5,s)*(1-yum(7.4,7.9,s)); S.zemin=["#7a6bd0","#4d9bd6","#d977b8","#e59a4f"][Math.floor(k/4)%4]; const u=k%2;
    Object.assign(h,{bx:(k%4<2?1:-1)*.5*(1-z*.3),by:.4-z*.6,egim:(k%4<2?.1:-.1),gx:u?.7:-.3,gy:u?-.7:.4,agizEn:11,agizA:5,agizK:5,dis:1,kapak:.14,kasFark:5,parilti:1.6,boyut:.9});
    if(s<7.3) S.eller=[u?{x:80,y:-2,d:.35,i:1,poz:"isaret"}:{x:84,y:34,d:-.75,i:1,poz:"isaret"},{x:-80,y:32-z*4,d:-.2,i:-1,poz:"yumruk"}];
    const BAS=[110,110,131,147,98,98,123,147]; for(let i=0;i<16;i++) an(.02+i*B,()=>{ m.cal("davul"); m.cal([BAS[i%8]*2,BAS[i%8]*2]); if(i%2) m.cal("sak") }); for(let i=0;i<16;i++) an(.26+i*B,()=>m.cal("tik")) }},
  iyiGeceler:{gizli:1,sure:4.6,f(s,h,S,an,m){ const q=Math.sin(Math.PI*kis(s/2.2,0,1))**1.4; Object.assign(h,{agizEn:5+4*q,agizA:14*q,agizK:2,boy:1-.8*q,kasY:6*q,kapak:.2,gx:0,gy:0}); if(s>2.3){ const e=yum(2.3,2.7,s)*(1-yum(4,4.4,s)); S.eller=[{x:86,y:ara(80,10,e),d:Math.sin(s*9)*.28,i:1}]; Object.assign(h,{kapak:.34,agizEn:8,agizK:4,yanak:.8}) } if(s>4) h.uyku=1; an(.2,()=>m.cal("esne")); an(2.4,()=>{ m.soyle("İyi geceler."); }) },son(m){ m.durum("uyku"); m.degisti?.("uyku") }},
  // eller
  tamamdir:{ad:"Başparmak yukarı",g:"el",sure:2.4,f(s,h,S,an,m){ S.eller=[{x:78,y:16-(s>.4&&s<.9?8*Math.sin((s-.4)*TAU):0),d:.06,i:1,poz:"basparmak",b:1.2}]; Object.assign(h,{gx:0,gy:0,kapakR:s>.6&&s<1.7?1.12:0,agizEn:11,agizK:5,agizA:4,dis:1,egim:.07,yanak:.8}); an(.5,()=>{ m.at("yildiz",70,-14,{vx:0,vy:0,g:0,o:.6,r:6}); m.cal("oldu") }) }},
  kalpYap:{ad:"Kalp yap",g:"el",sure:3.6,f(s,h,S,an,m){ const q=yum(.1,.8,s); S.eller=[-1,1].map(i=>({x:i*ara(58,16,q),y:34,d:i*(1-q)*.5,i,poz:q>.5?"kalp":"acik",b:1.1})); if(s<3.2){ S.kalpQ=yum(.8,1.1,s); S.kalpX=0; S.kalpY=31 } Object.assign(h,{gx:0,gy:s<.9?.7:0,by:-.75,boyut:.95,agizG:0,mutlu:s>1.6?1:0,yanak:1.5,parilti:1.5}); an(1,()=>{ m.sac("kalp",5,0,12,110); m.cal("oksa") }) }},
  sayar:{ad:"Parmakla say",g:"el",sure:4.4,f(s,h,S,an,m){ const k=s<.5?-1:Math.min(2,Math.floor((s-.5)/.85)); S.eller=[{x:80,y:20-(k>=0?Math.max(0,1-((s-.5)%.85)*5)*7*(s<3?1:0):0),d:.05,i:1,poz:k<0?"yumruk":["isaret","iki","uc"][k],b:1.2}]; Object.assign(h,{gx:s<3?.8:0,gy:s<3?.05:0,kasY:3,agizEn:k>=0&&(s-.5)%.85<.3?6:8,agizA:k>=0&&s<3&&(s-.5)%.85<.3?6:0,agizK:3}); if(s>3.1) Object.assign(h,{agizEn:11,agizA:6,agizK:5,dis:1,kasY:5}); [.5,1.35,2.2].forEach((T,i)=>an(T,()=>m.cal([[440],[523],[659]][i]))); an(3.1,()=>m.cal("oldu")) }},
  seniGoster:{ad:"Gözüm sende",g:"el",sure:3.4,f(s,h,S,an,m){ const v=s>.35&&s<1.5?Math.abs(Math.sin((s-.35)*Math.PI/.575)):0, uz=yum(1.5,1.8,s); S.eller=[{ustte:1,x:ara(84-v*7,80,uz),y:ara(20,30,uz),d:ara(-.62,.05,uz)+(s>1.9&&s<2.7?Math.sin((s-1.9)*15)*.12:0),i:1,poz:s<1.6?"iki":"isaret",b:ara(1,1.32,uz)}];      // iki parmak gözüne, sonra sana
    Object.assign(h,{gx:0,gy:0,kapak:.26,kasFark:6,kasA:.08,agizEn:8,agizK:1.2,boyut:ara(1,1.1,uz),egim:-.05,parilti:1.1}); if(s>2.7) Object.assign(h,{kapak:0,kapakR:1.12,agizEn:11,agizK:5,agizA:4,dis:1}); an(.62,()=>m.cal("tik")); an(1.2,()=>m.cal("tik")); an(1.75,()=>{ m.v.esne-=1; m.cal("hih") }); an(2.7,()=>m.cal("hihi")) }},
  cene:{ad:"Çenesini kaşı",g:"el",sure:3.6,f(s,h,S,an,m){ S.eller=[{x:(m.ox||0)+9+Math.sin(s*9)*2.4,y:46+(m.oy||0)+Math.sin(s*18)*.8,d:-.45,i:1,poz:"isaret",b:.95}]; Object.assign(h,{gx:s<1.8?-.6:.5,gy:-.6,kasFark:6,kapak:.14,agizEn:5,agizK:-.8,egim:-.06,by:-.35}); if(s>2.7){ S.eller=[{x:76,y:18,d:.05,i:1,poz:"isaret",b:1.15}]; Object.assign(h,{gx:0,gy:0,kapak:0,kasFark:0,kasY:6,boy:1.12,agizEn:9,agizA:6,agizK:4,by:0}) } an(.2,()=>m.cal("dusun")); an(2.75,()=>{ m.at("yildiz",76,-22,{vx:0,vy:0,g:0,o:.6,r:7}); m.cal("buldum") }) }},
  alkis:{ad:"Alkışla",g:"el",sure:3.4,f(s,h,S,an,m){ const v=Math.abs(Math.sin(s*Math.PI/.3)), q=s<2.9?1:0; if(q) S.eller=[-1,1].map(i=>({x:i*(15+v*22),y:37,d:-i*(.35-v*.2),i,poz:"dur",b:1.05})); Object.assign(h,{gx:0,gy:0,mutlu:s>.5?1:0,agizEn:10,agizA:7,agizK:5,dis:1,yanak:1,by:-.75-v*.12}); for(let i=1;i<10;i++) an(i*.3,()=>{ m.at("yildiz",(i%3-1)*16,18,{vx:(i%3-1)*30,vy:-20,g:20,o:.4,r:3.4}); m.cal("sak") }) }},
  selamDur:{ad:"Selam dur",g:"el",sure:2.6,f(s,h,S,an,m){ if(s<1.9) S.eller=[{ustte:1,x:88,y:-10,d:-1.02,i:1,poz:"dur",b:.95}]; Object.assign(h,{gx:0,gy:-.1,kasA:.12,kasY:-1,agizEn:8,agizK:.6,boy:1.05,by:-.15,esne:1.03}); if(s>1.9) Object.assign(h,{kasA:0,kasY:4,agizEn:10,agizK:5}); an(.35,()=>{ m.v.esne+=1.2; m.cal("kavra") }); an(1.95,()=>m.cal("kararli")) }},
  gulmeTut:{ad:"Gülmesini tut",g:"el",sure:4,f(s,h,S,an,m){ const v=Math.sin(s*26); if(s<2.6) S.eller=[{x:(m.ox||0)+4,y:35+(m.oy||0),d:-.25,i:1,b:1.05}]; Object.assign(h,s<2.6?{gx:s<1.3?.7:-.4,gy:-.2,uyku:s>1.5&&s<2.2?1:0,yanak:1+s*.4,kasA:-.18,kasY:3,agizG:0,by:v*.05*s}:{mutlu:1,agizEn:13,agizA:12,agizK:5,dis:1,yanak:1.4,by:-.45*Math.abs(Math.sin(s*9)),egim:Math.sin(s*9)*.06}); an(.4,()=>m.cal("hih")); an(1.3,()=>m.cal("hih")); an(2.6,()=>{ m.v.esne+=2.6; m.cal("hihi") }); an(3.2,()=>m.cal("hihi")) }},
  yilbasi:{ad:"Yılbaşı geri sayımı",g:"ozel",sure:17,f(s,h,S,an,m){ const k=10-(s-1); S.zemin="#7568c4";
    if(s<1) Object.assign(h,{gy:-.6,kasY:6,agizEn:9,agizA:5,agizK:4}); else if(k>0){ S.gozTur="sayac"; S.sayi=Math.ceil(k); h.gozD=1; Object.assign(h,{gx:0,gy:0,kasY:k<4?6:2,agizEn:k<4?5:8,agizA:k<4&&k%1>.7?6:0,agizK:3}); if(k%1>.88) h.esne=1.07; if(k<=3) S.eller=[{x:86,y:22,d:.06,i:1,poz:["isaret","iki","uc"][Math.ceil(k)-1],b:1.2}] }
    else { const q=-k; S.fisek=q; if(q<2.6){ S.gozTur="sayac"; S.yil=m.yeniYil(); h.gozD=1 } Object.assign(h,{gx:0,gy:-.2,mutlu:q>2.8&&q%2.4<1.4?1:0,parilti:1.6,agizEn:12,agizA:10,agizK:5,dis:1,yanak:1.2,kasY:5,by:-.3*Math.abs(Math.sin(s*6))}); S.eller=[-1,1].map(i=>({x:i*86,y:24+Math.sin(s*9+i)*8,d:i*.2+Math.sin(s*11)*.25,i,poz:q>3.4?"basparmak":"acik"})) }
    for(let i=1;i<=10;i++) an(i,()=>m.cal([i>7?880:587])); an(11,()=>{ m.v.esne+=3; m.sac("konfeti",36,0,-30,200); m.cal("sevinc") }); for(const [T] of FISEK) an(11+T,()=>m.cal("patla")); an(13,()=>m.sac("konfeti",20,0,-30,200)) }},
  // boş dururken: küçükler
  etraf:{ad:"Etrafa bakın",g:"bos",sure:3.4,f(s,h,S,an,m){ const k=s<.9?-.9:s<1.7?-.5:s<2.7?.9:0; h.gx=k; h.gy=s>.9&&s<1.7?-.6:.05; h.bx=k*.6; h.egim=k*.05; h.kasFark=k>.5?5:0; h.agizEn=6; h.agizK=1.4; an(2.7,()=>m.cal("hm")) }},
  kasOyna:{ad:"Kaş oynat",g:"bos",sure:2.4,f(s,h,S,an,m){ const k=Math.floor(s/.24); Object.assign(h,s<1.7?{gx:0,gy:0,kasY:k%2?-1:6,kasFark:k%2?7:-7,kapak:.12,agizEn:9,agizK:3.4,egim:.05}:{kasY:4,agizEn:11,agizK:5,agizA:4,dis:1}); an(1.7,()=>m.cal("hihi")) }},
  sisir:{ad:"Yanak şişir",g:"bos",sure:3.2,f(s,h,S,an,m){ const q=yum(.1,1.1,s)*(s<2.1?1:0); if(s<2.1) Object.assign(h,{yanak:.5+2.2*q,agizEn:3.4,agizK:-.4,agizA:0,en:1-.04*q,boy:1-.1*q,gx:Math.sin(s*3)*.5,gy:-.15,kasY:2+3*q,boyut:1+.04*q}); else Object.assign(h,{yanak:.6,agizEn:4,agizA:s<2.35?6:0,agizK:3}); an(2.1,()=>{ m.v.esne-=1.6; for(let i=0;i<4;i++) m.at("puf",(i-1.5)*3,30,{vx:(i-1.5)*18,vy:4+i%2*5,g:0,o:.8,r:3}); m.cal("fis") }) }},
  kokla:{ad:"Havayı kokla",g:"bos",sure:3.6,f(s,h,S,an,m){ const n=s<1.9?Math.max(0,Math.sin(s*13)):0; Object.assign(h,{gx:s<1.9?.55:-.2,gy:-.55,bx:s<1.9?.35:0,by:-.25-n*.18,agizEn:5-n*1.6,agizK:-.6+n*2,kasY:3+n*2,kasA:-.05}); if(s>2) Object.assign(h,{uyku:s<3?1:0,agizEn:9,agizK:5,yanak:.9,gy:0,by:.2}); [.1,.6,1.1,1.55].forEach(T=>an(T,()=>m.cal("kok"))); an(2.1,()=>m.cal("oksa")) }},
  gerin:{ad:"Gerin",g:"bos",sure:3.6,f(s,h,S,an,m){ const q=yum(.1,1.1,s)*(1-yum(2.1,2.5,s)); Object.assign(h,{esne:1+.13*q,by:-.5*q,boy:1-.88*q,kasY:6*q,agizEn:7+3*q,agizA:7*q,agizK:2,egim:Math.sin(s*2.6)*.07*q}); if(s<2.7) S.eller=[-1,1].map(i=>({ustte:1,x:i*(80-6*q),y:ara(60,-8,q)+Math.sin(s*24)*.8*q,d:-i*.25*q,i})); if(s>2.5) Object.assign(h,{agizEn:9,agizK:4.6,yanak:.8,uyku:s<3.2?1:0,by:.4}); an(.3,()=>m.cal("esne")); an(2.5,()=>m.cal("oh")) }},
  tempo:{ad:"Tempo tut",g:"bos",sure:3.8,f(s,h,S,an,m){ const v=Math.sin(s*Math.PI/.17); S.eller=[{x:68,y:37+Math.max(0,v)*-7,d:-.35+v*.05,i:1}]; Object.assign(h,{gx:s<2?-.75:.5,gy:s<2?-.5:.6,egim:-.05+Math.max(0,v)*.02,agizEn:5,agizK:0,kasFark:4,kapak:.12}); for(let i=0;i<10;i++) an(.34*i+.25,()=>m.cal("tik")) }},
  // boş dururken: büyükler
  uyukla:{ad:"Uyukla",g:"bos",sure:6.4,f(s,h,S,an,m){ const q=yum(0,2.6,s)-.55*yum(1.2,1.35,s)*(1-yum(1.5,2.2,s)); if(s<4){ Object.assign(h,{kapak:.2+.5*q,uyku:s>2.7?1:0,by:1.5*q,egim:.13*q,gx:0,gy:.5*q,agizEn:4.4,agizK:.8,agizA:s>3?2+Math.sin(s*3)*1.4:0,kasY:-2*q}); if(s>3) S.balonB=6*yum(3,3.9,s) } else if(s<4.8) Object.assign(h,{boy:1.24,parilti:.6,kasY:8,agizEn:4,agizA:5,by:-.5}); else Object.assign(h,{gx:s<5.4?-.8:.7,gy:0,yanak:1.4,kasA:-.15,agizEn:7,agizK:2.6}); an(4,()=>{ m.v.by-=13; m.cal("irkil") }); an(5.4,()=>m.cal("islik")) }},
  sakiz:{ad:"Sakız patlat",g:"bos",sure:6,f(s,h,S,an,m){ const c=s<1.2; if(c) Object.assign(h,{agizEn:6+Math.sin(s*12)*2,agizK:1+Math.sin(s*12)*2,gx:.3}); else if(s<3.7){ const q=yum(1.2,3.6,s)*(.9+.1*Math.sin(s*9)); S.sakiz=20*q; Object.assign(h,{by:-.75*q,agizEn:3,agizK:0,gx:0,gy:.55+.3*q,sasi:.75*q,kasY:3+4*q,boy:1+.1*q}) } else if(s<4.9){ S.yapis=1; Object.assign(h,{boy:s<4?.1:1.15,kasY:s<4?-3:6,parilti:.8,gx:0,gy:.6,sasi:s>4?.5:0,agizG:0}) } else Object.assign(h,{dil:s<5.6?1:0,agizEn:10,agizA:4,agizK:4,yanak:1.2,gx:0,gy:0}); an(3.7,()=>{ m.v.esne-=2; for(let i=0;i<8;i++) m.at("sakiz",Math.cos(i*.785)*14,24+Math.sin(i*.785)*10,{vx:Math.cos(i*.785)*46,vy:Math.sin(i*.785)*34,g:60,o:.6,r:2.4}); m.vur(.6); m.cal("pat") }); an(5,()=>m.cal("dilli")) }},
  kelebek:{ad:"Kelebek konsun",g:"bos",sure:7.6,f(s,h,S,an,m){ const kon=yum(2.1,2.9,s)*(1-yum(5.2,5.6,s)), k=yum(5.4,7.2,s); let x=Math.sin(s*1.5)*66+(1-yum(0,1.2,s))*-90, y=-16+Math.sin(s*2.7)*16; x=ara(x,(m.ox||0)+4,kon)+k*150; y=ara(y,(m.oy||0)-1,kon)-k*46; S.kelebek={x,y,kon:kon>.98}; Object.assign(h,{gx:kis(x/62,-1,1)*(1-kon),gy:ara(kis((y+7)/36,-1,1),.55,kon),sasi:kon*.95,kasY:4+kon*3,parilti:1.3,agizEn:ara(7,4,kon),agizK:3,agizA:kon>.9?1.6:0,yanak:.7}); if(s>5.7) Object.assign(h,{agizEn:10,agizK:5,agizA:3}); if(s>6.6) Object.assign(h,{agizA:0,agizK:2,kasA:-.14}); an(2.9,()=>m.cal("oksa")); an(5.3,()=>m.cal("oldu")) }},
  jonglor:{ad:"Jonglörlük yap",g:"bos",sure:7,f(s,h,S,an,m){ const bit=4.7; S.jong=s>.35&&s<bit?1:0; S.jongT=Math.min(s,bit); if(s<bit+.5) S.eller=[-1,1].map(i=>({x:i*46,y:(s<bit?40:46)+Math.sin(s*8.4+i)*(s<bit?3:0),d:i*.12,i}));
    if(s<bit) Object.assign(h,{gx:Math.sin(s*4.2)*.6,gy:-.75,by:.35,boyut:.9,agizEn:8,agizK:3,dil:s>1.5?.7:0,agizA:s>1.5?2:0,kasY:4}); else { const q=s-bit; S.sahneEsya={ad:"elma",x:q<.35?0:(q-.35)*70,y:q<.35?ara(-88,-37,(q/.35)**2):-37-40*(q-.35)+150*(q-.35)**2,o:1.2,d:q*4}; Object.assign(h,q<.35?{gy:-.95,boy:1.2,kasY:7,agizEn:4,agizA:5}:q<.9?{boy:.1,kasA:.3,esne:.94,agizEn:9,agizK:-1}:{gx:.3,gy:0,yanak:1.4,agizEn:10,agizK:4.6,agizA:4,dis:1}); if(q>.35&&q<1.5) S.yildizlar=1 } an(.4,()=>m.cal("oldu")); an(bit+.35,()=>{ m.v.esne-=2.6; m.vur(1); m.cal("of") }); an(bit+1,()=>m.cal("hihi")) }},
  oku:{ad:"Kitap oku",g:"bos",sure:8,f(s,h,S,an,m){ const q=yum(0,.6,s)*(1-yum(7.3,7.8,s)); S.acikKitap={q,cevir:s%2.6<.45?s%2.6/.45:0}; S.numara=q>.5?1:0; const k=(s*.75)%1; Object.assign(h,{gy:.9,gx:k*1.3-.65,kapak:.16,by:-.55,agizEn:5,agizK:1.6}); if(s>3.6&&s<4.7) Object.assign(h,{boy:1.18,kasY:7,agizEn:4,agizA:5,kapak:0}); if(s>5.4&&s<6.8) Object.assign(h,{mutlu:1,agizEn:10,agizA:5,agizK:5,by:-.6-.25*Math.abs(Math.sin(s*9))}); for(let i=0;i<3;i++) an(.05+2.6*i,()=>m.cal("sayfa")); an(3.6,()=>m.cal("irkil")); an(5.4,()=>m.cal("hihi")) }},
  hayal:{ad:"Hayal kur",g:"bos",sure:7.4,f(s,h,S,an,m){ const L=["ayicik","top","elma","kitap","muz"], k=Math.floor((s-.6)/1.5), u=(s-.6)-k*1.5; h.balon=s>.2&&s<6.8?1:0; if(k>=0&&k<4){ S.balonAd=L[(k+(m.cesitH||0))%5]; S.balonEsya=yum(0,.25,u)*(1-yum(1.25,1.5,u)) } else S.balonEsya=1e-3; Object.assign(h,{gx:.8,gy:-.6,bx:-.9,kapak:.14,parilti:1.35,agizEn:8,agizK:3.6,yanak:.9,egim:.08+Math.sin(s*1.2)*.03}); if(s>6.8) Object.assign(h,{gx:0,gy:0,bx:0,kapak:0,kasY:4}); an(.3,()=>{ m.cesitH=Math.floor(Math.random()*5); m.cal("oksa") }); an(6.8,()=>{ m.sac("yildiz",4,60,-14,30); m.cal("ic") }) }},
  dans:{ad:"Pop",g:"dans",sure:6,f(s,h,S,an,m){ const v=s*Math.PI/.42, y=Math.sin(v), z=Math.abs(y), k=Math.floor(s/1.68)%3; S.eller=[-1,1].map(i=>({x:i*(80-(k===1?14*z:0)),y:(k===0?8+i*y*20:k===1?-4-z*10:22-z*18),d:i*(.15+(k===2?y*.5*i:.2*z)),i})); Object.assign(h,{gx:0,gy:0,bx:y*.75,by:.35-z*.8,egim:y*(k===2?-.15:.12),esne:.94+z*.09,boyut:.92,mutlu:k===1?1:0,agizEn:11,agizA:4+z*4,agizK:5,dis:1,yanak:.9,parilti:1.3}); if(s>5.5) Object.assign(h,{bx:0,by:-.3,egim:0}); [392,494,587,494,659,587,494,392,440,523,659,523,784].forEach((f,i)=>an(.1+i*.42,()=>m.cal([f]))) }},
  kar:{ad:"Kar tanesi yakala",g:"bos",sure:6,f(s,h,S,an,m){ const x=Math.sin(s*1.7)*44*(1-yum(2.4,3.3,s))+(m.ox||0)*yum(2.4,3.3,s), y=ara(-58,30+(m.oy||0),s/3.4); if(s<3.4) S.tane={x,y,d:s*1.6}; if(s<3.4) Object.assign(h,{gx:kis(x/50,-1,1),gy:kis((y+7)/36,-1,1),bx:kis(x/60,-.7,.7),agizEn:8,agizA:6,dil:s>1?1:0,kasY:5,parilti:1.3}); else if(s<4.5){ h.bx=Math.sin(s*70)*.05; Object.assign(h,{boy:.1,agizEn:7,agizK:-.4,buk:1,kasA:-.2,kasY:3,yanak:1.2}) } else Object.assign(h,{agizEn:11,agizK:5,agizA:5,dis:1,parilti:1.5,yanak:1.2}); an(3.42,()=>m.cal("titre")); an(4.5,()=>m.cal("yupi")) }},
  yagmur:{ad:"Damla izle",g:"bos",sure:7,f(s,h,S,an,m){ S.damla=s<6.4?1:0; S.damlaT=s; const u=damlaYeri(2,s), w=damlaYeri(4,s); Object.assign(h,{gx:kis(u.x/62,-1,1),gy:kis((u.y+7)/38,-1,1),agizEn:5,agizK:1,kasY:3}); if(s>3&&s<4.6) Object.assign(h,{gx:kis(w.x/62,-1,1),gy:kis((w.y+7)/38,-1,1),kasFark:5}); if(s>5.7) Object.assign(h,{gx:0,gy:0,agizEn:9,agizK:4.4,kasY:5,dis:0}); an(.2,()=>m.cal("yagmur")); an(5.7,()=>m.cal("oldu")) }},
  // yolculuk
  hizlan:{ad:"Hızlan",g:"yol",sure:2.8,f(s,h,S,an,m){ const q=yum(0,.35,s)*(1-yum(2.2,2.8,s)); S.hiz=q; Object.assign(h,{boyut:1-.13*q,by:-.35*q,boy:1-.12*q,kapak:.16*q,aci:.12*q,agizEn:10,agizA:4*q,agizK:4,dis:1,gx:0,gy:0,parilti:1.2}); h.bx+=Math.sin(s*31)*.03*q; an(.05,()=>m.cal("vin")) }},
  fren:{ad:"Fren yap",g:"yol",sure:2,f(s,h,S,an,m){ const q=yum(0,.12,s)*(1-yum(.5,1.05,s)); Object.assign(h,{boyut:1+.22*q,by:.5*q,esne:1-.1*q,gx:0,gy:0}); Object.assign(h,s<.9?{boy:1.2,parilti:.65,kasY:8,agizEn:5,agizA:7}:{kapak:.15,kasA:-.15,agizEn:7,agizK:2.4,yanak:.9}); an(.03,()=>m.cal("fren")); an(.13,()=>m.vur(.8)); an(1,()=>m.cal("oh")) }},
  hali:{ad:"Halıya çık",g:"yol",sure:2.8,f(s,h,S,an,m){ const q=yum(0,.2,s)*(1-yum(2.3,2.7,s)); h.bx+=Math.sin(s*73)*.13*q; h.by+=Math.sin(s*91)*.14*q; Object.assign(h,{buk:q,agizEn:8,agizK:.5,kasY:3,sasi:.18*q,boy:1-.08*q}); S.hali=q; an(.05,()=>m.cal("titre")); an(1.2,()=>m.cal("titre")) }},
  kapi:{ad:"Kapıdan geç",g:"yol",sure:3.2,f(s,h,S,an,m){ S.kapi=s/2.4; const q=yum(.5,1.2,s)*(1-yum(1.9,2.4,s)); Object.assign(h,{by:1.5*q,boyut:1-.14*q,kapak:.3*q,gy:s<1?-.8:-.3,kasY:q>.5?-2:4,agizEn:6,agizK:q>.5?-1:2}); if(s>2.4) Object.assign(h,{agizEn:10,agizK:5,mutlu:s>2.55?1:0}); an(2.45,()=>m.cal("oldu")) }},
  geri:{ad:"Geri git",g:"yol",sure:3.6,f(s,h,S,an,m){ S.geri=Math.sin(s*Math.PI/.3)>0?1:.15; Object.assign(h,{gx:.95,gy:-.1,bx:1.1,egim:.12,kasFark:5,agizEn:5,agizK:.6,agizA:s%.6<.3?3:0}); if(s>2.6) Object.assign(h,{gx:-.95,bx:-1,egim:-.1}); for(let i=0;i<6;i++) an(.05+i*.6,()=>m.cal([880])) }},
  harita:{ad:"Yolunu kaybet",g:"yol",sure:5.2,f(s,h,S,an,m){ const q=yum(0,.45,s)*(1-yum(4.6,5.1,s)); S.harita={q,d:s<1.4?.06:s<2.5?ara(.06,Math.PI,yum(1.4,1.9,s)):s<3.6?ara(Math.PI,TAU*.75,yum(2.5,3,s)):ara(TAU*.75,TAU,yum(3.6,3.9,s))}; Object.assign(h,{gx:Math.sin(s*3)*.45,gy:.95,by:-.45,kasFark:6,kasA:-.1,agizEn:5,agizK:-1}); if(s>3.9) Object.assign(h,{gx:0,gy:-.2,kasFark:0,kasA:0,kasY:6,agizEn:9,agizA:6,agizK:4,parilti:1.4}); an(.3,()=>m.cal("dusun")); an(2.5,()=>m.cal("soru")); an(3.95,()=>m.cal("buldum")) }},
  yuva:{ad:"Yuvasına gir",g:"yol",sure:4,f(s,h,S,an,m){ S.yuva=yum(.2,1.3,s); S.geri=s<1.3?(Math.sin(s*Math.PI/.3)>0?1:.15):0; Object.assign(h,s<1.4?{gx:.8,bx:.5,agizEn:5,agizK:1}:s<2.4?{boy:.9,esne:.96,agizEn:8,agizK:4,kasY:3}:{mutlu:1,agizEn:9,agizK:5,yanak:.9,by:.3}); an(1.35,()=>{ m.v.esne-=2; m.vur(.8); m.cal("kavra") }); an(2.4,()=>m.cal("oh")) },son(m){ m.durum("sarjda"); m.degisti?.("sarjda") }},
  // karışık duygular
  gururUtanc:{ad:"Gururlu ama utangaç",g:"karisik",sure:4,f(s,h,S,an,m){ karis(h,"teslim",.25); Object.assign(h,{mutlu:0,kapak:.24,yanak:1.7,agizEn:9,agizA:0,agizK:4.4,kasA:-.12,kasFark:4,egim:-.1,by:-.35}); const k=s>1.3&&s<2.7; if(k) Object.assign(h,{gx:.75,gy:.5,by:.1,egim:.1}); an(.1,()=>m.cal("oksa")) }},
  merakKorku:{ad:"Meraklı ama korkmuş",g:"karisik",sure:4.6,f(s,h,S,an,m){ const k=s%2.3, ileri=yum(.2,1.2,k)*(1-yum(1.35,1.5,k)); karis(h,"saskin",.4); Object.assign(h,{gx:.8,gy:.2,bx:-1+1.5*ileri,boyut:.92+.12*ileri,kasA:-.26,kasY:5,parilti:.85,agizEn:5,agizA:ileri*3,buk:ileri<.3?1:0,ter:1,yanak:.1}); h.bx+=Math.sin(s*47)*.02; an(1.4,()=>m.cal("irkil")); an(3.7,()=>m.cal("irkil")) }},
  sevincGozyasi:{ad:"Sevinçten ağla",g:"karisik",sure:4.6,f(s,h,S,an,m){ const q=yum(.4,1.2,s)*(1-yum(3.8,4.5,s)); S.yas=q; Object.assign(h,{mutlu:s>.8?1:0,parilti:1.5,kasA:-.3,kasY:4,agizEn:11,agizA:8,agizK:4,dis:0,yanak:1.3}); h.by+=Math.sin(s*13)*.09*q; an(.2,()=>m.cal("oldu")); an(1.1,()=>m.cal("sevinc")); an(2.6,()=>m.cal("uzgun")) }},
  kizginGul:{ad:"Kızmaya çalış",g:"karisik",sure:4.4,f(s,h,S,an,m){if(s>2.7) S.eller=[{x:(m.ox||0)+15,y:38+(m.oy||0)+Math.abs(Math.sin(s*9))*-3,d:-.5,i:1,b:.95}];  if(s<1.5) Object.assign(h,{kapak:.3,aci:.3,kasA:.4,kasY:-5,agizEn:7,agizK:-3}); else if(s<2.5) Object.assign(h,{kapak:.26,aci:.26,kasA:.34,kasY:-4,agizEn:8,agizK:-2+4*Math.abs(Math.sin(s*9)),yanak:1.5,buk:1}); else Object.assign(h,{mutlu:1,agizEn:12,agizA:10,agizK:5,dis:1,yanak:1.2,by:-.4*Math.abs(Math.sin(s*9))}); an(.1,()=>m.cal("dur")); an(2.5,()=>{ m.v.esne+=2.2; m.cal("hihi") }) }},
  // ev hayatı
  kahve:{ad:"Kahve iç",g:"ev",sure:5.6,f(s,h,S,an,m){ const ic=yum(1.3,1.8,s)*(1-yum(2.8,3.2,s)); S.sahneEsya={ad:"bardak",x:ara(54,8,ic),y:ara(ara(80,30,yum(0,.6,s)),27,ic)+(s>4.9?(s-4.9)*90:0),o:1.7,d:-.5*ic,tut:1}; if(s<3.2) Object.assign(h,{kapak:.5,kasA:-.15,agizEn:6,agizK:-.5,by:.4,egim:.06,gx:.4,gy:.5,uyku:ic>.6?1:0}); else Object.assign(h,{boy:1.18,en:1.06,parilti:1.55,kasY:7,agizEn:11,agizA:6,agizK:4.5,dis:1,by:-.3}); an(.2,()=>m.cal("esne")); an(3.25,()=>{ m.v.esne+=2.6; m.sac("yildiz",7,0,0,160); m.cal("sevinc") }); for(let i=0;i<6;i++) an(.7+i*.35,()=>s<3&&m.at("puf",S.sahneEsya.x,S.sahneEsya.y-14,{vx:1,vy:-10,g:0,o:1,r:2.2})) }},
  tozal:{ad:"Toz al",g:"ev",sure:4.8,f(s,h,S,an,m){ const x=Math.sin(s*3.2)*74; if(s<3.3) S.toz={x,y:-16+Math.sin(s*6.4)*10+80*(1-yum(0,.4,s))+90*yum(2.9,3.3,s),d:Math.cos(s*3.2)*.5}; Object.assign(h,{gx:x/90,gy:-.3,agizEn:7,agizK:3,kasY:3}); if(s>3.1&&s<3.75) Object.assign(h,{kapak:.4,kasA:-.3,kasY:6,agizEn:6,agizA:6,by:-.7,gx:0}); else if(s>=3.75&&s<4.15) Object.assign(h,{boy:.08,by:1.1,agizEn:10,agizA:6,kasA:.3}); else if(s>=4.15) Object.assign(h,{gx:0,yanak:1.3,agizEn:6,agizK:3}); for(let i=0;i<8;i++) an(.4+i*.33,()=>m.at("puf",Math.sin((.4+i*.33)*3.2)*74,-14,{vx:(Math.random()-.5)*14,vy:-4,g:6,o:1,r:2.6})); an(3.75,()=>{ m.v.by+=10; m.vur(.9); m.cal("hapsu"); for(let i=0;i<8;i++) m.at("puf",(i-3.5)*3,27+(i*7%5),{vx:(i-3.5)*24,vy:(i*5%7)*4-6,g:0,o:.5+(i%3)*.15,r:2+(i%3)}) }) }},
  camSil:{ad:"Ekranı sil",g:"ev",sure:4,f(s,h,S,an,m){ const x=Math.sin(s*4.4)*78, q=yum(0,.4,s)*(1-yum(3,3.4,s)); S.bez={x,y:ara(90,-6+Math.sin(s*8.8)*22,q),q:yum(.3,2.8,s)}; Object.assign(h,{gx:x/80,gy:Math.sin(s*8.8)*.5,agizEn:7,agizK:2,dil:s<3?.8:0,kasY:2,agizA:s<3?2:0}); if(s>3.2) Object.assign(h,{gx:0,gy:0,parilti:1.6,mutlu:0,agizEn:11,agizK:5,dis:1,agizA:5}); [.5,1.2,1.9,2.6].forEach(T=>an(T,()=>m.cal("gicir"))); an(3.3,()=>{ m.sac("yildiz",6,0,-6,170); m.cal("oldu") }) }},
  ayna:{ad:"Aynaya bak",g:"ev",sure:5.4,f(s,h,S,an,m){ S.ayna=yum(0,.4,s)*(1-yum(4.9,5.3,s)); h.gx=.25; const k=Math.floor((s-.6)/1.05); Object.assign(h,k<0?{gx:.9,kasFark:5}:[{kapak:.3,kasFark:8,agizEn:10,agizK:4,egim:-.12},{agizEn:4,agizA:4,parilti:1.4,kasY:6,egim:.12},{dil:1,kapakR:1.12,agizEn:10,agizA:5,agizK:4},{dis:1,agizEn:13,agizA:6,agizK:5,parilti:1.5}][Math.min(3,k)]); [.6,1.65,2.7,3.75].forEach((T,i)=>an(T,()=>{ m.kirpT=[m.t,m.t]; m.cal(["hm","oksa","dilli","hihi"][i]) })) }},
  kedi:{ad:"Kedi geçsin",g:"ev",sure:7,f(s,h,S,an,m){ const x=s<2.8?ara(-m.yari-26,10,s/2.8):s<4.8?10:ara(10,m.yari+30,(s-4.8)/2.2), dur=s>=2.8&&s<4.8; S.kedi={x,y:41,dur,s}; Object.assign(h,{gx:kis(x/75,-1,1),gy:.85,bx:kis(x/120,-.7,.7),by:dur?.3:-.25,agizEn:6,agizK:3,kasY:4,parilti:1.2}); if(s<1) Object.assign(h,{boy:1.18,agizA:4,agizEn:4,kasY:7}); if(dur) Object.assign(h,{mutlu:s>3.3?1:0,yanak:1.3,agizEn:8,agizK:5}); an(.1,()=>m.cal("soru")); an(3,()=>{ m.cal("miyav") }); an(3.4,()=>{ m.sac("kalp",4,10,8,60); m.cal("oksa") }) }},
  tanidik:{ad:"Özel selam",g:"ev",sure:4,f(s,h,S,an,m){ const q=yum(0,.35,s)*(1-yum(3.4,3.9,s)); const v=s>.7&&s<1.7?Math.abs(Math.sin((s-.7)*Math.PI*2)):0; S.eller=[-1,1].map(i=>({x:i*(86-v*50),y:ara(80,s<1.8?24:12,q)+(s>1.9&&s<2.5?-10:0),d:i*(.1-v*.3)+(s>2.5?Math.sin(s*12)*.3:0),i,poz:s>.55&&s<1.8?"yumruk":s>2.5?"acik":"acik"})); Object.assign(h,{gx:0,gy:0,agizEn:11,agizA:7,agizK:5,dis:1,kasY:5,parilti:1.4,yanak:1,by:.45-(s>1.8&&s<2.5?1.2*Math.sin((s-1.8)/.7*Math.PI):0)}); if(s>2.7) Object.assign(h,{kapakR:1.12,agizA:4}); an(.05,()=>m.cal("selam")); [.95,1.45].forEach(T=>an(T,()=>{ m.v.esne-=1.3; m.at("yildiz",0,20,{vx:0,vy:0,g:0,o:.4,r:8}); m.cal("kavra") })); an(1.85,()=>m.cal("sevinc")) }},
  yabanci:{ad:"Yabancı gelsin",g:"ev",sure:5.4,f(s,h,S,an,m){ const x=s<.4?0:s<1.9?-4.4:s<3.2?-3.3:s<3.6?-4.4:s<4?-4.4*(1-yum(3.6,4,s)):0; Object.assign(h,{bx:x,gx:x?.95:0,gy:0,egim:x===-3.3?.16:0,kasA:-.24,kasY:4,parilti:.85,agizEn:5,agizK:-.6,boy:s<.4?1.2:1,yanak:.8}); if(s>4) Object.assign(h,{egim:.1,gx:.2,agizEn:6,agizK:2.6,yanak:1.5,kasA:-.15}); if(s>4.2) S.eller=[{x:80,y:34,d:Math.sin(s*9)*.2,i:1}]; an(.05,()=>m.cal("irkil")); an(2,()=>m.cal("soru")); an(4.2,()=>m.cal("oksa")) }},
  evet:{gizli:1,sure:1.9,f(s,h,S,an,m){if(s>.15) S.eller=[{x:80,y:18+(s>.9?-6:0),d:.08+Math.sin(s*14)*.06,i:1,poz:"basparmak",b:1.15}];  Object.assign(h,{gx:0,gy:s<.9?Math.sin(s*14)*.6:0,by:s<.9?Math.sin(s*14)*.5:-.3,mutlu:s>.9?1:0,agizEn:11,agizA:7,agizK:5,dis:1,yanak:1,kasY:4}); an(.05,()=>m.cal("oldu")); an(.95,()=>{ m.v.esne+=2; m.sac("yildiz",7,0,0,160); m.cal("yupi") }) }},
  tamam:{gizli:1,sure:2.2,f(s,h,S,an,m){ Object.assign(h,s<1.1?{gx:0,gy:.5,kasA:-.3,kapak:.15,agizEn:6,agizK:-2.5,by:.3}:{agizEn:7,agizK:2.4,kasY:3,egim:.08}); an(.05,()=>m.cal("yok")); an(1.1,()=>m.cal("hm")) }},
  sagaDon:{g:"yol",ad:"Sağa dön",sure:1.9,f(s,h){ donus(s,h,1) }},
  solaDon:{g:"yol",ad:"Sola dön",sure:1.9,f(s,h){ donus(s,h,-1) }},
};
const HUY_IZ={irkil:["korku",.4],carp:["uzuntu",.4],dusus:["korku",.6],havalan:["sevinc",.5],huysuz:["kizgin",.4],kizginGul:["sevinc",.45],sevincGozyasi:["sevinc",.4],gulmeTut:["sevinc",.4],yilbasi:["sevinc",.7],dans:["sevinc",.45],alkis:["sevinc",.4],tanidik:["sevinc",.5],yabanci:["utanc",.45],utan:["utanc",.5],buk:["uzuntu",.4],kalpYap:["utanc",.35]};
// Süren hikâyeler: her karşılaşma bir öncekini hatırlar (m.bolum: daha önce kaç kez oldu)
const PARMAK=[63,-20], ilkSinek=HUYLAR.sinek.f, ilkKelebek=HUYLAR.kelebek.f, ilkKedi=HUYLAR.kedi.f;
Object.assign(HUYLAR.sinek,{sure:5.6,f(s,h,S,an,m){
  if(!m.bolum) return ilkSinek(s,h,S,an,m);
  if(m.bolum===1){                                                           // "Yine mi sen?" Yakalamaya çalışır, üç kez kaçırır
    const V=[1.5,2.6,3.6], k=V.filter(T=>s>T).length, Y=[[-40,-18],[46,-30],[-20,-34],[120,-44]], gec=k?yum(V[k-1],V[k-1]+.22,s):1, A=Y[Math.max(0,k-1)], B=Y[k]; let x=ara(A[0],B[0],k?gec:1)+Math.sin(s*9)*5, y=ara(A[1],B[1],k?gec:1)+Math.cos(s*11)*4; if(!k) x-=(1-yum(0,.7,s))*80;
    S.sinek={x,y,kon:false}; const T=V.find(q=>s>q-.5&&s<q+.3); if(T&&s<4.2){ const q=yum(T-.5,T-.06,s), o=Y[V.indexOf(T)]; S.eller=[-1,1].map(i=>({ustte:1,x:o[0]+i*ara(40,8,q>.6?(q-.6)/.4:0),y:o[1]+26,d:-i*.15,i,poz:"dur",b:.95})) }
    Object.assign(h,{gx:kis(x/60,-1,1),gy:kis((y+7)/36,-1,1),kasA:.26,aci:.14,kapak:.14,kasY:-2,agizEn:6,agizK:-1.6}); if(s>4.4) Object.assign(h,{gx:.9,gy:-.4,kasA:.36,yanak:1.3,agizEn:5,agizK:-3}); an(.2,()=>m.cal("dur")); V.forEach(T=>an(T,()=>{ m.at("yildiz",Y[V.indexOf(T)][0],Y[V.indexOf(T)][1]+6,{vx:0,vy:0,g:0,o:.35,r:6}); m.cal("sak") })); an(4.5,()=>m.cal("hih")); return }
  if(m.bolum===2){                                                           // bu kez kovalamaz, tanışırlar
    const kon=yum(1.4,2,s)*(1-yum(4.4,4.8,s)), k=yum(4.6,5.6,s); const x=ara(Math.sin(s*2.1)*60-(1-yum(0,.7,s))*70,m.ox||0,kon)+k*150, y=ara(-20+Math.sin(s*3.7)*16,(m.oy||0)+8,kon)-k*50; S.sinek={x,y,kon:kon>.98};
    Object.assign(h,{gx:kis(x/60,-1,1)*(1-kon),gy:ara(kis((y+7)/36,-1,1),.75,kon),sasi:kon,kasY:3,kasFark:s<2.6?6:0,agizEn:s<2.8?5:9,agizK:s<2.8?-.6:4,yanak:s>2.8?.9:.4,parilti:s>2.8?1.3:1}); an(2.8,()=>m.cal("oksa")); an(4.7,()=>{ m.at("kalp",(m.ox||0)+14,-10); m.cal("oldu") }); return }
  const kon=yum(1.9,2.4,s)*(1-yum(4.5,4.9,s)), k=yum(4.7,5.6,s), a=s*4.2;    // artık arkadaş: şapkasıyla gelir, tur atar, parmağına konar
  const x=ara(s<.6?ara(130,58,yum(0,.6,s)):50+Math.cos(a)*30,PARMAK[0],kon)+k*90, y=ara(-14+Math.sin(a)*22,PARMAK[1],kon)-k*50; S.sinek={x,y,kon:kon>.98,suslu:1}; if(s>1.2) S.eller=[{x:70,y:24,d:Math.sin(s*3)*.02+(s>4.8?Math.sin(s*14)*.25:0),i:1,poz:s>4.8?"acik":"isaret",b:1.1}];
  Object.assign(h,{gx:.8,gy:kis((y+7)/36,-1,1),bx:.15,yanak:1,parilti:1.4,kasY:4,agizEn:11,agizK:5,agizA:s<1.4||s>4.7?6:0,dis:1,egim:kon>.9?Math.sin(s*5)*.05:.03}); an(.25,()=>m.cal("selam")); an(2.5,()=>{ m.sac("kalp",3,58,-26,20); m.cal("oksa") }); an(4.75,()=>m.cal("hosca"));
}});
HUYLAR.kelebek.f=(s,h,S,an,m)=>{
  if(!m.bolum) return ilkKelebek(s,h,S,an,m);
  const cift=m.bolum>1, kon=yum(2.3,3,s)*(1-yum(5.4,5.8,s)), k=yum(5.6,7.3,s), g=(1-yum(0,1.2,s))*-100;                      // tanır, parmağını uzatır; sonraki gelişinde eşini de getirir
  const x=ara(Math.sin(s*1.5)*58+g,PARMAK[0],kon)+k*110, y=ara(-14+Math.sin(s*2.7)*16,PARMAK[1]-3,kon)-k*46; S.kelebek={x,y,kon:kon>.98}; if(s>1.7) S.eller=[{x:70,y:24,d:s>5.8?Math.sin(s*13)*.22:.02,i:1,poz:s>5.8?"acik":"isaret",b:1.1}];
  if(cift){ const q=yum(2.8,3.6,s)*(1-yum(5.6,6,s)); S.kelebek2={x:ara(Math.sin(s*1.5-.7)*62+g*1.2,(m.ox||0)-2,q)+k*150,y:ara(-10+Math.cos(s*2.4)*18,(m.oy||0)-1,q)-k*40,kon:q>.98,renk:"#ff8a5c"} }
  Object.assign(h,{gx:cift&&s>3.6&&s<5.4?0:kis(x/66,-1,1),gy:cift&&s>3.6&&s<5.4?.5:kis((y+7)/36,-1,1),sasi:cift&&s>3.6&&s<5.4?.9:0,kasY:4,parilti:1.45,yanak:1,agizEn:10,agizK:4.6,agizA:kon>.9?0:4,dis:1}); an(.8,()=>m.cal("selam")); an(3.1,()=>{ m.sac("kalp",3,56,-26,20); m.cal("oksa") }); an(5.9,()=>m.cal("hosca"));
};
HUYLAR.kedi.f=(s,h,S,an,m)=>{ ilkKedi(s,h,S,an,m); if(m.bolum&&S.kedi){ S.kedi.yavru=Math.min(3,m.bolum); if(s>.2&&s<1.4) Object.assign(h,{agizEn:11,agizA:6,dis:1,parilti:1.5}); an(4.1,()=>{ m.sac("kalp",3,-14,14,50); m.cal("miyav") }) } };
const FISEK=[[.05,-78,-20,"#ffd033"],[.55,80,-26,"#ff7a9a"],[1.1,-44,-36,"#7be0ff"],[1.6,56,-34,"#a6ff8f"],[2.2,-88,-4,"#ff9d5c"],[2.7,90,-8,"#ffd033"],[3.3,0,-40,"#ff7a9a"],[3.8,-70,-30,"#a6ff8f"],[4.3,72,-24,"#7be0ff"]];
for(const [k,v] of [["oku",1.25],["hayal",1.2],["yagmur",1.3],["durbun",1.15],["ayna",1.12],["harita",1.12]]){ const H=HUYLAR[k], f=H.f; H.sure/=v; H.f=(s,h,S,an,m)=>f(s*v,h,S,(T,g)=>an(T/v,g),m) }      // uzun gelenleri hızlandırır
const damlaYeri=(i,s)=>{ const hiz=[13,9,15,8,12,10,14][i], b=[0,14,4,30,10,22,18][i], q=(s*hiz+b+Math.max(0,Math.sin(s*2.1+i*2))*7)%112; return {x:[-92,-60,-30,8,38,70,97][i]+Math.sin(q*.13+i)*3,y:q-56} };
const karis=(h,ad,q)=>{ const o=DURUMLAR[ad].p; for(const k of ["en","boy","kapak","aci","kasY","kasA","kasFark","parilti","agizEn","agizK","agizA","yanak"]) h[k]=ara(h[k],o[k],q) };
const donus=(s,h,y)=>{ h.gx=y*.95; h.gy=0; if(s>.3){ h.bx=y*1.1; h.egim=y*.09 } if(s>1.5) h.gx=0 };
// Robotun sesi. h: hece [başlangıç, ton başı, ton sonu, süre, ünlü, güç], g: gürültü [başlangıç, süre, frekans, güç], s: kayan ton [başlangıç, baş, son, süre, tür, güç]
const UNLU={a:[900,1500],e:[560,2300],i:[340,2900],o:[600,1050],u:[380,850]};
const SESLER={
  hm:{h:[[0,250,270,.16,"u",.6]]}, efendim:{h:[[0,290,330,.1,"e"],[.12,330,470,.16,"i"]]}, dusun:{h:[[0,250,240,.24,"u",.7],[.34,240,275,.3,"u",.6]]},
  ara:{h:[[0,300,350,.12,"o"],[.22,340,300,.14,"e"]]}, soru:{h:[[0,300,280,.12,"a"],[.15,300,560,.24,"a"]]}, buldum:{h:[[0,340,420,.09,"o"],[.11,420,640,.12,"a"],[.26,660,600,.2,"i"]]},
  uzgun:{h:[[0,360,300,.22,"o"],[.27,300,190,.42,"u"]]}, dur:{h:[[0,220,180,.14,"o",1.1],[.18,200,160,.2,"a",1.1]]}, yorgun:{h:[[0,260,180,.5,"a",.7]]}, dolu:{h:[[0,260,300,.12,"u"],[.15,320,380,.16,"o"]]}, uyku:{h:[[0,260,200,.34,"u",.5],[.5,220,160,.5,"u",.35]]},
  sevinc:{h:[[0,380,520,.1,"i"],[.13,460,640,.1,"i"],[.27,560,760,.13,"a"],[.44,760,560,.26,"e"]],g:[[0,.09,1800,.5]],s:[[.02,500,1500,.12,"sine",.25]]}, selam:{h:[[0,380,460,.1,"e"],[.13,460,600,.18,"a"]]}, oksa:{h:[[0,420,470,.16,"u",.7],[.18,480,440,.26,"i",.6]]},
  esne:{h:[[0,260,420,.5,"a",.7],[.5,420,180,.7,"o",.6]]}, ic:{h:[[0,300,170,.55,"o",.6]],g:[[.1,.45,900,.12]]}, irkil:{h:[[0,420,900,.13,"i",1.1]]}, hih:{h:[[0,260,190,.16,"u"]],g:[[0,.14,1400,.3]]}, cee:{h:[[0,440,560,.18,"e"],[.22,620,720,.3,"e"]]}, yok:{h:[[0,320,300,.12,"u"],[.16,280,210,.22,"o"]]}, kararli:{h:[[0,260,300,.1,"o"],[.14,320,400,.18,"e"]]}, oldu:{h:[[0,360,520,.1,"o"],[.12,540,600,.14,"e"]]}, hapsu:{h:[[0,380,460,.14,"a"]],g:[[.18,.2,2600,.5]]}, hosca:{h:[[0,480,420,.14,"o"],[.18,400,360,.14,"a"],[.36,350,260,.3,"a"]]}, hihi:{h:[[0,560,640,.07,"i"],[.11,540,620,.07,"i"],[.22,520,600,.07,"i"],[.33,500,440,.12,"i"]]}, dilli:{h:[[0,420,360,.12,"e"],[.12,360,300,.3,"e"]],g:[[.1,.3,700,.25]]},
  oh:{h:[[0,340,210,.45,"o",.7]],g:[[.05,.5,900,.14]]}, of:{h:[[.03,360,220,.2,"o"]],g:[[0,.06,1100,.7]],s:[[0,200,70,.12,"sine",.7]]}, basdon:{h:[[0,300,380,.22,"o",.7],[.22,380,270,.24,"o",.7],[.5,280,370,.22,"o",.7],[.72,370,240,.4,"o",.6]]}, yupi:{h:[[0,420,560,.14,"i"],[.16,600,820,.3,"i"]]}, ciglik:{h:[[0,700,980,.16,"a",1],[.16,980,620,.7,"a",1]]}, tut:{h:[[0,300,430,.1,"o"],[.13,430,360,.12,"o"],[.28,360,520,.16,"o"]]},
  islik:{h:[[0,420,520,.12,"u",.5],[.16,520,440,.16,"u",.5]]}, kok:{g:[[0,.16,3000,.22]]}, tik:{g:[[0,.025,1700,.3]],s:[[0,300,180,.04,"sine",.25]]}, pat:{g:[[0,.06,2200,.8]],s:[[0,500,120,.09,"square",.2]]}, sayfa:{g:[[0,.2,3800,.2],[.12,.14,2600,.16]]}, yagmur:{g:[[0,5.6,2600,.05]]},
  davul:{s:[[0,140,48,.18,"sine",.95]],g:[[0,.03,900,.25]]}, davul2:{s:[[0,210,120,.1,"sine",.5]],g:[[0,.05,1300,.3]]},
  sak:{g:[[0,.05,1500,.55]]}, patla:{s:[[0,500,1300,.18,"sine",.06],[.2,170,50,.25,"sine",.5]],g:[[.2,.5,900,.35]]},
  yardim:{h:[[0,340,420,.14,"e"],[.17,430,540,.16,"e"],[.4,340,420,.14,"e"],[.57,430,560,.2,"e"]]}, miyav:{h:[[0,620,900,.16,"i",.8],[.16,900,520,.42,"a",.8]]},
  vin:{s:[[0,120,520,1.1,"sawtooth",.11],[.02,240,1040,1.1,"triangle",.12]]}, fren:{s:[[0,1500,700,.34,"sawtooth",.13]],g:[[0,.35,2400,.35]]}, titre:{s:[[0,70,76,1.1,"sawtooth",.2]],g:[[0,1.1,500,.18]]}, gicir:{s:[[0,1100,1900,.12,"sine",.16],[.16,1800,1000,.14,"sine",.16]]},
  kol:{s:[[.45,150,230,.55,"sawtooth",.1],[.46,300,460,.5,"triangle",.1]]}, kavra:{g:[[0,.03,3200,.5],[.05,.03,2200,.35]],s:[[0,210,120,.07,"square",.12]]}, oturt:{g:[[0,.05,900,.6]],s:[[0,320,150,.12,"sine",.5],[.1,520,700,.1,"triangle",.2]]}, kay:{s:[[0,900,260,.42,"sine",.25]]}, dus:{g:[[0,.07,1500,.7]],s:[[0,240,60,.16,"sine",.8]]}, sek:{g:[[0,.03,1300,.3]],s:[[0,260,110,.09,"sine",.5]]}, fis:{g:[[0,.7,5200,.35]]}, cek:{g:[[0,.03,4200,.5],[.07,.05,2600,.4]]}, viz:{s:[[0,190,240,.7,"sawtooth",.06],[.7,240,170,.8,"sawtooth",.06]]},
};
// Göz kırpma duyguya göre: [aralık katı, yavaşlık katı]
const KIRP={sarj:[.6,2.6],uyku:[1,2],bulamadi:[.8,1.7],dusunuyor:[1.3,1],buldu:[.6,.8],teslim:[.6,.8],dinliyor:[1.4,1],aliyor:[1.8,1],dur:[1.6,.9],saskin:[.5,.8]};
// Türkçe harflerin ağız biçimi: [açıklık, genişlik]
const AGIZ={a:[9,8.5],â:[9,8.5],e:[6,10],ı:[3,10],i:[2.6,11],o:[7.5,5.5],ö:[6.5,5],u:[4,3.6],ü:[3.4,3.4],m:[0,8],b:[0,8],p:[0,8],f:[1,8],v:[1,8]," ":[0,8.5]};

const GOZLER={mavi:["#5f7fd0","#33406f"],yesil:["#5cc58a","#24584a"],bal:["#f0a63a","#7a4413"],mor:["#b27bea","#4f2f7d"],kirmizi:["#f0705f","#7d2430"]};
const SEKIL={oval:[1,1,1],yuvarlak:[1.14,.86,1],kose:[1.02,.84,.5]};             // en, boy, köşe yuvarlaklığı
const KIYAFETLER={yok:"Yok",yilbasi:"Yılbaşı şapkası",parti:"Parti şapkası",gozluk:"Güneş gözlüğü",kulaklik:"Kulaklık",baslik:"Uyku başlığı"};
const SK="#1d1926";
function sapkaCiz(c,k,t,q,SAL=0){                                                    // alın hizası y=-42
  c.save(); c.translate(0,-45); c.scale(q*.94,q*.94); c.lineJoin="round"; const sal=Math.sin(t*1.9)*1+SAL*17;
  if(k==="parti"){ const d=`M-17 2Q-6-16 ${(2+sal*.7).toFixed(1)}-32Q12-16 19 2z`; cizgi(c,SK,5,d); yol(c,"#8a5bd6",d); c.save(); c.clip(new Path2D(d)); cizgi(c,"#ffd033",4,"M-20-4L20-14M-14-16L14-26"); c.restore(); daire(c,SK,2+sal,-33,6.6); daire(c,"#ff7a70",2+sal,-33,4.6) }
  else { const g=k==="yilbasi", r=g?"#d9382e":"#4a63b8", x=40+sal, d=`M-27 0C-22-26 6-36 24-26C34-21 ${x-2}-14 ${x} ${-6+sal*.4}C${x-10}-14 28-14 26 0z`; cizgi(c,SK,5,d); yol(c,r,d);
    if(!g){ c.save(); c.clip(new Path2D(d)); c.fillStyle="#ffd033"; yildiz(c,-6,-14,4,.2); yildiz(c,14,-20,3.4,.6); yildiz(c,24,-9,2.6,0); c.restore() }
    daire(c,SK,x,-3+sal*.4,7.6); daire(c,"#fff",x,-3+sal*.4,5.6); kutu4(c,SK,-33.5,-5,67,13,6.5); kutu4(c,g?"#fff":"#cfd9f7",-31.5,-3,63,9,4.5) }
  c.restore();
}
const tacCiz=(c,q,t)=>{ c.save(); c.translate(0,-40-(1-q)*26); c.rotate(Math.sin(t*2)*.05); const d="M-18 2L-21-17L-10-8L0-21L10-8L21-17L18 2z"; cizgi(c,SK,5,d); yol(c,"#ffd033",d); daire(c,"#e23b3b",0,-4,2.6); daire(c,"#2fb3a3",-10,-3,1.9); daire(c,"#2fb3a3",10,-3,1.9); c.restore() };
function kulaklikCiz(c,q){ c.save(); c.globalAlpha=kis(q*1.5,0,1); const y=(1-q)*-30; for(const [r,k] of [[SK,8],["#f47b2a",4.6]]) cizgi(c,r,k,`M-60 ${-6+y}C-60 ${-60+y} 60 ${-60+y} 60 ${-6+y}`);
  for(const s of [-1,1]){ kutu4(c,SK,s*62-8,-18+y,16,30,7); kutu4(c,"#fff6e6",s*62-6,-16+y,12,26,5.4); kutu4(c,"#f47b2a",s*62-2.6,-12+y,5.2,18,2.6) } c.restore() }
function gozlukCiz(c,x,y){ c.save(); c.translate(x,y); cizgi(c,SK,4.4,"M-14-8Q0-14 14-8M-54-11L-62-14M54-11L62-14"); for(const s of [-1,1]){ const d=s<0?"M-55-15H-13Q-12 14-33 15Q-54 14-55-15z":"M13-15H55Q54 14 33 15Q12 14 13-15z"; cizgi(c,SK,4,d); yol(c,"#2b2640",d); c.save(); c.clip(new Path2D(d)); cizgi(c,"rgba(255,255,255,.3)",5,`M${s*33-16} 14L${s*33+2}-16`); cizgi(c,"rgba(255,255,255,.18)",2.4,`M${s*33-6} 14L${s*33+12}-16`); c.restore() } c.restore() }
// Robotun eli: avuç, dört parmak, başparmak. Her duruş parmakların kök ve uç noktasıdır; duruş değişince parmaklar açılıp kapanır.
const PAR=(x,y,X,Y,k=7.2)=>[`M${x} ${y}L${X} ${Y}`,k];
const KAT4=[[-8,-4,-8,-6.6],[-2.7,-4.6,-2.7,-7.6],[2.7,-4.6,2.7,-7.4],[8,-4,8,-6]];                                                        // yumrukta kıvrık parmaklar
const ELLER={
  acik:[[-7.6,-4,-12.5,-15.5],[-2.6,-4.6,-3.8,-20],[2.9,-4.6,5.4,-19],[7.6,-3,13,-12.5],[-8.6,5,-18,-1.5]],
  dur:[[-7.8,-4,-8.6,-17.5],[-2.6,-4.6,-2.9,-21.5],[2.7,-4.6,3,-20.8],[7.9,-4,8.8,-15.8],[-8.8,5.5,-16.5,-2]],
  yumruk:[...KAT4,[-9,4,-1,3]], basparmak:[[-6,-2.5,-6,-3.4],[-2,-3,-2,-4],[3,-3,3,-4],[7.4,-2.5,7.4,-3.2],[-5.4,1,-8.2,-19]], isaret:[[-7,-4,-7,-24],...KAT4.slice(1),[-9,4,-1,3]],
  iki:[[-7,-4,-10.5,-22.5],[-1,-4.6,2,-24],...KAT4.slice(2),[-9,4,-1,3]], uc:[[-7,-4,-12,-20.5],[-1.4,-4.6,-1.4,-24.5],[4.4,-4.4,9.4,-21],KAT4[3],[-9,4,-1,3]],
};
const AVUC="M-11-3Q-11-8.6-6-8.6H6Q11-8.6 11-3V5Q10 14 0 14T-11 5z";
const KALPEL={a:"M-3-3Q3-12 9-4T10 8Q4 15-2 11z",p:[["M3-4Q2-19-8-19Q-14-18-16-12",7],["M0 8Q-7 12-15 17",7]]};
function elYolu(c,P){                                                         // önce bütün dış çizgiler, sonra dolgular: parmaklar avuçla tek parça durur
  if(P.a) cizgi(c,SK,4,P.a); for(const [d,k] of P.p) cizgi(c,SK,k+4,d);
  if(P.a) yol(c,"#f47b2a",P.a); for(const [d,k] of P.p) cizgi(c,"#f47b2a",k,d);
}
function elCiz(c,{x,y,d,i,poz="acik",pozE,pq=1,b=1}){
  c.save(); c.translate(x,y); c.rotate(d); c.scale(i*1.25*b,1.25*b);
  cizgi(c,SK,13,"M0 14V80"); cizgi(c,"#fff6e6",9.5,"M0 14V80");
  const q0=ELLER[pozE]?pq:1; if(poz==="kalp") elYolu(c,KALPEL);
  else { const bp=poz==="basparmak"?q0:pozE==="basparmak"?1-q0:0; const A=ELLER[poz]||ELLER.acik, B=ELLER[pozE]||A, q=ELLER[pozE]?pq*pq*(3-2*pq):1, F=A.map((f,n)=>f.map((v,m)=>ara(B[n][m],v,q))), acikMi=p=>p==="acik"||p==="dur"?1:0, ac=ara(acikMi(pozE||poz),acikMi(poz),q);
    const bas=F[4], uste=bas[2]>-6&&bas[3]>-6; c.strokeStyle=SK; const cz=(f,k,r)=>{ c.strokeStyle=r; c.lineWidth=k; c.beginPath(); c.moveTo(f[0],f[1]); c.lineTo(f[2]+.01,f[3]); c.stroke() };
    cizgi(c,SK,4,AVUC); for(const f of F) if(f!==bas||!uste) cz(f,10.2,SK); yol(c,"#f47b2a",AVUC); for(const f of F) if(f!==bas||!uste) cz(f,6.4,"#f47b2a");
    if(ac>.05){ c.globalAlpha=ac; daire(c,"#ffa65e",0,4.4,6,5); c.globalAlpha=1 }
    if(bp>.05){ c.globalAlpha=bp; cz(bas,12.6,SK); cz(bas,8.6,"#f47b2a"); yol(c,"#f47b2a","M-9.6-1Q-3-7 4-6.6V6H-9.6z"); for(const y of [-2.4,2.2,6.8]) cizgi(c,"#b9500f",1.5,`M${y>5?9.4:10.6} ${y}H1.6`); c.globalAlpha=1 }
    if(ac<.95&&bp<.5){ c.globalAlpha=1-ac; for(let n=0;n<3;n++){ const u=(F[n][2]+F[n+1][2])/2; if(F[n][3]>-10&&F[n+1][3]>-10) cizgi(c,"#b9500f",1.3,`M${u.toFixed(1)}-8.4V-2.6`) } if(uste){ cz(bas,8.6,"#b9500f"); cz(bas,6,"#f98f45") } c.globalAlpha=1 } }
  c.restore();
}
// Eşya tutan el iki katman çizilir: avuç eşyanın arkasında, parmaklar önünde
function tutCiz(c,e,q,on,cift){
  const w=e.gen*e.o; for(const i of cift?[-1,1]:[1]){ c.save(); c.translate(e.x,e.y+(1-q)*95+(cift?2:e.alt*e.o)); c.rotate(Math.sin(e.d||0)*.6); if(cift){ c.translate(i*(w+4),7); c.scale(i*.86,.86) } else c.scale(.9,.9);
    if(cift){ if(!on){ cizgi(c,SK,16,"M6 6L20 80"); cizgi(c,"#fff6e6",12,"M6 6L20 80"); elYolu(c,{a:"M-4-9Q8-12 11-2T6 11Q-2 13-5 6z",p:[]}) } else elYolu(c,{p:[PAR(4,-5,-2,-6,6),PAR(5,.6,-3,.6,6),PAR(4,6.4,-2,7,6)]}) }
    else { if(!on){ cizgi(c,SK,16,"M2 10L8 90"); cizgi(c,"#fff6e6",12,"M2 10L8 90"); daire(c,SK,w*.55,4,11+w*.12,11); daire(c,"#f47b2a",w*.55,4,9+w*.12,9) } else elYolu(c,{p:[PAR(w+4,-3,w-3,-4,5.8),PAR(w+4.6,3,w-3.6,2.4,5.8),PAR(w+3.4,9,w-3,8.6,5.8),PAR(-w*.2,12,-w+1,5,6)]}) } c.restore() }
}
const GEN={kutu:[6,3],sise:[5.5,4],bardak:[9.4,3],kumanda:[4.8,4],telefon:[6,4],muz:[6,4],elma:[8,5],portakal:[8,5],makas:[5,5],kitap:[7.6,0],paket:[9,0],ayicik:[9,2]};
const ISARET={tas(c){ yol(c,"#8d96a5","M-10 4C-12-5-5-11 2-10C9-10 12-3 10 4C8 10-8 11-10 4z"); yol(c,"#b9c1cd","M-7 0C-7-5-3-8 1-7.6C-2-5-4-2-7 0z") },
  kagit(c){ kutu4(c,"#fffdf5",-8,-10,16,20,1.4); yol(c,"#d8d2c2","M3-10L8-5H3z"); for(const y of [-3,.6,4.2]) kutu4(c,"#9fb7d3",-5,y,10,1.4,.7) }, makas(c){ NESNELER.makas.ciz(c) }};
function ozelGoz(c,tur,s,S,t,M){                                              // göz yerine geçen çizimler, merkez (0,0)
  if(tur==="pil"){ const q=kis(S.dolu??.5,0,1); kutu4(c,M,-6,-26,12,6,2); kutu4(c,M,-15,-22,30,44,7); kutu4(c,"#f3f7ec",-11.6,-18.6,23.2,37.2,4.4);
    c.save(); c.beginPath(); c.roundRect(-11.6,-18.6,23.2,37.2,4.4); c.clip(); const y=18.6-37.2*q; c.fillStyle=q<.25?"#e2571c":"#4fb06a"; c.beginPath(); c.moveTo(-12,y+Math.sin(t*3+s)*1.4); c.quadraticCurveTo(0,y+Math.sin(t*3+s+2)*3,12,y+Math.sin(t*3+s+3)*1.4); c.lineTo(12,20); c.lineTo(-12,20); c.fill(); c.restore();
    yol(c,"#ffd033","M3-12L-7 3H-1L-3 13L8-3H1z"); cizgi(c,M,1.4,"M3-12L-7 3H-1L-3 13L8-3H1z") }
  else if(tur==="spiral"){ daire(c,M,0,0,19); c.rotate(-t*7*s); cizgi(c,"#ffe9b8",2.6,spiralYol) }
  else if(tur==="sayac"){ if(S.yil){ c.fillStyle=M; c.beginPath(); c.ellipse(0,0,19,23,0,0,TAU); c.fill(); c.fillStyle="#ffd033"; c.font='800 27px "Baloo 2",sans-serif'; c.textAlign="center"; c.textBaseline="middle"; c.fillText(String(S.yil).slice(s<0?0:2,s<0?2:4),0,2.5); return } const n=S.sayi||0, uz=n>99, y=uz?(s<0?Math.floor(n/60):n%60):(s<0?Math.floor(n/10):n%10), m=uz&&s>0?String(y).padStart(2,"0"):String(y);
    c.fillStyle=M; c.beginPath(); c.ellipse(0,0,19,23,0,0,TAU); c.fill(); c.fillStyle=n<=3?"#ff8a6b":"#ffe9b8"; c.font=`800 ${m.length>1?25:36}px "Baloo 2",sans-serif`; c.textAlign="center"; c.textBaseline="middle"; c.fillText(m,0,2.5) }
}
const spiralYol=(()=>{ let d="M0 0"; for(let i=1;i<=64;i++){ const a=i*.32, q=i*.235; d+=`L${(Math.cos(a)*q).toFixed(1)} ${(Math.sin(a)*q).toFixed(1)}` } return d })();
function haritaCiz(c,{q,d}){ c.save(); c.translate(0,ara(90,37,q)); c.save(); c.rotate(d); const k="M-30-15L-10-19L10-15L30-19V13L10 17L-10 13L-30 17z"; cizgi(c,SK,5,k); yol(c,"#fff3d6",k); yol(c,"#f0d9a8","M-10-19L10-15V17L-10 13z"); cizgi(c,"#2fb3a3",2.4,"M-24 8Q-16-8-4 0T14-4"); c.setLineDash([2,4]); cizgi(c,"#e23b3b",2.2,"M14-4L23-10"); c.setLineDash([]); cizgi(c,"#e23b3b",2.6,"M20-13L26-7M26-13L20-7"); c.restore(); c.restore(); }
function kediCiz(c,{x,y,dur,s}){ c.save(); c.translate(x,y); const a=dur?0:Math.sin(s*10), k="#3a3346"; cizgi(c,k,3.4,`M-15-7Q-24-10-22-${18+Math.sin(s*4)*4}`); for(const [px,f] of [[-11,1],[-6,-1],[7,-1],[12,1]]) cizgi(c,k,3.6,`M${px}-3L${px+a*f*4} 8`); c.fillStyle=k; c.beginPath(); c.ellipse(0,-6,16,7.5,0,0,TAU); c.fill(); const hy=dur?-17-Math.sin(s*3):-14; daire(c,k,15,hy,8,7.4); yol(c,k,`M8 ${hy-3}L9 ${hy-13}L15 ${hy-6}zM15 ${hy-6}L21 ${hy-13}L22 ${hy-3}z`);
  if(dur&&s>3.3){ cizgi(c,"#ffd033",1.3,`M10 ${hy-1}q2-2 4 0M17 ${hy-1}q2-2 4 0`) } else { daire(c,"#ffd033",12.5,hy-1,1.7,2); daire(c,"#ffd033",19,hy-1,1.7,2); daire(c,"#1d1926",13,hy-1,.7,1.6); daire(c,"#1d1926",19.5,hy-1,.7,1.6) } daire(c,"#ff9aa8",15.8,hy+2,1.1,.8); c.restore() }
function yolCiz(c,q,M){ cizgi(c,"rgba(255,255,255,.55)",3,"M-66 46H66"); if(q>0) cizgi(c,"#f47b2a",3,`M-66 46H${-66+132*q}`); kutu4(c,M,63,41.4,8,7,1.4); yol(c,M,"M61.4 42.4L67 37.6L72.6 42.4z"); const x=-66+132*q; kutu4(c,SK,x-6,40.4,12,8.6,3); kutu4(c,"#fff6e6",x-4.8,41.4,9.6,5.4,1.8); daire(c,SK,x-2,44,1); daire(c,SK,x+2,44,1) }
const EK={ı:"mı",a:"mı",i:"mi",e:"mi",u:"mu",o:"mu",ü:"mü",ö:"mü"};
// Arka plan: gözlerin arkasına değil kenarlara çizilir, yüz hep önde kalır
const ZSAAT={sabah:"#fdeab8",gun:"#f7ead2",aksam:"#f8d3a8",gece:"#aeb2dc"};
const SAKIN=["bekliyor","dinliyor","konusuyor","onay","yardim","saskin","bulamadi"];
function ortamCiz(c,ad,vakit,t,Y,p,S){
  if(S.fisek!==undefined){ for(const [T,x,y,r] of FISEK){ const q=S.fisek-T; if(q<-.25||q>1.5) continue; if(q<0){ cizgi(c,r,1.6,`M${x} ${y+(-q)*220}V${y+(-q)*220+9}`); continue } const R=30*(1-Math.exp(-q*4)); c.globalAlpha=kis(1.5-q,0,1); for(let i=0;i<14;i++){ const a=i*TAU/14, X=x+Math.cos(a)*R, V=y+Math.sin(a)*R+q*q*9; cizgi(c,r,2.2,`M${X} ${V}L${x+Math.cos(a)*R*.72} ${y+Math.sin(a)*R*.72+q*q*7}`); if(i%2) daire(c,"#fff",X,V,1.2) } c.globalAlpha=1 } return }
  if(SAKIN.includes(ad)){
    if(S.disko>.02){ const q=S.disko, y=-50+12*q; for(let i=0;i<9;i++){ const a=t*.7+i*TAU/9, X=Math.cos(a)*Y*.95, V=20+Math.sin(a*1.7+i)*26; if(Math.abs(X)>58) daire(c,`rgba(255,255,255,${.3*q})`,X,V,6,3.6) } cizgi(c,"rgba(29,25,38,.6)",1,`M${-Y+20}-60V${y-9}`); daire(c,SK,-Y+20,y,11.5); daire(c,"#cfd6e6",-Y+20,y,10); for(let i=-2;i<3;i++) for(let j=-2;j<3;j++) if(i*i+j*j<6){ c.fillStyle=(i+j+Math.floor(t*5))%3?"#aab4cc":"#fff"; c.fillRect(-Y+20+i*3.8-1.6,y+j*3.8-1.6,3.2,3.2) } }
    if(S.zemin) return;
    if(vakit==="sabah"){ const x=-Y+8, y=-46; for(let i=0;i<9;i++){ const a=t*.05+i*TAU/18-.2; c.fillStyle="rgba(255,255,255,.2)"; c.beginPath(); c.moveTo(x,y); c.lineTo(x+Math.cos(a-.07)*74,y+Math.sin(a-.07)*74); c.lineTo(x+Math.cos(a+.07)*74,y+Math.sin(a+.07)*74); c.fill() } daire(c,"rgba(255,208,51,.35)",x,y,33); daire(c,"#ffd45c",x,y,24) }
    else if(vakit==="gun"){ const k=Math.sin(t*.06)*4; c.fillStyle="rgba(255,255,255,.3)"; for(const [x,w] of [[-Y+4,15],[-Y+23,15]]){ c.beginPath(); c.moveTo(x+k,-50); c.lineTo(x+w+k,-50); c.lineTo(x+w-34+k,50); c.lineTo(x-34+k,50); c.fill() } }
    else if(vakit==="aksam"){ const g=c.createLinearGradient(0,8,0,50); g.addColorStop(0,"rgba(240,110,60,0)"); g.addColorStop(1,"rgba(240,110,60,.32)"); c.fillStyle=g; c.fillRect(-Y,8,Y*2,42); daire(c,"rgba(255,140,70,.3)",Y-14,44,30); daire(c,"#ff9a4d",Y-14,44,20) }
    else if(vakit==="gece"){ const x=-Y+21; kutu4(c,"#6b6fa6",x-16,-46,32,38,4); kutu4(c,"#262b52",x-13,-43,26,32,2); daire(c,"#f6e6c8",x+4,-33,5.4); daire(c,"#262b52",x+6.4,-34.4,4.6); for(const [a,b] of [[-8,-37],[-4,-20],[8,-18],[-9,-26]]){ c.fillStyle=`rgba(246,230,200,${.5+.5*Math.sin(t*1.4+a)})`; yildiz(c,x+a,b,1.8,0) } cizgi(c,"#6b6fa6",2.4,`M${x}-43V-11M${x-13}-27H${x+13}`); const g=c.createRadialGradient(Y-10,46,4,Y-10,46,52); g.addColorStop(0,"rgba(255,214,130,.5)"); g.addColorStop(1,"rgba(255,214,130,0)"); c.fillStyle=g; c.fillRect(Y-62,-6,62,56) }
  }
  const G="rgba(29,25,38,.13)", k=-p.bx*7;
  if(ad==="yolda") for(let i=0;i<3;i++){ const q=((i/3+t*.22)%1), z=q*q; c.globalAlpha=kis(q*5,0,1); for(const s of [-1,1]){ const x=s*(80+z*62), w=9+z*26, y0=-22-z*50, y1=30+z*36; c.fillStyle=G; c.beginPath(); c.moveTo(x,y0); c.lineTo(x+s*w,y0-9*z-3); c.lineTo(x+s*w,y1+9*z+3); c.lineTo(x,y1); c.fill(); daire(c,"rgba(255,255,255,.5)",x+s*3,(y0+y1)/2+4,1.1+z*1.4) } c.globalAlpha=1 }   // yandan geçen kapılar
  if(ad==="ariyor"||ad==="buldu"){ c.fillStyle=G; c.beginPath(); c.roundRect(-Y-8+k,20,36,34,8); c.roundRect(-Y+18+k,26,12,28,5); c.roundRect(Y-30+k,-26,34,4,2); c.roundRect(Y-30+k,-4,34,4,2); c.fill(); for(const [x,w,h] of [[-27,5,12],[-21,4,14],[-16,6,10],[-26,8,7],[-14,5,13]]){ c.beginPath(); c.roundRect(Y+x+k,(x>-24&&x!==-26?-26:-4)-h,w,h,1); c.fill() } }   // koltuk ve raf
  if(ad==="aliyor"||ad==="dusurdu"||ad==="oynuyor"){ c.fillStyle="rgba(255,255,255,.22)"; c.fillRect(-Y,42,Y*2,8); c.fillStyle=G; for(let x=-Y+((k%18)+18)%18-18;x<Y;x+=18) c.fillRect(x,42,1.4,8); c.fillRect(-Y,41,Y*2,1.4) }   // tezgâh
}
// Tek kare: hem büyük ekran hem küçük önizlemeler bunu kullanır.
function penceCiz(c,{x,y,ac}){
  const a=8.5+ac*7;
  cizgi(c,"#1d1926",9.5,`M${x} ${y-24}L${x+13} ${y-80}`); cizgi(c,"#fff6e6",6.5,`M${x} ${y-24}L${x+13} ${y-80}`);
  for(const s of [-1,1]) for(const [r,k] of [["#1d1926",7],["#f47b2a",4.2]]) cizgi(c,r,k,`M${x} ${y-19}L${x+s*a} ${y-12}L${x+s*a} ${y+5}L${x+s*(a-2.6)} ${y+9}`);
  daire(c,"#1d1926",x,y-20,6.2); daire(c,"#fff6e6",x,y-20,4.6); daire(c,"#f47b2a",x,y-20,2);
}
function ciz(c, w, h, {p, zemin, murekkep, t, kirp=[0,0], parca=[], esya="kutu", S={}, kiyafet:kiyafetSec="yok", geceli=false, gozRenk="mavi", gozSekil="oval", gozTur, tekGoz, ad, iler:ilerleme=null, sal=0, zip=0, vakit=null, ortam=false, sarsinti=null}){
  const kiyafet=geceli?"baslik":kiyafetSec, u=h/100, Z=css(zemin), M=css(murekkep), E=S.esya;
  c.fillStyle=Z; c.fillRect(0,0,w,h);
  c.save(); c.translate(w/2,h/2); c.scale(u,u); if(sarsinti) c.translate(sarsinti[0],sarsinti[1]); c.lineCap=c.lineJoin="round";
  const yari=w/u/2;
  if(ortam) ortamCiz(c,ad,vakit,t,yari,p,S);
  if(ad==="ariyor"){ const a=Math.sin(t*.9)*.8; c.fillStyle="rgba(255,255,255,.13)"; c.beginPath(); c.moveTo(0,70); c.lineTo(Math.sin(a-.24)*190,70-Math.cos(a-.24)*190); c.lineTo(Math.sin(a+.24)*190,70-Math.cos(a+.24)*190); c.fill() }
  if(ad==="uyku"){ daire(c,"#f6e6c8",-84,-32,8); daire(c,Z,-80,-34,7.4); for(let i=0;i<16;i++){ const x=((i*67.3)%210)-105, y=((i*29.7)%34)-47, q=.35+.65*Math.abs(Math.sin(t*.8+i*1.7)); c.fillStyle=`rgba(246,230,200,${q*.8})`; yildiz(c,x,y,1.1+(i%3)*.6,i) } }
  if(ad==="tasiyor"||ad==="yolda") for(let i=0;i<5;i++){ const q=((i/5+t*.45)%1)**1.8, q2=q+.05+q*.13; for(const s of [-1,1]) cizgi(c,`rgba(255,255,255,${.15+q*.6})`,1+q*3.4,`M${s*(64+q*50)} ${26+q*28}L${s*(64+q2*50)} ${26+q2*28}`) }   // akan yol
  c.save(); c.translate(p.bx*14,p.by*8+Math.sin(t*1.7)*.7); c.rotate(p.egim);
  c.translate(0,40); c.scale(p.boyut*(2-p.esne),p.boyut*p.esne); c.translate(0,-40);     // alttan esner
  const ox=p.gx*11, oy=p.gy*8, kasS=kasSiniri(p,33), GR=GOZLER[gozRenk]||GOZLER.mavi, SE=SEKIL[gozSekil]||SEKIL.oval, gd=kis(p.gozD,0,1.15);

  for(const s of [-1,1]){
    const don=kis(p.gx*.55+p.bx*.35,-1.2,1.2), k=1+s*p.gx*.03, uz=1-.17*Math.max(0,s*don), kr=Math.max(kirp[s<0?0:1],.95*(tekGoz?.[s<0?0:1]||0)), sas=-s*p.sasi*7, me=s>0?1+.16*p.mercek:1, nk=Math.max(.001,1-kis(gd,0,1));
    const cx=s*33*(1-.05*Math.abs(don))+ox, cy=-7+oy, rx=16.5*uz*p.en*k*(1+kr*.12)*SE[0]*me*nk, ry=Math.max(1.6*nk,22*p.boy*k*(1-kr)*SE[1]*me*nk);
    const yv=ara(SE[2],1,kis(Math.max(p.mutlu,p.uyku,kr),0,1)), gozYol=()=>{ c.beginPath(); if(yv>.99) c.ellipse(cx,cy,rx,ry,0,0,TAU); else c.roundRect(cx-rx,cy-ry,rx*2,ry*2,{x:rx*yv,y:ry*yv}) };
    c.fillStyle=M; gozYol(); c.fill();
    const isik=kis(1-Math.max(p.mutlu,p.uyku)*1.6,0,1)*kis(1-kr*2.2,0,1)*kis(p.boy*2-.6,0,1), b=kis(p.parilti,.3,1.6);
    if(isik>.02){
      c.save(); c.clip(); c.globalAlpha=isik;
      const ix=cx+p.gx*3+sas, g=c.createRadialGradient(ix,cy+ry*.55,1,ix,cy+ry*.45,ry*.95);
      g.addColorStop(0,GR[0]); g.addColorStop(.55,GR[1]); g.addColorStop(1,GR[1]+"00");
      c.fillStyle=g; c.fillRect(cx-rx,cy-ry,rx*2,ry*2);
      if(p.yansi>.02) nesneCiz(c,S.iki?S.iki[s<0?0:1]:esya,cx+p.gx*2+1,cy+ry*.2,.84*p.yansi);
      c.fillStyle=ortam&&vakit==="aksam"?"#ffe9cf":ortam&&vakit==="gece"?"#e8edff":"#fff";
      c.beginPath(); c.ellipse(cx-rx*.34-p.gx*2.4+sas+p.isikX*4.5,cy-ry*.42-p.gy*2+p.isikY*3.5,rx*.29*b,ry*.25*b,-.3,0,TAU); c.fill();
      c.globalAlpha=isik*.8;
      c.beginPath(); c.arc(cx+rx*.38-p.gx*2+sas-p.isikX*3,cy+ry*.5-p.gy*2-p.isikY*2.4,rx*.12*b*b,0,TAU); c.fill();
      if(b>1.12) yildiz(c,cx+rx*.42+sas,cy-ry*.3,rx*(b-1.02)*.95,t*.6);
      c.restore();
    }
    c.save(); { const x=rx+1.1, y=ry+1.1; c.beginPath(); if(yv>.99) c.ellipse(cx,cy,x,y,0,0,TAU); else c.roundRect(cx-x,cy-y,x*2,y*2,{x:x*yv,y:y*yv}) } c.clip(); c.fillStyle=Z;   // kapaklar yalnızca gözün üstünü örter
    const ry0=22*p.boy*k*SE[1]*me;
    if(p.mutlu>.01){ const ust=cy+ry0*1.08-p.mutlu*(ry0*2.08-6.5); c.beginPath(); c.ellipse(cx,ust+ry0*1.15,rx*1.4,ry0*1.15,0,0,TAU); c.fill() }
    if(p.uyku>.01){ const alt=cy-ry0*1.08+p.uyku*(ry0*2.08-5); c.beginPath(); c.ellipse(cx,alt-ry0*1.15,rx*1.4,ry0*1.15,0,0,TAU); c.fill() }
    const kap=p.kapak+(s>0?p.kapakR:0);
    if(kap>.01){
      const y=cy-ry0+kap*2*ry0, d=rx*1.25, e=-s*p.aci*d;   // içe doğru alçalan kapak = kararlı bakış
      c.beginPath(); c.moveTo(cx-d,cy-ry0*1.3); c.lineTo(cx+d,cy-ry0*1.3);
      c.lineTo(cx+d,y+e); c.quadraticCurveTo(cx,y-1.5,cx-d,y-e); c.closePath(); c.fill();
    }
    c.restore();
    if(kap>.92){ c.save(); c.globalAlpha=kis((kap-.92)*8,0,1); cizgi(c,M,3.6,`M${cx-13} ${cy+3}Q${cx} ${cy-9} ${cx+13} ${cy+3}`); c.restore() }   // kırpılan göz: gülen çizgi
    if(gd>.02&&gozTur){ c.save(); c.translate(cx,cy); c.scale(gd,gd); ozelGoz(c,gozTur,s,S,t,M); c.restore() }
    if(s>0&&p.mercek>.02){ c.save(); c.globalAlpha=kis(p.mercek,0,1); const R=27; cizgi(c,M,9,`M${cx+19} ${cy+20}L${cx+34} ${cy+37}`); cizgi(c,"#f47b2a",5.4,`M${cx+22} ${cy+24}L${cx+34} ${cy+37}`);
      c.strokeStyle=M; c.lineWidth=6; c.beginPath(); c.arc(cx,cy,R,0,TAU); c.stroke(); c.strokeStyle="#ffd9a0"; c.lineWidth=2.6; c.stroke(); c.fillStyle="rgba(255,255,255,.16)"; c.fill(); cizgi(c,"rgba(255,255,255,.75)",2.6,`M${cx-20} ${cy-9}Q${cx-16} ${cy-18} ${cx-7} ${cy-21}`); c.restore() }
    if(p.kasG>.02){
      const by=cy-Math.max(ry0,12)-5.5-Math.min(p.kasY+(s>0?p.kasFark:0),kasS)+kap*9, a=s*p.kasA;
      c.save(); c.globalAlpha=p.kasG; c.translate(cx+s*1.5,by); c.rotate(-a); c.strokeStyle=M; c.lineWidth=3.4;
      c.beginPath(); c.moveTo(-8,1.1); c.quadraticCurveTo(0,-2.4,8,1.1); c.stroke(); c.restore();
    }
    if(p.yanak>.02){ const f=1+Math.max(0,p.yanak-1)*.3; c.fillStyle=`rgba(255,92,92,${Math.min(.62,.42*p.yanak)})`; c.beginPath(); c.ellipse(s*(55-Math.max(0,s*don)*4)+ox*.7,17+oy*.8+zip*3,8*f*(1+Math.abs(zip)*.06)*(1-.3*Math.max(0,s*don)),4.8*f,0,0,TAU); c.fill() }
  }

  const ax=ox*1.02, ay=25+oy*.8;                                               // ağız öne çıkık: başla birlikte daha çok kayar
  if(p.agizG>.02){
    c.save(); c.globalAlpha=kis(p.agizG,0,1); c.translate(ax,ay); c.strokeStyle=c.fillStyle=M; c.lineWidth=3;
    const e=Math.max(1,p.agizEn),k=p.agizK,a=Math.max(0,p.agizA);
    c.beginPath(); c.moveTo(-e,0); c.quadraticCurveTo(0,k*2-a*.35,e,0);
    if(p.buk>.3&&a<1){ const b=p.buk*1.5; c.beginPath(); for(let i=0;i<=24;i++){ const q=i/12-1; c.lineTo(q*(e+2),k*(1-q*q)*.7+Math.sin(q*7+t*8)*b) } c.stroke() }
    else if(a>.4){ c.bezierCurveTo(e,k+a*1.1,-e,k+a*1.1,-e,0); c.closePath(); c.fill(); c.stroke();
      c.clip(); c.fillStyle="#ff7a70"; c.beginPath(); c.ellipse(0,k*.8+a*1.05,e*.62,a*.55,0,0,TAU); c.fill();
      if(p.dis>.05&&a>2.4){ c.fillStyle="#fff"; c.globalAlpha*=kis(p.dis,0,1); c.beginPath(); c.moveTo(-e,-2); c.lineTo(e,-2); c.lineTo(e,1.6); c.quadraticCurveTo(0,k*2-a*.35+a*.75,-e,1.6); c.fill() }
    } else c.stroke();
    c.restore();
  }
  if(p.dil>.04){ const L=8*p.dil, y=ay+p.agizK*.9+Math.max(0,p.agizA)*.45; c.fillStyle=M; c.beginPath(); c.roundRect(ax-5.6,y-1,11.2,L+3.2,[0,0,5.6,5.6]); c.fill(); c.fillStyle="#ff7a70"; c.beginPath(); c.roundRect(ax-4,y-1,8,L+1.6,[0,0,4,4]); c.fill(); cizgi(c,"#d9534b",1.1,`M${ax} ${y}V${y+L*.55}`) }
  if(S.sakiz>.3){ const R=S.sakiz; daire(c,SK,ax,ay+R*.5,R+1.5); daire(c,"#ff8fb5",ax,ay+R*.5,R); daire(c,"rgba(255,255,255,.75)",ax-R*.38,ay+R*.1,R*.2,R*.28) }
  if(S.yapis>.02){ c.globalAlpha=S.yapis; const d=`M${ax-19} ${ay-3}q5-9 12-5q6-8 13-1q10-4 12 5q7 6-1 11q0 9-10 6q-6 7-13 0q-9 3-10-6q-7-4-3-10z`; cizgi(c,SK,3,d); yol(c,"#ff8fb5",d); daire(c,"rgba(255,255,255,.7)",ax-8,ay,2.4,1.6); c.globalAlpha=1 }
  if(S.balonB){ c.fillStyle="rgba(190,230,247,.75)"; c.beginPath(); c.arc(ax+5+S.balonB*.8,ay-9,S.balonB,0,TAU); c.fill(); daire(c,"rgba(255,255,255,.9)",ax+4+S.balonB*.5,ay-10-S.balonB*.3,S.balonB*.18) }
  if(S.salya){ c.fillStyle="#bfe6f7"; const q=S.salya; c.beginPath(); c.ellipse(ax-5,ay+8+q*8,1.6,2+q*4,0,0,TAU); c.fill() }
  if(p.durbun>.02){ c.save(); c.translate(ox*.6,-7+(1-p.durbun)*70); kutu4(c,SK,-14,-7,28,14,4); for(const s of [-1,1]){ daire(c,SK,s*33,0,26); daire(c,"#4a4560",s*33,0,22.5); daire(c,"#8fd0f0",s*33,0,18.5); daire(c,"#5aa6d6",s*33+p.gx*5,p.gy*5+3,12); daire(c,SK,s*33+p.gx*7,p.gy*6+1,7); daire(c,"rgba(255,255,255,.8)",s*33-7,-8,4.4,3.2) } c.restore() }
  if(S.numara){ c.save(); c.globalAlpha=S.numara; c.translate(0,(1-S.numara)*-26); for(const s of [-1,1]){ c.strokeStyle=SK; c.lineWidth=2.6; c.beginPath(); c.arc(s*33+ox,-5+oy,23,0,TAU); c.stroke() } cizgi(c,SK,2.6,`M${-10+ox} ${-7+oy}Q${ox} ${-11+oy} ${10+ox} ${-7+oy}`); c.restore() }
  c.save(); c.translate(ox*.4,oy*.2);                                         // şapka başın arkasında kalır, daha az kayar
  if(kiyafet==="gozluk") gozlukCiz(c,ox*.5,-7+oy*.6-(1-p.gozluk)*50);
  const ku=Math.max(S.kulaklik||0,kiyafet==="kulaklik"?p.sapka:0); if(ku>.02) { c.save(); c.translate(0,zip*2.4); c.rotate(-sal*.05); kulaklikCiz(c,ku); c.restore() }
  if(S.tac) tacCiz(c,S.tac,t); else if(p.sapka>.05&&["yilbasi","parti","baslik"].includes(kiyafet)) { c.save(); c.translate(0,oy*.6-kis(Math.max(p.kasY,p.kasY+p.kasFark*.7)-1,0,8)); sapkaCiz(c,kiyafet,t,kis(p.sapka,0,1.2),sal); c.restore() }
  c.restore();
  if(p.pil>.02){
    c.save(); c.globalAlpha=kis(p.pil,0,1); c.translate(ax,ay+3); c.strokeStyle=c.fillStyle=M; c.lineWidth=2.4;
    c.beginPath(); c.roundRect(-14,-6.5,26,13,3.5); c.stroke(); c.beginPath(); c.roundRect(13.4,-2.6,2.6,5.2,1); c.fill();
    c.fillStyle="#c9261d"; c.globalAlpha=kis(p.pil,0,1)*(.55+.45*Math.sin(t*4)); c.beginPath(); c.roundRect(-11.2,-3.8,5,7.6,1.4); c.fill(); c.restore();
  }
  if(p.ter>.02){
    const q=(t*.55)%1, y=-26+q*15; c.fillStyle=`rgba(255,255,255,${p.ter*.95*(1-q*q)})`;
    c.beginPath(); c.moveTo(59,y-7); c.bezierCurveTo(65,y+1,63,y+5,59,y+5); c.bezierCurveTo(55,y+5,53,y+1,59,y-7); c.fill();
  }
  c.restore();

  const esyaCiz=()=>{ c.save(); c.translate(E.x,E.y); c.rotate(E.d||0); nesneCiz(c,esya,0,0,E.o*1.05); c.restore() };
  const tutar=(e,ad,q,cift,ciz)=>{ const [gen,alt]=GEN[ad]||[7,3], v={x:e.x,y:e.y,d:e.d,o:e.o,gen,alt}; tutCiz(c,v,q,0,cift); ciz(); tutCiz(c,v,q,1,cift) };
  if(E) { if(E.y>8&&E.o===1&&!(S.tutQ>.5)&&E.y<60){ c.fillStyle=css(murekkep,.14); c.beginPath(); c.ellipse(E.x,49,kis(4+E.y*.2,4,11),1.8,0,0,TAU); c.fill() } if(S.tutQ>.01) tutar(E,esya,S.tutQ,S.tutCift,esyaCiz); else esyaCiz() }
  if(p.kase>.02){                                                             // başının üstündeki hazne
    const y=-28-(1-p.kase)*30; c.fillStyle="#1d1926"; c.beginPath(); c.roundRect(-21,y-3,42,13,[3,3,8,8]); c.fill();
    c.fillStyle="#f47b2a"; c.beginPath(); c.roundRect(-19,y-1,38,9,[1.5,1.5,6.5,6.5]); c.fill(); c.fillStyle="#ffa65e"; c.beginPath(); c.roundRect(-19,y-1,38,2.6,1.3); c.fill();
  }
  if(S.pence) penceCiz(c,S.pence);
  if(p.balon>.02){
    c.save(); c.translate(72,-17); c.scale(p.balon,p.balon); c.fillStyle="#fff"; const q=S.balonEsya||0;
    c.beginPath(); for(const [x,y,r] of [[-9,2,12],[9,3,12.5],[0,-7,13],[1,8,12]]){ c.moveTo(x+r,y); c.arc(x,y,r,0,TAU) } c.fill(); daire(c,"#fff",-21,20,3.6); daire(c,"#fff",-28,27,2.1);
    if(q<1) for(let i=0;i<3;i++) daire(c,css(KOYU,1-q),-8+i*8,1-Math.max(0,Math.sin(t*4-i*.8))*4,2.4);
    if(q>0) nesneCiz(c,S.balonAd||esya,0,0,1.05*q); c.restore();
  }
  if(p.dalga>.02){ c.strokeStyle=css(murekkep,p.dalga); c.lineWidth=3;
    for(const s of [-1,1]) for(let i=0;i<3;i++){
      const b=(3+(6-i*1.5)*Math.abs(Math.sin(t*(5+i*1.3)+i*1.7+s)))*p.dalga, x=s*(75+i*7.5);
      c.beginPath(); c.moveTo(x,-b-4); c.lineTo(x,b-4); c.stroke();
    }}
  if(p.unlem>.02) for(const s of ad==="dur"?[-1]:[-1,1]){
    c.fillStyle=css(murekkep,p.unlem*(.45+.55*Math.abs(Math.sin(t*4))));
    c.beginPath(); c.roundRect(s*82-3,-19,6,20,3); c.fill(); c.beginPath(); c.arc(s*82,8,3.4,0,TAU); c.fill();
  }
  if(S.yildizlar>0||S.donen>0) for(let i=0;i<5;i++){ const a=t*3.4+i*TAU/5; c.fillStyle=`rgba(255,208,51,${S.yildizlar||S.donen})`; yildiz(c,p.bx*14+Math.cos(a)*50,-39+Math.sin(a)*6,4.6+Math.sin(a)*1.4,t*2+i) }
  if(S.yas>0) for(const s of [-1,1]){ const x=p.bx*14+s*42, q=S.yas; c.fillStyle=`rgba(150,212,245,${.85*q})`; c.beginPath(); c.moveTo(x-3,-2); c.quadraticCurveTo(x+s*9,14,x+s*7,52); c.lineTo(x+s*7+6,52); c.quadraticCurveTo(x+s*10+3,12,x+3,-2); c.fill(); for(let i=0;i<3;i++){ const k=(t*1.3+i/3)%1; daire(c,`rgba(255,255,255,${.8*q})`,x+s*(3+k*5)+1,2+k*46,1.2,2.4) } }
  if(S.iki) S.iki.forEach((k,i)=>{ const x=i?84:-84, bak=p.gx*(i?1:-1)>.3?1.14:1; c.save(); c.translate(x,2); c.scale(S.ikiQ*bak,S.ikiQ*bak); daire(c,"#fff",0,0,19); nesneCiz(c,k,0,0,1.35); c.restore() });
  if(S.soru>0){ c.save(); c.translate(76,-12); c.scale(S.soru,S.soru); daire(c,"#fff",0,0,20); yol(c,"#fff","M-16 8L-27 21L-7 17z"); nesneCiz(c,esya,-3,1,1.3); c.fillStyle="#f47b2a"; c.font='800 19px "Baloo 2",sans-serif'; c.fillText("?",8,-3+Math.sin(t*4)*1.2); c.restore() }
  if(S.sahneEsya){ const e=S.sahneEsya, f=()=>{ c.save(); c.translate(e.x,e.y); c.rotate(e.d); nesneCiz(c,e.ad,0,0,e.o); c.restore() }; e.tut?tutar(e,e.ad,1,0,f):f() }
  if(S.hiz>0) for(let i=0;i<22;i++){ const a=i*2.399, q=((t*2.6+i*.37)%1), r0=46+q*80; cizgi(c,`rgba(255,255,255,${.75*S.hiz*(1-q*.4)})`,1.2+q*1.8,`M${(Math.cos(a)*r0*1.25).toFixed(1)} ${(Math.sin(a)*r0*.75).toFixed(1)}L${(Math.cos(a)*(r0+14+q*16)*1.25).toFixed(1)} ${(Math.sin(a)*(r0+14+q*16)*.75).toFixed(1)}`) }
  if(S.hali>0){ c.save(); c.globalAlpha=S.hali; c.fillStyle="#c2453c"; c.fillRect(-yari,43,yari*2,8); for(let x=-yari-8+(-t*60)%16;x<yari+16;x+=16){ c.fillStyle="#ffd033"; c.beginPath(); c.moveTo(x,51); c.lineTo(x+8,44); c.lineTo(x+16,51); c.fill() } c.restore() }
  if(S.kapi!==undefined&&S.kapi<1){ const z=1.25*Math.pow(2.6,S.kapi), w1=46*z, y1=-34*z+4, a=kis(S.kapi*6,0,1)*kis((1-S.kapi)*5,0,1); c.save(); c.globalAlpha=a; for(const [r,k] of [[SK,13],["#a8683a",9]]) cizgi(c,r,k*Math.min(2,z),`M${-w1} ${90*z}V${y1}H${w1}V${90*z}`); c.restore() }
  if(S.geri>0) for(const s of [-1,1]){ c.fillStyle=`rgba(226,59,59,${S.geri*.32})`; c.beginPath(); c.arc(s*yari,0,34,0,TAU); c.fill(); c.fillStyle=`rgba(226,59,59,${S.geri})`; c.beginPath(); c.roundRect(s*(yari-7)-4,-12,8,24,4); c.fill() }
  if(S.yuva>0){ const q=S.yuva; for(const s of [-1,1]){ const x=s*ara(yari+40,yari-6,q); cizgi(c,SK,29,`M${x} -60V60`); cizgi(c,"#f47b2a",24,`M${x} -60V60`); cizgi(c,"#ffa65e",4,`M${x-s*9} -60V60`) } const y=ara(-90,-51,q); cizgi(c,SK,17,`M${-yari} ${y}H${yari}`); cizgi(c,"#f47b2a",12,`M${-yari} ${y}H${yari}`); if(q>.98) daire(c,"#7be08a",0,-47,2.6) }
  if(S.ayna>0){ const y=ara(95,6,S.ayna); c.save(); c.translate(90,y); cizgi(c,SK,9,"M0 24V60"); cizgi(c,"#f47b2a",5.4,"M0 24V60"); daire(c,SK,0,0,19,26); daire(c,"#f47b2a",0,0,16.6,23.6); daire(c,"#cfe9f5",0,0,13,20); daire(c,SK,-4.4,-3,2.8,3.8); daire(c,SK,4.4,-3,2.8,3.8); daire(c,"#fff",-5.2,-4.4,.9); daire(c,"#fff",3.6,-4.4,.9); cizgi(c,SK,1.4,`M-3 5Q0 ${5+p.agizK*.7} 3 5`); cizgi(c,"rgba(255,255,255,.8)",2,"M-8-11L-3-16"); c.restore() }
  if(S.toz){ c.save(); c.translate(S.toz.x,S.toz.y); c.rotate(S.toz.d); cizgi(c,SK,7,"M0 8V70"); cizgi(c,"#a8683a",4,"M0 8V70"); for(const [x,y,q] of [[-8,2,8],[8,2,8],[-6,-9,8],[6,-9,8],[0,-15,7],[0,-3,10]]) daire(c,SK,x,y,q+1.6); for(const [x,y,q] of [[-8,2,8],[8,2,8],[-6,-9,8],[6,-9,8],[0,-15,7],[0,-3,10]]) daire(c,"#ffb0c4",x,y,q); c.restore() }
  if(S.bez){ if(S.bez.q<1){ c.fillStyle=`rgba(255,255,255,${.22*(1-S.bez.q)})`; c.fillRect(-yari,-50,yari*2,100) } elCiz(c,{x:S.bez.x+2,y:S.bez.y+4,d:0,i:1}); const k="M-15-8Q-8-14 0-9T15-10L17 7Q8 12 0 8T-16 9z"; c.save(); c.translate(S.bez.x,S.bez.y); cizgi(c,SK,4,k); yol(c,"#8fd0f0",k); cizgi(c,"#5aa6d6",1.6,"M-9-2Q0 2 10-3"); c.restore() }
  if(S.jong>.02) ["elma","portakal","top"].forEach((ad,i)=>{ const u=(S.jongT/1.5+i/3)%1, k=u<.5?u*2:u*2-1, x=(u<.5?-1:1)*(-42+84*k); c.save(); c.translate(x,28-4*66*k*(1-k)); c.rotate(S.jongT*5+i); nesneCiz(c,ad,0,0,.95*S.jong); c.restore() });
  if(S.acikKitap?.q>0){ const {q,cevir}=S.acikKitap; c.save(); c.translate(0,ara(95,44,q)); const d="M0-13C-10-19-28-18-36-14V14C-28 10-10 9 0 15C10 9 28 10 36 14V-14C28-18 10-19 0-13z"; cizgi(c,SK,7,d); cizgi(c,"#8a5bd6",4,d); yol(c,"#fff6e2",d); cizgi(c,"#d8ccb2",1.4,"M0-13V15"); for(const s of [-1,1]) for(let i=0;i<4;i++) cizgi(c,"#b9b0c9",1.5,`M${s*7} ${-7+i*5}Q${s*18} ${-11+i*5} ${s*(i===3?20:29)} ${-9+i*5}`); if(cevir>0){ const x=36*Math.cos(cevir*Math.PI); const e=`M0-13Q${x*.5} ${-20-10*Math.sin(cevir*Math.PI)} ${x} ${-14-9*Math.sin(cevir*Math.PI)}V${14-9*Math.sin(cevir*Math.PI)}Q${x*.5} ${8-6*Math.sin(cevir*Math.PI)} 0 15z`; cizgi(c,SK,1.6,e); yol(c,"#fffdf5",e) } c.restore() }
  if(S.tane){ c.save(); c.translate(S.tane.x,S.tane.y); c.rotate(S.tane.d); for(let i=0;i<3;i++){ c.rotate(Math.PI/3); cizgi(c,"#8fc4e8",4,"M0-8V8"); cizgi(c,"#fff",2.2,"M0-8V8M-2.6-7L0-4.6L2.6-7M-2.6 7L0 4.6L2.6 7") } c.restore() }
  if(S.damla>.02) for(let i=0;i<7;i++){ const {x,y}=damlaYeri(i,S.damlaT); cizgi(c,`rgba(120,185,230,${.3*S.damla})`,3.4,`M${x} ${Math.max(-54,y-34)}Q${x+1.6} ${y-14} ${x} ${y}`); daire(c,`rgba(95,165,220,${.8*S.damla})`,x,y,3.6,4.8); daire(c,`rgba(255,255,255,${.9*S.damla})`,x-1.1,y-1.6,1.1,1.5) }
  for(const K of [S.kelebek2,S.kelebek]) if(K){ const {x,y,kon}=K, f=kon?.55+.45*Math.sin(t*3.4):Math.abs(Math.sin(t*15))*.85+.15; c.save(); c.translate(x,y); c.rotate(kon?0:.25*Math.sin(t*2)); for(const s of [-1,1]){ c.save(); c.scale(s*f,1); for(const [r,k] of [[SK,1.6],[K.renk||"#8a5bd6",0]]){ daire(c,r,8,-5,7.4+k,6.4+k); daire(c,r,6.4,5,5.2+k,4.6+k) } daire(c,"#ffd033",9,-5,2.8); daire(c,"#ff9ac0",7,5,1.9); c.restore() } cizgi(c,SK,2.8,"M0-6V7"); cizgi(c,SK,1.1,"M0-6Q-2-10-4.4-11M0-6Q2-10 4.4-11"); c.restore() }
  if(S.harita) { haritaCiz(c,S.harita); }
  if(S.kedi){ for(let i=S.kedi.yavru||0;i>0;i--){ c.save(); c.translate(S.kedi.x-16-i*17,S.kedi.y+4); c.scale(.5,.5); kediCiz(c,{...S.kedi,x:0,y:0,s:S.kedi.s+i*.4}); c.restore() } kediCiz(c,S.kedi) }
  if(ilerleme!==null&&!S.kedi&&!S.harita&&!S.hali) yolCiz(c,kis(ilerleme,0,1),M);
  if(S.tkm){ const {ben,sen,acik,y}=S.tkm; [[sen,-80],[ben,80]].forEach(([k,x],i)=>{ c.save(); c.translate(x,2+y); c.scale(S.tkm.q??1,S.tkm.q??1); daire(c,"#fff",0,0,19); c.scale(1.35,1.35); ISARET[acik?k:"tas"](c); c.restore(); c.fillStyle=M; c.font='700 9px "Baloo 2",sans-serif'; c.textAlign="center"; c.fillText(i?"Ben":"Sen",x,34) }); c.textAlign="start" }
  for(const e of S.eller||[]) elCiz(c,e);
  if(S.mendil?.q>.05){ const {x,y,w}=S.mendil, a=Math.sin(w*7.85), b=Math.sin(w*7.85-1), d=`M${x-2} ${y}Q${x+10+a*6} ${y-14} ${x+22+a*9} ${y-10+b*7}L${x+26+b*8} ${y+8+b*8}Q${x+14+a*4} ${y+3} ${x+7} ${y+14+a*4}z`; cizgi(c,SK,4,d); yol(c,"#e23b3b",d); cizgi(c,"#fff",1.4,`M${x+9+a*3} ${y-3}L${x+20+b*6} ${y-2+b*5}`) }
  if(S.kalpQ>.02){ const b=S.kalpQ*(1+.09*Math.sin(t*7)); c.fillStyle="#e83052"; kalp(c,S.kalpX||0,(S.kalpY||0)+1,9.5*b); daire(c,"rgba(255,255,255,.7)",(S.kalpX||0)-4*b,(S.kalpY||0)-4*b,1.8*b,1.4*b) }
  if(S.sinek){ const {kon}=S.sinek, f=kon?.5:Math.sin(t*90)*.6, x=0, y=0; c.save(); c.translate(S.sinek.x,S.sinek.y); c.scale(S.sinek.suslu?2:1.6,S.sinek.suslu?2:1.6);
    c.fillStyle="#cfe6f5"; for(const s of [-1,1]){ c.beginPath(); c.ellipse(x+s*2.6,y-2.4,3.4,1.9,s*(-.5+f),0,TAU); c.fill() } daire(c,"#1d1926",x,y,2.2,2.7); daire(c,"#e23b3b",x-1,y-1.9,.8); daire(c,"#e23b3b",x+1,y-1.9,.8); if(S.sinek.suslu){ yol(c,SK,"M-2.6-2.6L.4-9.4L3-2.6z"); yol(c,"#ffd033","M-1.7-3.1L.4-7.8L2.1-3.1z"); daire(c,"#e23b3b",.4,-8.8,1) } c.restore() }
  for(const q of parca){
    const a=kis(q.o/.35,0,1);
    if(q.tur==="kalp"){ c.fillStyle=`rgba(232,48,82,${a})`; kalp(c,q.x,q.y,q.r) }
    else if(q.tur==="z"){ c.fillStyle=css(murekkep,a); c.font=`800 ${q.r*2.4}px "Baloo 2",sans-serif`; c.fillText("z",q.x,q.y) }
    else if(q.tur==="konfeti"){ c.save(); c.globalAlpha=a; c.translate(q.x,q.y); c.rotate(q.d*2); c.scale(1,Math.cos(q.d*5)); c.fillStyle=q.renk; c.fillRect(-1.7,-1.2,3.4,2.4); c.restore() }
    else if(q.tur==="kar") daire(c,`rgba(255,255,255,${a*.95})`,q.x+Math.sin(q.d)*3,q.y,q.r);
    else if(q.tur==="sakiz") daire(c,`rgba(255,143,181,${a})`,q.x,q.y,q.r);
    else if(q.tur==="puf"){ c.fillStyle=`rgba(255,255,255,${a*.8})`; c.beginPath(); c.arc(q.x,q.y,q.r*(2-a),0,TAU); c.arc(q.x-q.r,q.y+1.5,q.r*.8*(2-a),0,TAU); c.fill() }
    else if(q.tur==="nota"){ c.save(); c.globalAlpha=a; c.translate(q.x,q.y); c.rotate(Math.sin(q.d*2)*.2); daire(c,M,0,0,2.6,2); cizgi(c,M,1.3,"M2-.4V-8.6q3 .6 3.4 3.6"); c.restore() }
    else { c.fillStyle=`rgba(255,255,255,${a})`; yildiz(c,q.x,q.y,q.r,q.d) }
  }
  if(S.flas>0){ c.fillStyle=`rgba(255,255,255,${S.flas})`; c.fillRect(-yari,-50,yari*2,100) }
  if(p.perde>.01){ const R=(1-kis(p.perde,0,1))**1.5*135; c.fillStyle="#0c0a14"; c.beginPath(); c.rect(-yari-1,-51,yari*2+2,102); c.arc(0,0,R,0,TAU,true); c.fill() }
  if(p.gece>.01){ c.fillStyle=`rgba(8,8,24,${.62*kis(p.gece,0,1)})`; c.fillRect(-yari,-50,yari*2,100) }
  c.restore();
}

// Kaşlar ekranın üstünden taşmasın: o anki duruşta çıkabilecekleri en yüksek yer
const kasSiniri=(p,cx=0)=>{ const olcek=p.boyut*p.esne, y=40+((-46.5-p.by*8+Math.abs(cx*Math.sin(p.egim))*.6)-40)/olcek; return (-7+p.gy*8-Math.max(22*p.boy,12)-5.5)-y };
// Ekrana giren ve çıkan parçalar: [giriş kayması x, y, ölçek], [çıkış kayması x, y, ölçek]
const GIRCIK={esya:[[0,0,-1],[0,0,-1]],sahneEsya:[[0,70,0],[0,90,0]],pence:[[0,-95,0],[0,-95,0]],el:[[0,85,0],[0,95,0]],toz:[[0,100,0],[0,120,0]],bez:[[0,110,0],[0,120,0]],sinek:[[190,-30,0],[150,-60,0]],kelebek:[[-140,-20,0],[150,-60,0]],kelebek2:[[-150,-20,0],[150,-60,0]],tane:[[0,-40,0],[0,0,0]],kedi:[[0,0,0],[0,60,0]]};
const EKRANDA=(k,e)=>(e.o??1)>.05&&Math.abs(e.x)<135&&(e.y??41)>-80&&(e.y??41)<(k==="el"||k==="toz"||k==="bez"?100:75);
const SOLAN=["soru","ikiQ","hiz","hali","yuva","ayna","kulaklik","tac","yildizlar","donen","yas","numara","salya","balonB","sakiz","yapis","jong","damla","tutQ","kalpQ","disko"];
class RobotYuzu{
  constructor(tuval){
    this.tuval=tuval; this.c=tuval.getContext("2d"); this.ad="bekliyor"; this.esya="kutu"; this.ses=false; this.dik=false;
    this.p={...NORMAL}; this.v=Object.fromEntries(Object.keys(NORMAL).map(k=>[k,0])); this.h0={...NORMAL}; this.S={}; this.yari=111;
    this.zemin=rgb(DURUMLAR.bekliyor.zemin); this.murekkep=[...KOYU];
    this.t=0; this.basla=0; this.kirp=[0,0]; this.kirpT=[-9,-9]; this.sonraki=1.6; this.uzun=null;
    this.goz={x:0,y:0,sonra:1}; this.hedef=null; this.parca=[]; this.sevgi=0; this.okra=0; this.yon=0; this.karanlik=0;
    this.sal=0; this.salV=0; this.zip=0; this.zipV=0; this.ortam=true; this.ilerleme=null; this.adaylar=null; this.yan=0; this.yanV=0; this.on=0; this.yanH=0; this.onH=0; this.yatik=0; this.cesit=0; this.guc=1; this.karisim=null; this.isikH=null; this.hareket=0; this.huySonra=7; this.durt=[]; this.sonHuy={};
    this.kiyafet="yok"; this.gozRenk="mavi"; this.gozSekil="oval"; this.karakter="dengeli"; this.gunluk=false; this.D=null; this.bolum=0; this.dikkat=false; this.hafiza={keyif:0,basari:0,kacirma:0,gordu:0,sinekN:0,kelebekN:0,kediN:0,...Object.fromEntries(Object.keys(NESNELER).map(k=>["d_"+k,0]))}; this.saat=null;
    this.sakin=matchMedia("(prefers-reduced-motion:reduce)").matches;
    this.olcu(); this.gozcu=new ResizeObserver(()=>this.olcu()); this.gozcu.observe(tuval);
    let son=performance.now();
    this.gucModu="oto"; this.nitelik=2; this.olcum={kare:0,ms:0,hedef:60}; let sayac=0, topla=0, sayT=son, borc=0, agirT=0;
    const dongu=n=>{                                                          // gereken kadar kare: sahne 60, sakin bekleme 30, uyku 15
      this.raf=requestAnimationFrame(dongu); const hedef=this.kareHedefi(), ara=1000/hedef; if(n-son<ara-3) return;
      const gec=Math.min(.1,(n-son)/1000); son=n; const b=performance.now(), k=Math.ceil(gec/.034); for(let i=0;i<k;i++) this.adim(gec/k); this.ciz(); topla+=performance.now()-b; sayac++;
      if(n-sayT>1000){ const sn=(n-sayT)/1000; this.olcum={kare:Math.round(sayac/sn),ms:topla/sayac,hedef,olcek:this.oran}; 
        if(this.gucModu==="oto"&&!document.hidden&&hedef===60){ agirT=sayac/sn<48?agirT+1:0; if(agirT>=3&&this.nitelik>1.2){ this.nitelik=this.nitelik>1.5?1.5:1.2; agirT=0; this.olcu() } }      // 3 sn boyunca yetişemezse çözünürlüğü düşürür
        sayac=0; topla=0; sayT=n } };
    this.raf=requestAnimationFrame(dongu);
  }
  kareHedefi(){
    const t=this.t, tas=this.gucModu==="tasarruf"; if(this.gucModu==="tam") return 60;
    const canli=this.H&&!AGIR.has(this.H.ad)||this.gecis&&t-this.gecis.t<.6||t-this.basla<1.2||this.sars>0||this.sevgi>0||this.D?.s>.7||this.hedef||this.yon||this.cumle||t-Math.max(...this.kirpT)<.35&&t>=Math.min(...this.kirpT)||t>this.sonraki-.03||this.parca.some(q=>q.tur!=="kar"&&q.tur!=="z")||Math.abs(this.yanV)>4||Math.abs(this.yan)>5||Object.keys(this.katman||{}).length>0&&!AGIR.has(this.H?.ad)&&!["uyku"].includes(this.ad);
    if(this.ad==="uyku"&&!this.H) return canli&&t-this.basla<1.2?60:tas?8:15; if(canli||!["bekliyor","sarjda","sarj","onay","dinliyor","saskin"].includes(this.ad)) return tas?30:60; return tas?20:30;
  }
  olcu(){ const o=this.oran=Math.min(this.gucModu==="tasarruf"?1.25:this.nitelik||2,devicePixelRatio||1), w=this.tuval.clientWidth, h=this.tuval.clientHeight;
    if(w&&h){ this.tuval.width=w*o; this.tuval.height=h*o; this.yari=50*(this.dik?h/w:w/h); this.ciz() } }
  keyif(x){ const H=this.hafiza; H.keyif=kis(H.keyif+x,-1,1); this.olay?.("hafiza",H) }
  sayac(n){ this.durum("bekliyor"); this.huy("sayac",kis(Math.round(n),1,5999)+2.4) }
  oyna(sen){ const ben=["tas","kagit","makas"][Math.floor(Math.random()*3)], yen={tas:"makas",makas:"kagit",kagit:"tas"}; const sonuc=ben===sen?"berabere":yen[ben]===sen?"ben":"sen"; this.durum("bekliyor"); this.oyun={ben,sen,sonuc}; this.huy("tkm"); return this.oyun }
  evre(){ const n=new Date(), st=this.saat??n.getHours()+n.getMinutes()/60; return st>=23||st<7?"uyku":st<10?"sabah":st<18?"gun":"aksam" }
  gunuYasa(){                                                                 // evre değişince: sabah kalkar, gece yatar
    const e=this.evre(), o=this.evreSon; this.evreSon=e; if(!this.gunluk||!o||o===e||this.H||!["bekliyor","uyku"].includes(this.ad)) { if(this.gunluk&&o&&o!==e&&(this.H||!["bekliyor","uyku"].includes(this.ad))) this.evreSon=o; return }
    if(e==="uyku"&&this.ad==="bekliyor"&&!this.insan){ this.huy("iyiGeceler") } else if(this.ad==="uyku"&&e!=="uyku"){ this.durum("bekliyor"); this.huy("gerin"); this.sirada="kahve"; this.degisti?.("bekliyor") }
  }
  zaman(){ const st=this.saat??new Date().getHours(); return st>=6&&st<10?"sabah":st>=10&&st<17?"gun":st>=17&&st<20?"aksam":"gece" }
  zem(ad){ return ad==="bekliyor"&&this.ortam?ZSAAT[this.vakit||(this.vakit=this.zaman())]:DURUMLAR[ad].zemin }
  yeniYil(){ const n=new Date(); return n.getMonth()===11?n.getFullYear()+1:n.getFullYear() }
  egim(yan,on=0){ this.yanH=kis(yan,-180,180); this.onH=kis(on,-80,80) }
  ivme(x,y,z,dt=1/60){
    dt=kis(dt,.002,.1); const F=this.yer??={x,y,z,sars:0,bos:0,kalk:0,son:0}, k=1-Math.exp(-dt/.16), L=Math.hypot(x-F.x,y-F.y,z-F.z), t=this.t;
    const B=Math.hypot(x,y,z); F.b??=B; const yukari=B-F.b; F.b+=(B-F.b)*(1-Math.exp(-dt/1.4)); F.x+=(x-F.x)*k; F.y+=(y-F.y)*k; F.z+=(z-F.z)*k;
    F.sars=F.sars*Math.exp(-dt/.6)+(L>2?L*dt:0); F.bos=Math.hypot(x,y,z)<3?F.bos+dt:0; F.kalk=yukari>1.1&&yukari<7&&F.sars<1.8?F.kalk+dt:Math.max(0,F.kalk-dt*2);
    if(Math.hypot(F.x,F.y)>3.2) this.yanH=Math.atan2(-F.x,F.y)*180/Math.PI; else this.yanH=(this.yanH||0)*(1-k);      // masada yatıyorsa yan eğim okunmaz
    const on=Math.atan2(F.z,Math.hypot(F.x,F.y))*180/Math.PI; this.on0??=on; this.on0+=(on-this.on0)*dt*.12; this.onH=kis(on-this.on0,-60,60);
    if(L>9){ F.sert=t; if(!F.vur&&t-F.son>1.5) F.vur=t }                       // tek darbe çarpma, art arda gelirse sallama: sakinleşmesini bekler
    const bos=t-F.son>1.8; let o=null;
    if(F.bos>.16&&t-F.son>1) o="dusus"; else if(F.sars>3.4&&bos) o="basdon"; else if(F.vur){ if(t-F.sert>.28){ if(bos&&F.sert-F.vur<.2) o="carp"; F.vur=0 } } else if(F.kalk>.2&&bos&&t-(F.kalkT??-9)>5){ o="havalan"; F.kalkT=t }
    if(o){ F.son=t; F.vur=0; F.kalk=0; this.sarsil(o) }
  }
  vur(g=1){ if(this.sakin) return; this.donma=.045+.035*g; this.sars=Math.max(this.sars||0,2.6*g) }              // kısacık donma ve küçük bir ekran sarsıntısı
  sarsil(o){ this.olay?.("sarsinti",o); if(["yaris","tkm","sayac","acilis","kapanis","yilbasi"].includes(this.H?.ad)) return; this.uyandir();
    if(this.ad==="uyku"){ this.durum("bekliyor"); this.degisti?.("bekliyor") } if(o==="basdon"||o==="dusus"||o==="carp") this.keyif(-.05); this.huy(o) }
  soruMetni(ad=this.esya){ const i=NESNELER[ad].i, u=[...i.toLocaleLowerCase("tr")].reverse().find(k=>EK[k]); return `${i} ${EK[u]} getireyim?` }
  ikisi(a,b){ this.adaylar=[nesneBul(a),nesneBul(b)]; this.durum("ikisi") }
  sec(i){ const ad=this.adaylar?.[i]||["elma","portakal"][i]; this.nesne(ad); this.durum("bekliyor"); this.huy("evet"); this.olay?.("secim",ad) }
  onay(ad){ if(ad) this.nesne(ad); this.durum("onay"); this.jest=null }
  // Sıradaki oyalanma: iki üç küçük hareketten sonra bir büyük; son yediye bakıp tekrar etmez; saat, mevsim, keyif ve yanında biri olması seçimi değiştirir
  oyalan(bos){
    const n=new Date(), st=this.saat??n.getHours(), kis_=[11,0,1].includes(n.getMonth()), k=this.hafiza.keyif, son=this.sonBos??=[];
    if(bos>45&&Math.random()<.22*(KB.sikil??1)&&!son.slice(-3).includes("sikil")) { son.push("sikil"); return "sikil" }
    const KB=(KARAKTERLER[this.karakter]||KARAKTERLER.dengeli).bos; const kucuk=(this.kucukSay||0)<2+(this.cesit%2); this.kucukSay=kucuk?(this.kucukSay||0)+1:0;
    const L=kucuk?{etraf:3,kasOyna:1,sisir:1.4,kokla:1.4,gerin:st<11?3:1,tempo:bos>25?2:1,esne:st>=22||st<8?3:.6,dilli:this.insan?1.5:.4,cene:1.2,seniGoster:this.insan?1.6:.2,tamamdir:this.insan?1.2:.4}
      :{islik:1,sinek:1,durbun:.8,muzik:1+k,uyukla:st>=22||st<8?3:bos>70?2:.5,sakiz:1.2,kelebek:kis_?.4:1.4,jonglor:1.1,oku:st>=18?1.8:1,hayal:1.3,dansRobot:.4,dansDisko:.4+k,dansVals:st>=17?.7:.2,dansHalay:.5+k,dans:1+k*1.5+(this.insan?.8:0),kar:kis_?1.8:0,yagmur:.9,tozal:.5,kedi:.4,kalpYap:this.insan?1.2:.2,gulmeTut:.8,alkis:k>.3?1:.3};
    for(const k in KB) if(HUYLAR[k]&&k!=="sikil"&&(k in L||(HUYLAR[k].sure<4)===kucuk&&!(k==="alkis"&&kucuk))) L[k]=(L[k]??.5)*KB[k]; const A=Object.entries(L).filter(([a,w])=>w>0&&!son.includes(a)); let x=Math.random()*A.reduce((q,[,w])=>q+w,0), ad=A[0][0]; for(const [a,w] of A){ x-=w; if(x<=0){ ad=a; break } }
    son.push(ad); if(son.length>7) son.shift(); return ad;
  }
  cevap(b){ if(this.ad!=="onay") return; this.durum("bekliyor"); this.huy(b?"evet":"tamam"); this.olay?.("cevap",b) }
  basHareketi(x,y){                                                          // evet: baş yukarı aşağı, hayır: sağa sola
    const J=this.jest??={x:{u:x,d:1,z:[]},y:{u:y,d:1,z:[]}};
    for(const [k,v,esik] of [["x",x,.13],["y",y,.1]]){ const e=J[k]; if((v-e.u)*e.d>0) e.u=v; else if((e.u-v)*e.d>esik){ e.d*=-1; e.u=v; e.z.push(this.t) } e.z=e.z.filter(q=>this.t-q<1.8) }
    if(J.y.z.length>=3&&J.y.z.length>J.x.z.length) this.cevap(true); else if(J.x.z.length>=3&&J.x.z.length>J.y.z.length) this.cevap(false);
  }
  yaris(){ this.durum("bekliyor"); this.kirpT=[-9,-9]; this.oyunY={T:7+Math.random()*13}; this.huy("yaris") }
  kirptim(){ if(this.H?.ad==="yaris") this.yarisBit("ben") }
  yarisBit(kim){ const O=this.oyunY; if(!O||O.bitti) return; O.bitti=kim; O.b=this.t-this.H.t; this.H.sure=O.b+3; this.cal(kim==="ben"?[523,659,784,1047]:[330,262]); if(kim==="ben") this.sac("konfeti",16,0,-30,160); this.olay?.("yaris",kim) }
  acilis(){ this.durum("bekliyor"); this.p.perde=1; this.huy("acilis") }
  kapanis(){ this.durum("bekliyor"); this.huy("kapanis") }
  durum(ad){
    if(!DURUMLAR[ad]) return false;
    const F=this.hafiza; if(ad==="teslim"){ F.basari++; F.kacirma=0; this.keyif(.12) } if(ad==="dusurdu"){ F.kacirma++; F.basari=0; this.keyif(-.12) } this.tekGoz=null;
    const iz={teslim:["sevinc",.6],dusurdu:["uzuntu",.5],bulamadi:["uzuntu",.45],dur:["kizgin",.35],buldu:["sevinc",.3]}[this.ad]; if(iz&&this.t-this.basla>1&&IZLER.includes(ad)) this.duygu(iz[0],iz[1],{tut:.8,sonum:3.5,ses:false}); else if(ad!==this.ad&&!IZLER.includes(ad)) this.D=null;     // sahne bitince duygusu kalır, yavaşça söner
    this.dikkat=ad==="aliyor"&&F["d_"+this.esya]>0; if(ad==="dusurdu") F["d_"+this.esya]=(F["d_"+this.esya]||0)+1; if(ad==="teslim") F["d_"+this.esya]=0; if(ad==="teslim"||ad==="dusurdu") this.olay?.("hafiza",F);
    const kaynak=this.S.esya||(this.insan&&{x:this.insan.x*60,y:this.insan.y*30})||{x:0,y:20};
    if(!this.sakin&&this.zem(ad)!==this.zem(this.ad)){ this.gecis={t:this.t,x:kis(kaynak.x,-100,100),y:kis(kaynak.y,-45,45),eski:{zemin:[...this.zemin],murekkep:[...this.murekkep],ad:this.ad}}; this.zemin=rgb(this.zem(ad)); this.murekkep=[...(ad==="uyku"?ACIK:KOYU)] }
    this.guc=1+this.hafiza.keyif*.6;
    let ce; do ce=Math.floor(Math.random()*3); while(ce===this.sonCesit?.[ad]); (this.sonCesit??={})[ad]=ce; this.cesit=ad==="teslim"&&this.karakter==="utangac"?2:ce;      // aynı sahneyi üst üste iki kez aynı oynamaz
    this.ad=ad; this.basla=this.t; this.sevgi=0; this.zSonra=0; this.H=null; this.cumle=null; this.uyandir();
    if(!this.sakin && ad!=="uyku") this.kirpT=[this.t,this.t];              // ifade göz kırparken değişir
    this.sonraki=Math.max(this.sonraki,this.t+2.2);                          // tepkinin doruğunda rastgele kırpma olmaz
    this.cal(DURUMLAR[ad].nota); return true;
  }
  uyandir(){ this.hareket=this.t; this.huySonra=this.t+5+Math.random()*5 }
  nesne(ad){ return this.esya=nesneBul(ad) }
  duygu(ad,s=.6,{ekle=false,tut,sonum=3.2,ses=true}={}){
    if(!DUYGULAR[ad]) return false; const D=this.D, eski=D?.ad===ad?D.s:0, kt=(KARAKTERLER[this.karakter]||{}).duygu?.[ad]??1, y=kis(ekle?eski+s*kt:s*kt,0,1), kat=y>.72?2:y>.38?1:0;
    this.D={ad,s:y,tut:tut??.8+y*1.6,sonum,g:D?.ad===ad?D.g:0}; if(kat===2&&!this.sakin){ if(ad==="sevinc") this.sac("kalp",4,0,-6,130); if(ad==="saskin"||ad==="korku") this.v.by-=8; if(ad==="kizgin") this.v.esne-=1.6 }
    if(ses) this.cal(DUYGULAR[ad].ses[kat]); return true;
  }
  huy(ad,sure){ const H=HUYLAR[ad]; if(!H) return false; this.tekGoz=null; this.bolum=this.hafiza[ad+"N"]||0; if(H.gizli!==1&&this.D&&ad!=="huysuz") this.D.tut=0; this.H={ad,H,t:this.t,sure:sure??H.sure}; if(H.sure<8) this.sonraki=Math.max(this.sonraki,this.t+Math.min(2.4,H.sure)); this.sonHuy[ad]=this.t; this.sevgi=0; this.huySonra=this.t+this.H.sure+(this.H.sure<3.9?2.5+Math.random()*4:5+Math.random()*6)*(KARAKTERLER[this.karakter]?.ara||1); return true }
  soyle(metin){ this.cumle={m:metin.toLocaleLowerCase("tr"),t:this.t}; if(this.ses){ const H=[], son=metin.trim().at(-1); [...this.cumle.m].forEach((k,i)=>{ const u={a:"a",â:"a",e:"e",ı:"u",i:"i",o:"o",ö:"o",u:"u",ü:"i"}[k]; if(u){ const f=340-70*i/metin.length+Math.sin(i*2.3)*38; H.push([i/13,f,f*(i>metin.length-6&&son==="?"?1.5:i>metin.length-6&&son==="!"?1.25:.95),.11,u,.9]) } }); this.sesCal({h:H}) }
    return metin.length/13 }
  karistir(ad,q=.5){ this.karisim=DURUMLAR[ad]?{ad,q}:null }
  isik(x,y){ this.isikH={x:kis(x,-1,1),y:kis(y,-1,1)} }
  bak(x,y){ this.hedef={x:kis(x,-1,1),y:kis(y,-1,1)} }
  birak(){ this.hedef=null }
  don(x){ this.yon=kis(x,-1,1); this.yonT=this.t }
  gece(b){ this.karanlik=b?1:0 }
  once(ad){ return this.t-(this.sonHuy[ad]??-99) }
  kisi(x,y,boy=0){
    if(x===null){ if(this.insan) this.arandi=this.t; this.insan=null; return }
    const kayip=this.t-(this.gordu??-99); if(!this.insan && kayip>.9 && kayip<7 && this.ad==="bekliyor" && !this.H){ this.sevgi=1.5; this.v.esne+=2; this.sac("yildiz",6,0,0,160); this.cal("cee") }   // ce-e!
    const izler=IZLER.includes(this.ad), yeni=!this.insan && this.t-(this.gordu??-9)>3;
    if(yeni && izler){ this.H=null; this.sevgi=this.t-this.hareket>30?2.2:1; if(this.sevgi>2) this.sac("kalp",4,0,-8,120); this.cal("selam") }  // selam; uzun beklediyse daha sevinçli
    if(yeni||this.boy===undefined) this.boy=boy;
    if(izler && !this.H && !yeni && boy){                                     // hızlı yaklaşma irkiltir, yakın durma utandırır
      if(boy-this.boy>.16 && this.once("irkil")>6) this.huy("irkil"); else if(boy>.52 && this.once("utan")>12 && this.once("irkil")>4) this.huy("utan") }
    this.boy+=(boy-this.boy)*.12;
    this.insan={x:kis(x,-1,1),y:kis(y,-1,1)}; this.gordu=this.t; this.hareket=this.t;
    if(this.ad==="onay"&&this.t-this.basla>.6) this.basHareketi(x,y);
  }
  at(tur,x,y,ek={}){ if(this.sakin||this.parca.length>60) return; this.parca.push({tur,x,y,vx:(Math.random()-.5)*14,vy:-16-Math.random()*24,r:3+Math.random()*4,d:Math.random()*3,o:1.1+Math.random()*.6,g:14,...ek}) }
  sac(tur,n,x,y,en){ for(let i=0;i<n;i++) this.at(tur,x+(Math.random()-.5)*en,y+(Math.random()-.5)*22,tur==="konfeti"?{renk:RENK[i%6],vy:-20-Math.random()*45,vx:(Math.random()-.5)*50,g:62,o:2.2+Math.random()}:{}) }
  dokun(x,y){                                                                // x,y: -1..1
    this.uyandir(); if(this.ad==="ikisi") return this.sec(x<0?0:1); if(this.ad==="onay") return this.cevap(true); if(this.ad==="uyku"){ this.durum("bekliyor"); this.huy("esne"); return this.degisti?.(this.ad) }
    if(["yaris","tkm","sayac","kapanis"].includes(this.H?.ad)) return; if(this.H&&this.H.ad!=="huysuz"){ this.H=null; this.tekGoz=null }
    if(Math.abs(y+.1)<.5 && Math.abs(Math.abs(x)-.3)<.18){ const i=x<0?0:1; this.kirpT[i]=this.t+.02; this.uzun=i; this.cal([880]);
      this.durt=this.durt.filter(q=>this.t-q<5); this.durt.push(this.t); this.keyif(-.05); if(this.durt.length>=Math.min(this.hafiza.keyif<-.4?2:9,(KARAKTERLER[this.karakter]||KARAKTERLER.dengeli).durt) && IZLER.includes(this.ad)){ this.durt=[]; this.huy("huysuz") } else if(this.durt.length>1&&IZLER.includes(this.ad)) this.duygu("kizgin",.25,{ekle:true}) }
  }
  oksa(m){ this.uyandir(); if(["yaris","tkm","sayac","kapanis","acilis"].includes(this.H?.ad)) return; this.okra+=m; if(this.okra>(this.H?.ad==="huysuz"?3.6:2.2)){ this.okra=0; this.H=null; this.keyif(.14); this.hafiza.kacirma=0; if(this.ad==="dusurdu") this.durum("bekliyor"); if(this.D?.ad==="kizgin"||this.D?.ad==="uzuntu"){ this.D.s-=.45; this.D.tut=0; if(this.D.s<.1) this.duygu("sevinc",.3) } else this.duygu("sevinc",.36,{ekle:true}); this.sac("kalp",this.D?.s>.6?4:2,0,-8,120) } }
  cal(n){ if(!this.ses||!n) return; if(typeof n==="string") return this.mirilda(n); this.sesCal({s:n.map((f,i)=>[i*.1,f*.94,f,.13,"triangle",.5])}) }
  mirilda(ad){ if(this.ses&&SESLER[ad]) this.sesCal(SESLER[ad]) }
  sesCal({h=[],g=[],s=[]}){ try{
    const A=this.A??=new (window.AudioContext||webkitAudioContext)(); if(A.state==="suspended"&&A.resume) A.resume().catch?.(()=>{});
    if(!this.cikis){ this.cikis=A.createDynamicsCompressor(); this.cikis.connect(A.destination); this.gur=A.createBuffer(1,A.sampleRate,A.sampleRate); const d=this.gur.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1 }
    const T=A.currentTime+.02, zarf=(b,sure,guc,at=.015)=>{ const q=A.createGain(); q.gain.setValueAtTime(.0001,b); q.gain.linearRampToValueAtTime(guc,b+Math.min(at,sure/3)); q.gain.setValueAtTime(guc,b+sure*.55); q.gain.exponentialRampToValueAtTime(.0001,b+sure); return q };
    if(h.length){ const oz=A.createGain(); if(this.agizSes) this.agizSes.gain.setTargetAtTime(0,T,.02); this.agizSes=oz; oz.connect(this.cikis);      // yeni söz eskisini keser
      const kr=KARAKTERLER[this.karakter]||KARAKTERLER.dengeli; for(let [b,f0,f1,sure,u,guc=.85] of h){ f0*=kr.ton; f1*=kr.ton; b*=kr.tempo; sure*=kr.tempo;  const t=T+b, e=zarf(t,sure,guc*.55,.03); e.connect(oz);
        const o=A.createOscillator(); o.type="sawtooth"; const o2=A.createOscillator(); o2.type="triangle"; const lfo=A.createOscillator(), lg=A.createGain(); lfo.frequency.value=6.5; lg.gain.value=f0*.018; lfo.connect(lg);
        for(const x of [o,o2]){ x.frequency.setValueAtTime(f0,t); x.frequency.exponentialRampToValueAtTime(f1,t+sure); lg.connect(x.frequency) }
        UNLU[u].forEach((F,i)=>{ const q=A.createBiquadFilter(); q.type="bandpass"; q.Q.value=5; q.frequency.setValueAtTime(F*.75,t); q.frequency.linearRampToValueAtTime(F,t+sure*.35); const w=A.createGain(); w.gain.value=i?.7:1.5; o.connect(q).connect(w).connect(e) });
        const w2=A.createGain(); w2.gain.value=.22; o2.connect(w2).connect(e); for(const x of [o,o2,lfo]){ x.start(t); x.stop(t+sure+.03) } } }
    for(const [b,sure,F,guc] of g){ const n=A.createBufferSource(); n.buffer=this.gur; n.loop=true; const q=A.createBiquadFilter(); q.type="bandpass"; q.frequency.value=F; q.Q.value=.9; n.connect(q).connect(zarf(T+b,sure,guc,.004)).connect(this.cikis); n.start(T+b); n.stop(T+b+sure+.02) }
    for(const [b,f0,f1,sure,tur,guc] of s){ const o=A.createOscillator(); o.type=tur; o.frequency.setValueAtTime(f0,T+b); o.frequency.exponentialRampToValueAtTime(f1,T+b+sure); o.connect(zarf(T+b,sure,guc*.45)).connect(this.cikis); o.start(T+b); o.stop(T+b+sure+.03) }
  }catch{} }
  adim(dt){
    if(!(this.saatT>this.t)){ this.saatT=this.t+1; this.vakit=this.zaman(); this.gunuYasa(); const n=new Date(); if(n.getMonth()===11&&n.getDate()===31&&n.getHours()===23&&n.getMinutes()===59&&n.getSeconds()>=48&&n.getSeconds()<51&&this.H?.ad!=="yilbasi"){ this.durum("bekliyor"); this.huy("yilbasi") } }   // yılbaşı gecesi kendiliğinden sayar
    if(this.sars>0){ this.sars*=Math.exp(-dt*11); this.kareNo=(this.kareNo||0)+1; const n=this.kareNo; this.sarsinti=[Math.sin(n*2.4)*this.sars,Math.cos(n*3.1)*this.sars*.8]; if(this.sars<.08){ this.sars=0; this.sarsinti=null } }
    if(this.donma>0){ this.donma-=dt; dt*=.06 }
    this.t+=dt; const t=this.t, s=t-this.basla, d=DURUMLAR[this.ad]; let h={...d.p};
    const KR=KARAKTERLER[this.karakter]||KARAKTERLER.dengeli, an=q=>(T,f)=>{ if(q-dt<T&&q>=T) f() }, S={}; this.okra=Math.max(0,this.okra-dt*1.2);
    if(this.sakin){ SAHNE[this.ad]?.(d.ornek,h,S,()=>{},this); if(this.ad==="ariyor") h={...d.p} }
    else {
      if(t>this.goz.sonra){ const g=Math.random()<.4?0:1; this.goz={x:(Math.random()-.5)*g,y:(Math.random()-.5)*.6*g,sonra:t+.9+Math.random()*2.4} }
      if(["bekliyor","dinliyor","konusuyor","saskin"].includes(this.ad)){ const q=this.ad==="bekliyor"?1.1:.4; h.gx+=this.goz.x*q; h.gy+=this.goz.y*q; h.bx+=this.goz.x*q*.35 }
      SAHNE[this.ad]?.(s,h,S,an(s),this);
      if(IZLER.includes(this.ad)) for(const k in KR.durus) h[k]+=KR.durus[k]*(this.ad==="bekliyor"?1:.55);
      if(this.ad==="bekliyor"){                                               // ruh hâli ve günün saati bekleyişe yansır
        h.bx+=Math.sin(t*.37)*.1+Math.sin(t*.23+2)*.09; h.egim+=Math.sin(t*.29+1)*.022; h.by+=Math.sin(t*.41)*.05;      // ağırlığını yavaşça değiştirir
        const k=this.hafiza.keyif, st=this.saat??new Date().getHours(); h.agizK+=k*2.6; if(k>.35){ h.yanak+=.35; h.parilti+=.15; h.by+=-.15*Math.abs(Math.sin(t*2.4)) }
        if(k<-.35){ h.aci=.1; h.kapak+=.1; h.kasY-=2; h.kasA=.12 } if(st<9) h.kapak+=.14; else if(st>=21) h.kapak+=.08;
        if(!this.insan && this.arandi && t-this.arandi<5 && !this.H){ h.gx=Math.sin((t-this.arandi)*2.6)*.95; h.bx=h.gx*.5; h.kasFark=5; h.agizEn=4; h.agizK=0 }
      }
      this.hafiza.keyif*=1-dt/600;
      if(this.kiyafet==="yilbasi" && this.ad!=="uyku" && t>(this.karT||0)){ this.karT=t+.28; this.at("kar",(Math.random()-.5)*this.yari*2,-54,{vx:(Math.random()-.5)*6,vy:11+Math.random()*9,g:0,o:7,r:1+Math.random()*1.5}) }
      // Beklerken kendi kendine oyalanır; uzun süre ilgi görmezse sıkılır, sonra uyur
      if(this.ad==="bekliyor" && !this.H && !this.hedef && this.sevgi<=0 && t>this.huySonra){
        if(this.sirada){ const a=this.sirada; this.sirada=null; this.huy(a); this.uyandir() }
        const bos=t-this.hareket; if(bos>(this.gunluk&&this.evre()==="uyku"?25:KR.uyku) && !this.insan){ this.durum("uyku"); this.degisti?.("uyku") }
        else if(!this.H) this.huy(this.oyalan(bos)) }
      if(this.insan && IZLER.includes(this.ad)){ { const kac=this.karakter==="utangac"&&Math.sin(t*1.1)+Math.sin(t*.47)>.35; h.gx=kac?-Math.sign(this.insan.x||1)*.7:this.insan.x; h.gy=kac?.45:this.insan.y; if(kac) h.yanak+=.5 } h.bx=this.insan.x*.5; h.egim+=this.insan.x*.04 }
    }
    if(this.karisim){ const o=DURUMLAR[this.karisim.ad].p; for(const k of ["en","boy","kapak","aci","kasY","kasA","kasFark","parilti","agizEn","agizK","agizA","yanak","mutlu","egim","buk","ter"]) h[k]=ara(h[k],o[k],this.karisim.q) }
    // Yer çekimi: yüz dik durmaya çalışır, aşağı tarafa kayar; eğim arttıkça önce eğlenir, sonra endişelenir, sonra tutunur
    { let f=((this.yanH-this.yan+540)%360)-180; this.yanV+=(f*70-this.yanV*9)*dt; this.yan+=this.yanV*dt; this.on+=(this.onH-this.on)*(1-Math.exp(-dt*7)); if(this.sakin){ this.yan=this.yanH; this.yanV=0 } }
    const Y=((this.yan+540)%360)-180, a=Math.abs(Y), yon=Math.sign(Y), y=kis(Y/40,-1.3,1.3), oyunda=["yaris","tkm","sayac","acilis","kapanis","yilbasi"].includes(this.H?.ad);
    if((a>5||Math.abs(this.on)>7)&&!oyunda){
      const serbest=(IZLER.includes(this.ad)||["tasiyor","yolda"].includes(this.ad))&&!this.H;
      h.egim-=kis(Y,-34,34)*Math.PI/180*.8*(a>120?0:1); h.bx+=y*(a>120?0:1); h.boyut*=(1-.1*Math.min(1,a/40))*(1-this.on*.0035); h.by+=-this.on*.012;
      if(S.esya&&this.ad==="tasiyor"){ S.esya.x+=kis(y*15,-14,14); S.esya.d=(S.esya.d||0)+y*.45 }
      if(serbest&&!this.hedef){
        if(a>120) Object.assign(h,{boy:1.12,yanak:1.9,agizEn:7,agizK:-3,buk:a>150?1:0,kasY:-2,parilti:.7,gy:-.5});                                   // baş aşağı: kan yüzüne toplanır
        else if(a>22){ Object.assign(h,{gx:y*.9,gy:.35,kasY:7,kasA:-.24,parilti:.75,agizEn:a>42?9:5,agizA:a>42?8:4,agizK:a>42?0:-1,dis:a>42?1:0,ter:1,boy:1.12,mutlu:0,kapak:0}); h.egim+=Math.sin(t*34)*.012; const q=yum(19,29,a); S.eller=[{x:-yon*(this.yari-16),y:ara(85,20,q),d:yon*.35,i:-yon}] }   // yukarıda kalan kenara tutunur
        else if(a>8){ h.gx=h.gx*.4+y*.8; h.agizK+=1.4; h.kasFark+=4; h.parilti+=.1 }
        if(Math.abs(this.on)>14&&a<22) h.gy=kis(-this.on/32,-1,1);
      }
    }
    if(!oyunda){ if(a>26&&this.H?.ad==="oh") this.H=null; if(a>22&&a<120){ if(!this.yatik){ this.yatik=1; if(!this.H) this.cal("tut"); this.uyandir(); if(this.ad==="uyku"){ this.durum("bekliyor"); this.degisti?.("bekliyor") } } this.enYatik=Math.max(this.enYatik||0,a) } else if(a<9&&this.yatik){ this.yatik=0; if(this.enYatik>30&&!this.H&&IZLER.includes(this.ad)) this.huy("oh"); this.enYatik=0 } }
    { const L=(this.yanH||this.onH)&&{x:kis(this.yan/32,-1,1),y:kis(-this.on/32,-1,1)}||this.isikH||(this.insan&&{x:this.insan.x*.6,y:this.insan.y*.6}); h.isikX=L?L.x:0; h.isikY=L?L.y:0 }
    if(this.D){ const D=this.D; if(D.tut>0) D.tut-=dt; else D.s*=Math.exp(-dt/D.sonum); if(D.s<.04) this.D=null;          // tutar, sonra söner
      else if(IZLER.includes(this.ad)||this.ad==="yolda"){ D.g=Math.min(1,(D.g||0)+dt*5); const gx=h.gx, gy=h.gy; duyguKat(h,D.ad,D.s*D.g); if(this.insan){ h.gx=ara(h.gx,gx,.6); h.gy=ara(h.gy,gy,.6) }
        if(!this.sakin&&D.s>.7){ if(D.ad==="sevinc"){ h.by-=Math.abs(Math.sin(t*7.5))*.5*(D.s-.4); h.egim+=Math.sin(t*7.5)*.05 } else if(D.ad==="korku") h.bx+=Math.sin(t*61)*.05; else if(D.ad==="kizgin") h.bx+=Math.sin(t*47)*.025 } } }
    if(this.H){ const q=t-this.H.t; if(q>=this.H.sure){ const b=this.H.H; const bit=this.H.ad; this.H=null; const iz=HUY_IZ[bit]; if(iz) this.duygu(iz[0],iz[1],{tut:.4,sonum:2.4,ses:false}); if(bit+"N" in this.hafiza){ this.hafiza[bit+"N"]++; this.olay?.("hafiza",this.hafiza) } b.son?.(this) } else if(this.sakin){ if(["sayac","yaris"].includes(this.H.ad)) this.H.H.f(q,h,S,an(q),this); else if(this.H.ad==="tkm") this.H.H.f(2.2,h,S,()=>{},this); else if(!this.H.ad.includes("Don")&&!["acilis","kapanis"].includes(this.H.ad)) this.H.H.f(Math.min(1.3,this.H.H.sure/2),h,S,()=>{},this) } else this.H.H.f(q,h,S,an(q),this) }
    if(this.sevgi>0){ this.sevgi-=dt; Object.assign(h,{mutlu:1,kapak:0,kapakR:0,aci:0,yanak:1,agizEn:9,agizK:5,agizA:0,kasA:0,kasY:2,ter:0}); if(!this.sakin) h.egim+=Math.sin(t*7)*.06 }
    if(this.ad==="konusuyor" && !this.cumle && s>.2) this.soyle("Hemen getiriyorum.  ");
    if(this.cumle){ const i=Math.floor((t-this.cumle.t)*13), m=this.cumle.m; if(i>=m.length) this.cumle=null; else { const [a,e]=AGIZ[m[i]]||[1.8,8]; h.agizA=a; h.agizEn=e; h.agizK=2; h.by-=a*.025 } }
    if(this.yon){ h.gx=this.yon*.95; if(t-this.yonT>.25){ h.bx=this.yon; h.egim+=this.yon*.08 } }
    if(this.hedef && (IZLER.includes(this.ad)||this.ad==="ariyor")){ h.gx=this.hedef.x; h.gy=this.hedef.y; h.bx=this.hedef.x*.35; h.sasi=0 }
    this.geceli=this.gunluk&&this.evre()==="uyku"&&(this.ad==="uyku"||this.ad==="bekliyor");
    const sap=["yilbasi","parti","baslik"].includes(this.geceli?"baslik":this.kiyafet), kapali=h.kase>0||S.esya||h.unlem&&!this.H||this.ad==="buldu"||S.tkm;
    h.sapka=sap&&(h.kase>0||this.ad==="teslim"&&(s<1.6||this.hafiza.basari>=3))||S.kulaklik||S.yuva?0:1; h.gozluk=kapali||this.ad==="ariyor"||this.H&&!["islik","sagaDon","solaDon"].includes(this.H.ad)?0:1;
    if(sap&&h.sapka||S.tac){ h.boyut*=.83; h.by+=.85+kis(h.kasY+h.kasFark*.4-2,0,6)*.07 } else if(S.kulaklik||this.kiyafet==="kulaklik"){ h.boyut*=.92; h.by+=.3 }   // şapkaya yer aç
    if(S.gozTur) this.gozTur=S.gozTur;
    h.gece=this.karanlik; if(this.ad==="uyku") h.gece=Math.max(h.gece,this.gunluk&&this.evre()==="uyku"?.5:.25);
    if(!this.sakin && s<.1 && this.ad!=="bekliyor"){ const g=h.gece; h={...this.h0,esne:.86,gece:g} } else this.h0={...h};   // hazırlık: yeni ifadeden önce kısa bir çömelme
    for(const k in h){
      if(this.sakin){ this.p[k]=h[k]; continue }
      const [K0,C0]=YAY[k]||[190,19], n=3, cv=k==="gx"||k==="gy"||k==="agizA"?1:KR.yay, K=K0*cv, C=C0*Math.sqrt(cv);
      for(let i=0;i<n;i++){ this.v[k]+=((h[k]-this.p[k])*K-this.v[k]*C)*dt/n; this.p[k]+=this.v[k]*dt/n }
    }
    if(!this.sakin) this.duzle(S,dt); if(this.ilerleme===null) this.iler=null; else this.iler=this.iler==null?this.ilerleme:this.iler+(this.ilerleme-this.iler)*(this.sakin?1:1-Math.exp(-dt*1.5)); if(!this.sakin){ const X=this.p.bx*14+this.p.egim*-40, Y=this.p.by*8-this.p.esne*30, vx=(X-(this.X0??X))/Math.max(dt,.004), vy=(Y-(this.Y0??Y))/Math.max(dt,.004); this.X0=X; this.Y0=Y;      // gevşek parçalar başın ivmesinin tersine savrulur
      this.salV+=(-(vx-(this.vx0||0))*.028)-(this.sal*95+this.salV*4.6)*dt+Math.sin(this.yan*Math.PI/180)*30*dt; this.zipV+=(-(vy-(this.vy0||0))*.02)-(this.zip*150+this.zipV*7)*dt; this.vx0=vx; this.vy0=vy; this.sal=kis(this.sal+this.salV*dt,-1.3,1.3); this.zip=kis(this.zip+this.zipV*dt,-1.4,1.4) }
    this.S=S; this.ox=this.p.bx*14; this.oy=this.p.by*8;
    const zh=rgb(S.isik!==undefined?["#ffd9a0","#79c5ea","#f3a2cf","#7ed6c9","#cdc3f2","#ffd033"][S.isik]:S.zemin||this.zem(this.ad)), mh=this.ad==="uyku"?ACIK:KOYU, f=this.sakin?1:1-Math.exp(-dt*9);
    for(let i=0;i<3;i++){ this.zemin[i]+=(zh[i]-this.zemin[i])*f; this.murekkep[i]+=(mh[i]-this.murekkep[i])*f }
    if(!this.sakin && t>this.sonraki){ this.kirpT=[t,t]; this.sonraki=t+(Math.random()<.18?.32:2+Math.random()*3.4)*(KIRP[this.ad]?.[0]||1)*KR.kirp[0] }
    const acik=1-Math.max(this.p.mutlu,this.p.uyku);
    for(const i of [0,1]){ const agir=this.H?.ad==="sikil"?2.4:this.H?.ad==="irkil"?.8:(KIRP[this.ad]?.[1]||1)*KR.kirp[1], q=(t-this.kirpT[i])/agir, uz=this.uzun===i?.5:0;    // kapanma 70 ms, açılma 130 ms
      const b=q<0?0:q<.07?q/.07:q<.09+uz?1:kis(1-(q-.09-uz)/.13,0,1); if(q>1&&uz) this.uzun=null;
      this.kirp[i]=b*.94*kis(acik,0,1) }
    for(const q of this.parca){ q.x+=q.vx*dt; q.y+=q.vy*dt; { const e=this.yan*Math.PI/180; q.vy+=(q.tur==="z"?0:q.g)*Math.cos(e)*dt; q.vx+=q.g*Math.sin(e)*dt; if(q.tur==="kar") q.x+=Math.sin(e)*22*dt } q.vx*=q.tur==="konfeti"?1-dt*1.2:1; q.d+=dt*2; q.o-=dt }
    this.parca=this.parca.filter(q=>q.o>0);
  }
  // Sahneler parçaların nerede olması gerektiğini söyler; burası aradaki sıçramaları eritir.
  // Bir parça birden yer değiştirirse aradaki fark kısa sürede sıfıra iner, yeni gelen ekrana girer, işi biten ekrandan çıkar.
  elleriAc(S){                                                                // el gözün üstüne gelecekse dışarı kaydır
    if(!S.eller) return; const p=this.p, ol=p.boyut, by=p.by*8, bx=p.bx*14;
    S.eller=S.eller.map(e=>{ if(e.ustte||e.poz==="kalp") return e; const b=e.b??1, yon=e.i, ex=bx+yon*(33+Math.max(0,yon*p.gx)*11)*ol, ust=e.y-26*b, alt=40+(15-40)*ol+by+p.gy*8, dik=kis((alt-ust-3)/12,0,1), sinir=ex*yon+(16.5*p.en+3)*ol+(19*b+Math.abs(Math.sin(e.d||0))*9);
      const x=e.x*yon; if(dik<=0||x>=sinir) return e; if(x<20*ol) return {...e,y:e.y+Math.max(0,(alt-ust-3)*.6)}; return {...e,x:yon*ara(x,Math.min(sinir,this.yari-9),dik)} });
  }
  duzle(S,dt){
    this.elleriAc(S);
    const K=this.katman??={}, gelen={}; for(const k of ["esya","sahneEsya","pence","toz","bez","sinek","kedi","kelebek","kelebek2"]) if(S[k]) gelen[k]=S[k]; for(const e of S.eller||[]) gelen["el"+e.i]=e;
    for(const ad in gelen){ const tur=ad.startsWith("el")?"el":ad, e=gelen[ad], h={x:e.x,y:e.y??0,d:e.d||0,o:e.o??1}; let L=K[ad];
      if(!L||L.cik!==undefined){ const yeni=!L; L=K[ad]={f:{x:0,y:0,d:0,o:0},w:{x:0,y:0,d:0,o:0},h,g:L?.g}; if(yeni){ if(EKRANDA(tur,e)&&tur!=="kedi"){ const [x,y,o]=GIRCIK[tur][0]; L.f.x=x; L.f.y=y; L.f.o=o*h.o } } else { L.f.x=L.g.x-h.x; L.f.y=L.g.y-h.y; L.f.o=L.g.o-h.o } }
      else { const p=L.h; if(Math.hypot(p.x-h.x,p.y-h.y)>8){ L.f.x+=p.x-h.x; L.f.y+=p.y-h.y } let dd=p.d-h.d; if(Math.abs(dd)>.35){ dd=((dd+Math.PI*3)%TAU+TAU)%TAU-Math.PI; L.f.d+=dd } if(Math.abs(p.o-h.o)>.2) L.f.o+=p.o-h.o }
      if(tur==="el"){ const P=e.poz||"acik"; if(P!==L.poz){ L.pozE=L.poz; L.poz=P; L.pq=L.pozE?0:1 } L.pq=Math.min(1,(L.pq??1)+dt/.17) }
      L.h=h; for(const k in L.f){ if(!L.f[k]&&!L.w[k]) continue; for(let i=0;i<2;i++){ L.w[k]+=(-196*L.f[k]-28*L.w[k])*dt/2; L.f[k]+=L.w[k]*dt/2 } if(Math.abs(L.f[k])<.003&&Math.abs(L.w[k])<.02) L.f[k]=L.w[k]=0 }   // yavaş kalkıp yavaş duran yay
      L.veri={...e,...(tur==="el"?{pozE:L.pozE,pq:L.pq}:null),x:h.x+L.f.x,d:h.d+L.f.d}; if(e.y!==undefined) L.veri.y=h.y+L.f.y; if(e.o!==undefined) L.veri.o=Math.max(0,h.o+L.f.o); L.g={x:h.x+L.f.x,y:h.y+L.f.y,o:h.o+L.f.o};
      if(tur!=="el") S[ad]=L.veri }
    const el=[]; for(const ad in K){ const L=K[ad], tur=ad.startsWith("el")?"el":ad;
      if(!gelen[ad]){ L.cik=(L.cik??0)+dt; const [x,y,o]=GIRCIK[tur][1], q=(L.cik/.32)**2; const v={...L.veri,x:L.veri.x+x*q*(L.veri.x<0?-1:1)}; if(v.y!==undefined) v.y+=y*q; if(o) v.o=(v.o??1)*Math.max(0,1-L.cik/.22);
        if(q>=1.2||!EKRANDA(tur,L.veri)||(o&&v.o<=0)){ delete K[ad]; continue } L.g={x:v.x,y:v.y??0,o:v.o??1}; if(tur!=="el") S[ad]=v; else { el.push(v); continue } }
      if(tur==="el") el.push(L.veri) }
    if(el.length) S.eller=el;
    if(S.tutQ) this.tutCift=S.tutCift; const Q=this.solan??={}; for(const k of SOLAN){ const h=typeof S[k]==="number"?S[k]:0, ol=k==="balonB"?7:k==="sakiz"?50:1, v=Q[k]||0, n=v+kis(h-v,-dt*6*ol,dt*6*ol); Q[k]=n; if(n>.004) S[k]=n; else delete S[k] }
    if(S.tutQ) S.tutCift=this.tutCift;
    if(S.iki) this.sonIki=S.iki; else if(S.ikiQ) S.iki=this.sonIki;
    if(S.jong&&S.jongT===undefined) S.jongT=this.jongT; this.jongT=S.jongT; if(S.damla&&S.damlaT===undefined) S.damlaT=(this.damlaT+=dt); else this.damlaT=S.damlaT??0;
    if(S.acikKitap) this.sonKitap=S.acikKitap; else if(this.sonKitap){ const q=this.sonKitap.q-dt*5; if(q>0) S.acikKitap=this.sonKitap={q,cevir:0}; else this.sonKitap=null }
    if(S.kalpX!==undefined) this.kalpYer=[S.kalpX,S.kalpY]; else if(S.kalpQ&&this.kalpYer) [S.kalpX,S.kalpY]=this.kalpYer;
    if(S.harita) this.sonHarita=S.harita; else if(this.sonHarita){ const q=this.sonHarita.q-dt*5; if(q>0) S.harita=this.sonHarita={...this.sonHarita,q}; else this.sonHarita=null }
    if(S.tkm) this.sonTkm={...S.tkm,q:Math.min(1,(this.sonTkm?.q||0)+dt*6)}; else if(this.sonTkm){ this.sonTkm.q-=dt*6; if(this.sonTkm.q<=0) this.sonTkm=null } if(this.sonTkm) S.tkm=this.sonTkm;
  }
  ciz(){ const {c,tuval:{width:w,height:h},gecis:G}=this; c.setTransform(1,0,0,1,0,0); c.save(); let W=w,H=h;
    if(this.dik){ c.translate(w,0); c.rotate(Math.PI/2); W=h; H=w }
    const q=G?(this.t-G.t)/.5:1;
    if(q<1){ ciz(c,W,H,{...this,...G.eski}); c.beginPath(); c.arc(W/2+G.x*H/100,H/2+G.y*H/100,H*2.9*q*q*(3-2*q)+1,0,TAU); c.clip() }   // yeni renk, olayın olduğu yerden yayılır
    ciz(c,W,H,this); c.restore() }
  static esyaCiz(tuval,ad){ const c=tuval.getContext("2d"), k=tuval.height/27; c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,tuval.width,tuval.height); nesneCiz(c,ad,tuval.width/2,tuval.height/2,k) }
  static onizle(tuval,ad,esya="kutu"){ const d=DURUMLAR[ad], p={...d.p}, S={}; if(ad!=="dur") SAHNE[ad]?.(d.ornek,p,S,()=>{},{yari:111,v:{},zSonra:9,esya:ad==="oynuyor"?"ayicik":esya,hafiza:{basari:0,kacirma:0},sarjYuzde:.7});
    ciz(tuval.getContext("2d"),tuval.width,tuval.height,{p,zemin:rgb(d.zemin),murekkep:ad==="uyku"?ACIK:KOYU,t:.35,ad,S,esya:ad==="oynuyor"?"ayicik":esya,gozTur:S.gozTur}) }
  static esyaTepkisi(a){ return TEPKI_YAZI[a]||TEPKI_YAZI.paket }
}
Object.assign(RobotYuzu,{DURUMLAR,NESNELER,HUYLAR,KIYAFETLER,GOZLER,SEKIL,SESLER,DUYGULAR,KARAKTERLER,kasSiniri}); window.RobotYuzu=RobotYuzu;
}
