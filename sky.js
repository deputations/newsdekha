/* News Dekha • the Delhi sky. All measurements in the printed panorama's
   coordinate space. The skyline and street share the daylight and playback clock. */
(() => {
 const find=s=>document.querySelector(s);
 const picture=find('.scene img'), sky=find('#sky'), stars=find('#stars'), birds=find('#flight');
 const paint=sky.getContext('2d'), above=stars.getContext('2d'), air=birds.getContext('2d');
 if(!paint||!above||!air)return;
 const W=2172,H=724,pi=Math.PI, tau=2*pi;
 const media=matchMedia('(prefers-reduced-motion: reduce)');
 const motion=find('#motion');
 const street=window.createStreet?.(find('#street'));
 let streetTime=0;
 const clamp=x=>Math.max(0,Math.min(1,x)), ease=x=>x*x*(3-2*x);
 // Seconds within a single continuous orbit. Dawn and dusk use distinct
 // colour paths. The last few seconds lead into the next moonset.
 const period=30, ramp=(a,b,s)=>ease(clamp((s-a)/(b-a)));
 const stops=[
  // second, upper sky, horizon, amount of night ink
  [0,  [ 11, 26, 56], [ 39, 62,101], .97],
  [2,  [ 49, 57,100], [199,111,105], .78],
  [3.8,[237,170,136], [255,191,105], .38],
  [5.6,[255,227,185], [255,220,156], .09],
  [8,  [252,245,235], [252,245,235], 0],
  [14, [252,245,235], [252,245,235], 0],
  [16.5,[255,221,186],[255,183,109], .14],
  [18.3,[245,161,152],[248,124, 79], .4],
  [20.3,[ 75, 52,104],[194, 85,117], .78],
  [22.5,[ 24, 30, 72],[ 76, 65,123], .94],
  [24.5,[  8, 24, 51],[  8, 24, 51], 1],
  [28, [  8, 24, 51], [  8, 24, 51], 1],
  [period,[11,26,56],[39,62,101], .97]
 ];
 const mix=(a,b,k)=>a+(b-a)*k;
 const rgb=(a,b,k)=>'rgb('+a.map((v,i)=>Math.round(mix(v,b[i],k))).join(',')+')';
 let stopped=media.matches,phase=0;
 let t=stopped?10:2.1,last=0,frame=0,ready=false,painted=-1;
 let seed=4629;
 function rand(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
 const starfield=Array.from({length:185},()=>[rand(),rand(),.4+rand()*1.15,rand()*tau]);
 const flock=Array.from({length:9},(_,i)=>[i*.025+rand()*.012,(i%2?1:-1)*(13+rand()*32+i*7),6+rand()*8,rand()*tau]);
 const lamps=[[693,476,17],[1540,477,16],[838,543,8],[1311,559,7],[901,566,5],[1252,575,5],[927,579,4],[1229,581,4],[947,585,3],[1216,590,3]];
 function dot(ctx,x,y,r,color){
  ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill();
 }
 function glow(ctx,x,y,r,color){
  const g=ctx.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
 }
 function layer(w=W,h=H){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d');
 }
 const disk=layer(430,430),city=layer(),evening=layer(),lit=layer();
 function prepare(){
  // Separate the two inks and the paper once, so the light source can
  // travel behind the masonry, including through the arch and treetops.
  city.drawImage(picture,0,0,W,H);
  const data=city.getImageData(0,0,W,H),p=data.data;
  const dark=evening.createImageData(W,H),q=dark.data;
  for(let y=0;y<H;y++)for(let x=0;x<W;x++){
   const i=4*(y*W+x),r=p[i],g=p[i+1],b=p[i+2];
   const opening=x>1050&&x<1118&&y>473&&y<610;
   const gate= (x>=978&&x<=1190&&y>=443)||
    (x>=966&&x<=1201&&y>=424&&y<444)||
    (x>=979&&x<=1189&&y>=408&&y<424)||
    (x>=983&&x<=1185&&y>=395&&y<408)||
    (x>=1003&&x<=1165&&y>=365&&y<395)||
    (x>=1040&&x<=1127&&y>=358&&y<365)||
    (y>=347&&y<358&&((x-1084)**2/920+(y-359)**2/145)<1);
   const orange=clamp((r-b-28)/80)*clamp((r-130)/72);
   const ground=y>515&&!(opening&&y<602);
   if(x>853&&x<1309&&y>230&&y<610&&(!gate||opening)){
    // Preserve fine ink contours, with a softer threshold at the horizon.
    const paper=clamp((r-120)/96);
    const cut=ground?orange:paper;
    p[i+3]=Math.round(255*(1-cut));
   }
   // Indigo evening ink, with warm stone and reflected lamplight.
   const stone=gate&&!opening&&y>348&&y<615;
   const light=clamp((r+g-76)/410);
   const warm=stone?clamp((y-330)/290):0;
   const litRoad=y>618?clamp(1-Math.abs(x-1086)/(70+2.1*(y-618))):0;
   const area=clamp((y-165)/415);
   q[i]=6+light*(3+area*38+warm*177+litRoad*98)+orange*103;
   q[i+1]=17+light*(9+area*56+warm*100+litRoad*45)+orange*41;
   q[i+2]=37+light*(17+area*77-warm*10+litRoad*7);
   q[i+3]=p[i+3];
  }
  city.putImageData(data,0,0);evening.putImageData(dark,0,0);
  // Stippled ink and shallow craters, fixed to the face of the moon.
  for(let n=0;n<18000;n++)dot(disk,rand()*430,rand()*430,.3+rand()*.95,rand()>.48?'#fff7cc58':'#94350235');
  for(const [x,y,r] of lamps){
   glow(lit,x,y,6*r,'#ff9721cc');glow(lit,x,y,2*r,'#ffe88a');
   dot(lit,x,y,.5*r,'#fff5b0');
  }
  for(let n=0;n<57;n++){
   let x=1624+rand()*402,y=485+32*rand();
   if(x>1735&&x<1870)continue;
   dot(lit,x,y,1+rand()*1.6,'#ffc26c');
  }
 }
 function sun(ctx,x,y,r,isMoon){
  if(r<1)return;
  ctx.save();

  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.clip();
  const g=ctx.createLinearGradient(x,y-r,x,y+r);
  g.addColorStop(0,isMoon?'#ffffe9':'#ff5910');g.addColorStop(.6,isMoon?'#ffeec6':'#ff4902');g.addColorStop(1,isMoon?'#ffce85':'#ffdc84');
  ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
  if(isMoon)for(const [u,v,s] of [[-.48,-.38,.16],[.34,.12,.31],[.26,-.38,.12],[-.2,.45,.16],[-.6,.07,.26],[.53,-.04,.13]])dot(ctx,x+r*u,y+r*v,r*s,'#b288491c');
  ctx.globalAlpha=isMoon?.4:1;ctx.drawImage(disk.canvas,x-r,y-r,2*r,2*r);
  ctx.restore();
 }
 let show=null,showMix=0,previousMix=0;
 function light(){
  // The city is static at midday and midnight. Leave the large canvas
  // untouched then, while the smaller moving elements continue to play.
  const key=t>=8&&t<=14?8:t>=24.5&&t<=28?24.5:t;
  if(key===painted&&showMix===previousMix)return;
  previousMix=showMix;
  painted=key;
  const ix=stops.findIndex(row=>row[0]>t);
  const a=stops[ix-1],b=stops[ix],k=ramp(a[0],b[0],t);
  const tint=i=>rgb(a[i].map((n,j)=>mix(n,b[i][j],k)),[5,15,39],showMix);
  const top=tint(1),horizon=tint(2);
  phase=mix(mix(a[3],b[3],k),1,showMix);
  const d=phase;
  const dawn=(1-showMix)*ramp(0,3.6,t)*(1-ramp(3.6,8,t));
  const dusk=(1-showMix)*ramp(14,18.7,t)*(1-ramp(18.7,24.5,t));
  const style=document.body.style;
  style.setProperty('--sky-top',top);
  style.setProperty('--rim',(ramp(.35,.95,d)*.9).toFixed(3));
  style.setProperty('--horizon',horizon);
  style.setProperty('--contrast',d>.59?'100%':'0%');
  // Near twilight use higher-contrast ink until the sky has settled.
  const twilight=ramp(.05,.48,d)*(1-ramp(.68,.96,d));
  style.setProperty('--twilight',(100*twilight).toFixed(1)+'%');
  const c=paint;
  c.fillStyle='#fff4e4';c.fillRect(0,0,W,H);
  if(d>0){
   const bg=c.createLinearGradient(0,0,0,H);
   bg.addColorStop(165/H,'#091a36');bg.addColorStop(580/H,'#2f5283');
   c.globalAlpha=d;c.fillStyle=bg;c.fillRect(0,0,W,H);c.globalAlpha=1;
  }
  // Both disks pass completely behind the horizon before disappearing.
  const solar=(1-showMix)*ramp(1.2,8,t)*(1-ramp(14,20.5,t));
  const lunar=mix(t<8?1-ramp(-2,2.75,t):ramp(19.75,24.5,t)*(1-ramp(28,32.75,t)),1,showMix);
  if(solar>0)sun(c,1081,845-390*solar,211,false);
  if(lunar>0)sun(c,1081,776-435*lunar,103,true);
  if(d<1)c.drawImage(city.canvas,0,0);
  if(d>0){c.globalAlpha=d;c.drawImage(evening.canvas,0,0);c.globalAlpha=1}
  if(dawn||dusk){
   c.save();
   // A band of warm light sweeps through the engraved skyline.
   const band=c.createLinearGradient(0,0,0,H);
   band.addColorStop(0,top);
   band.addColorStop(.55,horizon);
   band.addColorStop(.86,dawn?'#ffae3b':'#f46138');
   band.addColorStop(1,'#712048');
   c.globalCompositeOperation='soft-light';
   c.globalAlpha=.88*(dawn+dusk);
   c.fillStyle=band;c.fillRect(0,0,W,H);
   c.globalCompositeOperation='screen';
   c.globalAlpha=.44*dawn+.49*dusk;
   glow(c,1081,520,900,dawn?'#ffb144':'#ff6838');
   if(dusk){
    c.globalAlpha=.4*dusk;
    glow(c,1550,220,730,'#e854a2');
   }
   c.restore();
   // Blend the page sky into the upper edge of the printed panorama.
   const haze=c.createLinearGradient(0,0,0,360);
   haze.addColorStop(0,horizon);
   haze.addColorStop(.28,horizon);
   haze.addColorStop(1,horizon.replace('rgb(','rgba(').replace(')',',0)'));
   c.globalAlpha=Math.min(1,1.65*(dawn+dusk));
   c.fillStyle=haze;c.fillRect(0,0,W,360);c.globalAlpha=1;
  }
  if(d>0){c.globalAlpha=ramp(.46,.97,d);c.drawImage(lit.canvas,0,0);c.globalAlpha=1}
 }
 function nightSky(){
  let c=above,w=c.canvas.width,h=c.canvas.height;
  c.clearRect(0,0,w,h);
  if(phase<.38)return;
  const sparkle=ramp(.38,.96,phase);
  c.globalAlpha=sparkle;
  const glowY=h*.76;
  glow(c,w*.5,glowY,Math.min(w*.8,h*.75),'#30527d88');
  for(const [x,y,r,a] of starfield){
   if(w<800&&a>3.7)continue;
   const flicker=.5+.32*Math.sin(t*tau*8/period+a);
   c.globalAlpha=sparkle*flicker;
   dot(c,w*x,h*y,r,'#ffebc1');
   if(r>1.47){c.fillStyle='#fff5d9';c.fillRect(w*x-.45,h*y-3.6,.9,7.2);c.fillRect(w*x-3.6,h*y-.45,7.2,.9)}
  }
  const f=(t+5.7)%6;
  if(f<1.3){
   const s=f/1.3, x=w*(.92-.34*s),y=h*(.08+.21*s),u=w*.13,v=h*.08;
   c.globalAlpha=Math.sin(s*pi)*sparkle;
   const g=c.createLinearGradient(x,y,x+u,y-v);g.addColorStop(0,'#fff1c5');g.addColorStop(1,'#fff1c500');
   c.strokeStyle=g;c.lineWidth=1.7;c.beginPath();c.moveTo(x,y);c.lineTo(x+u,y-v);c.stroke();dot(c,x,y,2,'#fff6dc');
  }
  c.globalAlpha=1;
 }
 let hadBirds=false,lastStars=false;
 function flight(){
  const c=air;
  if(hadBirds)c.clearRect(0,0,W,H);
  hadBirds=phase<=.93&&!(media.matches&&stopped);
  if(!hadBirds)return;
  // The flock banks, flaps and glides in staggered formation.
  const transit=(t-2)/13;
  for(const [delay,yOff,size,a] of flock){
   const k=transit-delay;if(k<0||k>1)continue;
   const x=315+k*1550, y=335-103*Math.sin(pi*k)+yOff+8*Math.sin(a+3*t);
   const spread=size*(.72+.45*Math.sin(pi*k));
   const lift=Math.sin(5*t+a)>-.45?Math.sin(14*t+a)*.73-.13:-.25;
   c.save();c.translate(x,y);c.rotate(-.26*Math.cos(k*pi)+.06*Math.sin(t+a));
   c.scale(spread,spread);
   c.globalAlpha=clamp(Math.min(k,1-k)*7)*(1-phase)*.93;c.fillStyle='#0c2947';
   c.beginPath();c.moveTo(-1.1,lift*.8-.16);
   c.quadraticCurveTo(-.48,lift*.15-.26,0,-.08);
   c.quadraticCurveTo(.45,lift*.28-.35,1.1,lift-.18);
   c.quadraticCurveTo(.4,lift*.42-.1,.18,.05);c.lineTo(.34,.17);
   c.lineTo(-.04,.15);c.lineTo(-.39,.32);c.lineTo(-.22,.08);
   c.quadraticCurveTo(-.48,lift*.3-.07,-1.1,lift*.8-.16);c.fill();c.restore();
  }
 }
 function tick(now){
  frame=0;
  if(!ready||document.hidden)return;
  if(last&&now-last<32){frame=requestAnimationFrame(tick);return}
  const dt=last?Math.round(now)-Math.round(last):0;last=now;
  if(!stopped){
   t=(Math.round(t*1000)+dt)%(period*1000)/1000;
   // Do not wrap ongoing trips when the sky reaches the next dawn.
   streetTime+=dt/1000;
  }
  showMix=show?.update(t,stopped?0:dt/1000,media.matches,stopped) || 0;
  light();
  if(phase>.38||lastStars){nightSky();lastStars=phase>.38}
  street?.(streetTime,ramp(.38,.97,phase));
  flight();
  if(!stopped)frame=requestAnimationFrame(tick);
 }
 function wake(){if(!frame&&ready&&!document.hidden){last=0;frame=requestAnimationFrame(tick)}}
 function labels(){
  const hi=document.documentElement.lang==='hi';
  motion.classList.toggle('stopped',stopped);
  const label=stopped?(hi?'एनीमेशन चलाएँ':'Play animation'):(hi?'एनीमेशन रोकें':'Pause animation');
  motion.setAttribute('aria-label',label);motion.title=label;
  document.body.classList.toggle('paused',stopped);
 }
 motion.onclick=()=>{
  stopped=!stopped;
  last=0;labels();wake();
 };
 media.addEventListener('change',e=>{
  stopped=e.matches;
  if(stopped){t=10;show?.cancel()}
  last=0;labels();wake();
 });
 document.addEventListener('languagechange',labels);
 document.addEventListener('visibilitychange',()=>{cancelAnimationFrame(frame);frame=0;wake()});
 function resize(){
  const ratio=Math.min(1.5,window.devicePixelRatio||1);
  stars.width=Math.round(stars.clientWidth*ratio);stars.height=Math.round(stars.clientHeight*ratio);
  wake();
 }
 function init(){
  if(ready||!picture.naturalWidth)return;
  prepare();ready=true;labels();
  if(window.createSkyShow){
   show=window.createSkyShow(find('#lights'),play=>{
    if(play)stopped=false;
    last=0;painted=-1;labels();wake();
   },period);
   find('#show').hidden=false;
  }
  birds.width=W;birds.height=H;
  find('#controls').hidden=false;
  new ResizeObserver(resize).observe(document.body);resize();
 }
 if(picture.complete)init();else picture.addEventListener('load',init,{once:true});
})();
