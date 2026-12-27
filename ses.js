/* Ses efektleri: dosya yok, hepsi tarayıcıda üretilir. Kapalı başlar, düğmeyle açılır. */
self.SES=(()=>{let ac=null,out=null,nz=null,mot=null,on=false;
const kur=()=>{const A=self.AudioContext||self.webkitAudioContext;if(ac||!A)return;ac=new A();out=ac.createGain();out.gain.value=.55;out.connect(ac.destination);const b=ac.createBuffer(1,ac.sampleRate,ac.sampleRate),d=b.getChannelData(0);let s=7;for(let i=0;i<d.length;i++){s=s*16807%2147483647;d[i]=s/1073741823.5-1}nz=b};
const zarf=(g,t,v,sus)=>{g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(v,t+.004);g.gain.exponentialRampToValueAtTime(.0001,t+sus)};
/* gürültü: tıkırtı ve sürtünme; ton: gövdenin tok sesi */
const gur=(t,f,q,v,sus,tip='bandpass')=>{const n=ac.createBufferSource(),b=ac.createBiquadFilter(),g=ac.createGain();n.buffer=nz;b.type=tip;b.frequency.value=f;b.Q.value=q;zarf(g,t,v,sus);n.connect(b);b.connect(g);g.connect(out);n.start(t,Math.random()*.5);n.stop(t+sus+.05)};
const ton=(t,f,f2,v,sus,tip='sine')=>{const o=ac.createOscillator(),g=ac.createGain();o.type=tip;o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(f2,t+sus);zarf(g,t,v,sus);o.connect(g);g.connect(out);o.start(t);o.stop(t+sus+.05)};
const S={
 tik:t=>{gur(t,3200,2,.35,.03);ton(t,420,260,.12,.03)},
 tak:t=>{gur(t,1700,1.4,.6,.05);ton(t,190,90,.4,.09);gur(t+.045,3600,3,.3,.03)},
 cek:t=>{gur(t,2600,1,.3,.12);gur(t+.07,1300,1.5,.4,.05)},
 kapak:t=>{ton(t,120,58,.6,.16);gur(t,700,.8,.4,.09)},
 ac:t=>{gur(t,900,.8,.12,.3,'lowpass');gur(t+.02,2400,3,.2,.03)},
 kilit:t=>{gur(t,2100,2,.5,.04);ton(t,240,110,.4,.06);gur(t+.11,1500,2,.5,.05);ton(t+.11,170,80,.4,.09)},
 bip:t=>{ton(t,880,880,.14,.09,'triangle');ton(t+.14,1320,1320,.14,.12,'triangle')},
 kon:t=>{ton(t,210,95,.5,.12);gur(t,1000,1,.3,.07)},
 lamba:t=>{gur(t,2800,2,.45,.03);gur(t+.05,1900,2,.3,.03)}};
return{get on(){return on},
 set(v){on=v;if(v){kur();if(ac)ac.resume()}else if(mot)mot.g.gain.setTargetAtTime(0,ac.currentTime,.05)},
 uyan(){if(on){kur();if(ac&&ac.state!=='running')ac.resume()}},
 cal(k){if(!on||!ac||ac.state!=='running'||document.hidden)return;try{S[k](ac.currentTime+.005)}catch(e){}},
 motor(v){if(!on||!ac||ac.state!=='running'){return}v=document.hidden?0:Math.min(1,v);if(!mot){if(v<.02)return;const a=ac.createOscillator(),b=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();a.type='sawtooth';b.type='triangle';f.type='lowpass';f.frequency.value=520;g.gain.value=0;a.connect(f);b.connect(f);f.connect(g);g.connect(out);a.start();b.start();mot={a,b,g,v:0}}
  if(Math.abs(v-mot.v)<.01)return;mot.v=v;const t=ac.currentTime;mot.g.gain.setTargetAtTime(v<.02?0:.05+.07*v,t,.07);mot.a.frequency.setTargetAtTime(62+70*v,t,.09);mot.b.frequency.setTargetAtTime(125+142*v,t,.09)}}})();
