/* News Dekha | A small perspective street renderer.
   Road coordinates and walking distances are in metres. The ground plane
   vanishes at the middle of the arch in the 2172 x 724 illustration. */
window.createStreet = function(canvas){
 'use strict';
 const c=canvas.getContext('2d');
 if(!c)return;
 const F=1060,H=2.4,CX=1086,CY=619,base=555,pi=Math.PI;
 const min=Math.min,max=Math.max,abs=Math.abs;
 const bound=x=>min(1,max(0,x)), mod=(n,p)=>((n%p)+p)%p;
 const ink='#102644',black='#08172b',cream='#ffedcf',orange='#ee650c';
 const pen=(stroke,w)=>{c.strokeStyle=stroke;c.lineWidth=w;c.stroke()};
 function area(color,points,stroke,width=.025){
  c.beginPath();c.moveTo(...points[0]);for(let i=1;i<points.length;i++)c.lineTo(...points[i]);
  c.closePath();c.fillStyle=color;c.fill();if(stroke)pen(stroke,width);
 }
 function line(color,w,...p){
  c.beginPath();c.moveTo(...p[0]);for(let i=1;i<p.length;i++)c.lineTo(...p[i]);pen(color,w);
 }
 function oval(x,y,w,h,color,stroke,lw=.025,rot=0){
  c.beginPath();c.ellipse(x,y,w,h,rot,0,2*pi);c.fillStyle=color;c.fill();if(stroke)pen(stroke,lw);
 }
 function box(x,y,w,h,r,color,stroke,lw=.025){
  c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h);
  c.fillStyle=color;c.fill();if(stroke)pen(stroke,lw);
 }
 function glow(x,y,r,col){
  const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col.slice(0,7)+'00');
  c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);
 }
 // Ground contact and wheel hubs follow the same perspective as the body.
 function wheel(x,y,r,w,spin){
  oval(x,y,w,r,black,ink,.018);
  oval(x+w*.12,y,w*.7,r*.69,'#927e69',black,.016);
  oval(x+w*.15,y,w*.45,r*.46,ink);
  for(let i=0;i<3;i++){
   const a=spin+i*pi/3,dx=w*.45*Math.cos(a),dy=r*.48*Math.sin(a);
   line('#e6cfaa',.013,[x-dx,y-dy],[x+dx,y+dy]);
  }
  oval(x,y,w*.24,r*.2,cream);
 }
 function lightPair(front,spacing,y,level,dark){
  const lens=front?'#fff2bd':'#fb501e';
  for(const sign of [-1,1]){
   const x=sign*spacing;
   if(front)oval(x,y,.101,.102,lens,ink,.029);
   else box(x-.105,y-.062,.21,.12,.035,'#e64011',black,.023);
   if(dark>.01){
    c.save();c.globalAlpha*=dark;
    glow(x,y,front?.54:.32,front?'#ffb647cb':'#ff3415ae');
    oval(x,y,.071,.061,front?'#fffde2':'#ff7029');
    c.translate(x,level);c.scale(.66,.18);glow(0,0,.78,front?'#ffd78280':'#ff642659');c.restore();
   }
  }
 }
 // Model in camera space. The face at local z=0 is the nearer end;
 // the far end contracts towards the vanishing point as depth increases.
 function vehicle(o,night,time){
  const {x,z,front,auto,tone,v}=o,s=F/z,w=auto?.73:.91,L=auto?2.76:4.12;
  const project=(u,h,d=0)=>[(x+u)*z/(z+d)-x,H-(H-h)*z/(z+d)];
  const shadow=night>.5?'#020e20cc':'#14233988';
  c.save();c.translate(CX+x*s,CY+s*H);c.scale(s,-s);
  // Mirror front and rear construction so the visible side faces the camera.
  if(x<0)c.scale(-1,1);
  const side=(h,d,u=-w)=>{const p=project(x<0?-u:u,h,d);return [x<0?-p[0]:p[0],p[1]]};
  const roof=auto?1.86:1.56,baseColor=['#f6dfbb','#415778','#dd6931','#aec0ba'][tone];
  const paint=auto?'#134947':baseColor,light=night>.4?'#ffdf9e':cream;
  const dim=night*.48;
  area(shadow,[[w,-.05],[-w-.15,-.06],side(-.025,L,-w-.28),side(-.02,L,w)]);
  oval(-.07,.01,w+.17,.07,'#08173290');
  if(front&&night>.01){
   c.save();c.globalAlpha*=night*.75;
   const beam=c.createLinearGradient(0,0,0,-.65);
   beam.addColorStop(0,'#ffe9a78c');beam.addColorStop(1,'#ffbd5600');
   for(const a of [-.62,.62])area(beam,[[a-.1,0],[a+.1,0],[a+1.05,-.65],[a-.22,-.65]]);
   c.restore();
  }
  const spin=(front?-1:1)*v*time/.31;
  const wheelAt=(d,r)=>{const p=side(r,d,-w+.02),k=z/(z+d);wheel(p[0],p[1],r*k,(.086+.5*abs(x)/z*r)*k,spin)};
  if(auto){
   wheelAt(2.17,.255);
   if(front)wheel(0,.25,.25,.104,spin);
   else {wheel(-.58,.24,.24,.105,spin);wheel(.58,.24,.24,.105,spin)}
  }else{
   wheelAt(L-.63,.305);wheelAt(.7,.305);wheel(.69,.31,.302,.13,spin);
  }
  const edge=auto?1.35:1;
  area(paint,[side(.34),side(.31,L),side(edge,L),side(edge,0)],ink,.038);
  line(cream,.021,side(.48),side(.46,L));
  if(auto){
   // Three-wheeler with yellow canopy, open sides and upholstered bench.
   area(ink,[side(.66),side(.63,L),side(1.68,L),side(1.62)],black);
   area('#eea34d',[side(.7,.32),side(.7,L-.38),side(1.45,L-.38),side(1.52,.32)]);
   area(ink,[side(.9,.3),side(.7,L-.3),side(1.1,L-.3),side(1.2,.5)]);
   for(const d of [.23,1.25,L-.18])line(ink,.064,side(.61,d),side(1.7,d));
   area(orange,[side(1.53),side(1.52,L),side(1.83,L-.22,-.6),side(1.86,.18,-.56)],ink,.032);
   box(-.72,.45,1.44,1.26,.16,paint,ink,.036);
   box(-.73,1.45,1.46,.4,.15,orange,ink,.034);
   line('#ffd78c',.039,[-.57,1.78],[.54,1.78]);
   if(front){
    box(-.616,.99,1.232,.58,.09,ink,cream,.024);
    area('#839d9d',[[-.56,1.07],[-.52,1.51],[-.14,1.51],[-.43,1.07]]);
    oval(.1,1.28,.102,.122,'#bc8560');oval(.1,1.36,.11,.075,black);
    line(light,.022,[.43,1.5],[.2,1.08]);line(cream,.025,[-.68,.95],[.68,.95]);
    box(-.25,.38,.5,.3,.12,orange,ink);
   }else{
    box(-.67,.99,1.34,.64,.1,'#ed8115',ink);
    box(-.42,1.18,.84,.31,.07,ink,cream,.02);
    for(let i=0;i<4;i++)line(black,.021,[-.31,.9-i*.052],[.31,.9-i*.052]);
   }
   box(-.17,.54,.34,.1,.016,'#ffc341',ink,.017);
   line(cream,.026,[-.62,.47],[.62,.47]);
  }else{
   // Vintage saloon: roof, quarter windows, door posts, curved bonnet.
   const cab=front?1.14:.86, back=L-.73;
   area(paint,[side(.93,.55),side(1.46,cab,-.72),side(roof,cab+.32,-.67),side(1.52,back-.2,-.67),side(.99,back+.35),side(.89,L)],ink,.032);
   for(const [d1,d2] of [[cab+.07,2.12],[2.25,back]]){
    area(ink,[side(1,d1),side(1.46,d1+.08,-.74),side(1.43,d2-.04,-.74),side(1,d2)],cream,.016);
    line(ink,.016,side(.48,d1),side(.99,d1));
   }
   const ax=side(0,cab)[0]+w, ay=side(0,cab)[1], size=z/(z+cab);
   c.save();c.translate(ax,ay);c.scale(size,size);
   box(-.805,.72,1.61,.82,.26,paint,ink,.035);
   box(-.705,1.005,1.41,.43,.135,'#213b51',cream,.023);
   line('#799299',.045,[-.6,1.33],[-.39,1.37],[.48,1.37]);
   line('#b4c3bb',.02,[-.23,1.38],[-.48,1.046]);
   if(front){oval(.33,1.18,.096,.11,black);oval(.33,1.059,.21,.08,black)}
   line(cream,.026,[.02,1.02],[.02,1.416]);c.restore();
   area(paint,[[-.89,.82],[ax-.8*size,ay+size*.985],[ax+.8*size,ay+size*.985],[.88,.8]],ink,.027);
   box(-.9,.35,1.8,.566,.18,paint,ink,.034);
   line(cream,.03,[-.8,.865],[.75,.865]);
   if(front){
    box(-.4,.46,.8,.314,.096,ink,cream,.025);
    for(let i=0;i<4;i++)line('#f0d5ac',.018,[-.34,.51+i*.061],[.34,.51+i*.061]);
    for(const sign of [-1,1])oval(.655*sign,.65,.15,.148,cream,ink,.026);
   }else{
    line(ink,.028,[-.55,.78],[.55,.78]);line(ink,.017,[-.47,.55],[.47,.55]);
    oval(0,.686,.064,.04,ink);
   }
   box(-.91,.31,1.82,.105,.047,light,ink,.025);
   box(-.215,front?.324:.507,.43,.118,.019,front?'#ffd483':cream,ink,.02);
   line(ink,.017,[-.127,front?.383:.565],[.126,front?.383:.565]);
  }
  // Engraved hatch marks, darkening with the surrounding plate at night.
  for(let i=0;i<5;i++)line('#0a1a3080',.012,side(.49+i*.037,.38),side(.49+i*.037,L-.37));
  if(dim>.01){
   c.save();c.globalAlpha*=dim;
   area('#081c39',[[-w,.35],side(.32,L),side(auto?1.56:1,L),side(roof-.04,auto?L-.15:L-.95,-.57),[auto?.6:.5,roof-.01],[w,auto?1.52:.89],[w,.38]]);
   c.restore();
  }
  lightPair(front,auto?.505:.655,auto?.71:.65,0,night);
  c.restore();
 }
 // Continuous stance and swing. Each foot stays in one place on the
 // pavement during stance. The knee is solved between hip and ankle.
 function walker(o,night,time){
  const {x,z,front,v,style,offset}=o;
  const dir=front?-1:1,h=o.height,s=F*h/z,side=Math.sign(x),angle=x/z;
  const stride=o.stride,cycle=mod(time*v/stride+offset,1),swing=Math.sin(cycle*2*pi);
  const sway=.037*swing,bob=-.019*Math.cos(4*pi*cycle),hip=.89+bob;
  const skin='#af694a',hair='#0b1b31',fabric=['#fae5be','#ec621c','#5a8290','#e6c795','#d64a0a','#203e60'][style];
  const drape=style===1||style===4;
  const legColor=style===5?'#d9be96':ink;
  // Project a small displacement on either side of the moving pelvis.
  function point(lateral,y,d){
   const k=z/(z+d*h);
   return [(lateral-angle*d)*k,(y+H*d/z)*k];
  }
  c.save();c.translate(CX+F*x/z,CY+F*H/z);c.scale(s,-s);
  oval(0,.007,.24+.21*abs(angle),.032,'#06173086');
  const thick=.018;
  function foot(sign){
   const p=mod(cycle+(sign>0?.5:0),1),stance=.59,u=bound((p-stance)/(1-stance));
   const progress=stance/2-p+u*u*(3-2*u);
   const ankleD=dir*stride/h*progress;
   const ankleH=.073+.145*Math.sin(pi*u)**2;
   const dz=ankleD,dy=ankleH-hip;
   const len=Math.hypot(dz,dy),bend=Math.sqrt(max(0,.452**2-(len*.5)**2));
   const kneeD=dz*.5+dir*bend*(-dy)/len,kneeH=hip+dy*.5+dir*bend*dz/len;
   const p0=point(sway+sign*.086,hip,0),p1=point(sign*.105+sway*.5,kneeH,kneeD),p2=point(sign*.105,ankleH,ankleD);
   const toe=point(sign*.117,ankleH-.032,ankleD+dir*.13);
   line(black,.096,[p2[0],p2[1]-.015],toe);
   line(legColor,.148,p0,p1);line(legColor,.112,p1,p2);
   line(sign===side?'#e5cba8aa':'#45607b',.016,[p0[0]+.055,p0[1]],[p1[0]+.05,p1[1]],[p2[0]+.033,p2[1]]);
   if(stance>p)oval(toe[0],.012,.11,.015,'#0818335c');
   return ankleD;
  }
  const far=side,near=-side;
  const a=foot(far),b=foot(near);
  const sy=hip+.51,tx=sway*.68-angle*dir*.045;
  function arm(sign){
   const dz=-Math.cos((cycle-.045)*2*pi)*dir*(sign<0?1:-1);
   const shoulder=point(tx+sign*.18,sy,0);
   const elbow=point(tx+sign*.24,sy-.28,.17*dz-.045*dir);
   const hand=point(sway+sign*.236,sy-.505+.064*abs(dz),.31*dz+.08*dir);
   line(ink,.126,shoulder,elbow);line(fabric,.09,shoulder,elbow);
   line(ink,.087,elbow,hand);line(drape?skin:fabric,.06,elbow,hand);
   oval(hand[0],hand[1]-.03,.037,.065,skin,hair,.012);
   if(style===3&&sign===near){
    const [bx,by]=hand;
    box(bx-.1,by-.285,.2,.24,.016,'#733b27',ink,.015);
    line(ink,.027,[bx-.065,by-.05],[bx,by],[bx+.065,by-.05]);
   }
  }
  arm(far);
  const hem=hip-(style===0?.23:.04);
  area(fabric,[[tx-.11,sy+.059],[tx+.11,sy+.059],[tx+.205,sy-.04],[sway+.154,hip+.17],[sway+.198,hem],[sway-.185,hem+.01],[sway-.16,hip+.19],[tx-.205,sy-.04]],ink,.023);
  line('#fff2ceab',.018,[tx-.145,sy],[tx-.09,hip+.24],[sway-.11,hem+.06]);
  line('#14294380',.018,[tx+.079,sy-.22],[sway+.04,hem+.08],[sway+.06,hem+.05]);
  if(drape){
   const left=-.195-max(angle*a,angle*b)*.68,right=.195-min(angle*a,angle*b)*.68;
   area(fabric,[[sway-.16,hip+.2],[sway+.17,hip+.2],[right+.05,.148],[.035,.093],[left-.03,.13]],ink,.023);
   for(let i=-1;i<=1;i++)line(i===0?'#862c14':'#ffbb65',.022,[sway+i*.06,hip+.1],[(left+right)*.5+i*.13,.157]);
   line(cream,.022,[left,.148],[.02,.121],[right,.16]);
   line('#ffd593',.058,[tx-.14,sy+.01],[sway+.15,hip+.146]);
   line('#ae3410',.026,[tx-.09,sy],[sway+.17,hip+.18]);
  }else if(front){
   line(ink,.014,[tx-.08,sy+.05],[tx,sy-.06],[tx+.08,sy+.05]);
  }
  const headX=tx-angle*dir*.038,headY=sy+.18;
  line(skin,.11,[headX,sy+.015],[headX,headY]);
  oval(headX,headY,.112,.146,front?skin:hair,hair,thick);
  if(front){
   oval(headX,headY+.067,.115,.085,hair);
   line(ink,.014,[headX-.049,headY],[headX-.02,headY]);
   line(ink,.014,[headX+.026,headY],[headX+.05,headY]);
   line('#ffd69b',.012,[headX,headY-.017],[headX-.006,headY-.049]);
  }
  if(drape)oval(headX+.052,headY-.07,.091,.092,hair);
  line('#efce9f',.014,[headX-.096,headY+.067],[headX-.05,headY+.128],[headX+.014,headY+.139]);
  arm(near);
  if(night>.06){
   c.save();c.globalAlpha*=night*.39;line('#11294b',.32,[tx,sy-.1],[sway,hem+.09]);c.restore();
  }
  c.restore();
 }
 // Independent streams: the left half of the avenue recedes, the right
 // approaches. Equal speed within each lane avoids overtaking collisions.
 const lanes=[
  {x:-4.32,v:6.3,gap:44,bias:31,models:[1,0,2,3,0,1]},
  {x:-1.68,v:8.5,gap:49,bias:54,models:[0,2,3,1,0,3]},
  {x:1.83,v:8.1,gap:47,bias:37,models:[2,0,3,1,0,3]},
  {x:4.32,v:6.55,gap:46,bias:64,models:[0,1,3,0,1,2]}
 ];
 const paths=[
  [-8.65,1.14,13,25,0],[-7.84,1.26,16,30,1],
  [8.7,1.23,15,26,1],[7.98,1.06,14,33,0]
 ];
 // Screen-space silhouettes of the streetlamps, in front of the walks.
 const poles=[[694,441,675,18],[837,524,655,8.3],[901,557,645,5.7],[927,565,640,4],[947,575,637,3],
  [1540,444,680,18],[1311,546,652,8.5],[1252,563,643,5],[1229,573,640,4],[1216,579,637,3]];
 function pavementClip(){
  c.beginPath();c.rect(0,base,2172,724-base);
  for(const [x,y,b,r] of poles){
   const h=b-y;
   const half=[[.16,0],[1,.084],[.64,.21],[.18,.26],[.2,.78],[.42,.93],[.65,.96],[.65,1]];
   c.moveTo(x,y);
   for(const [m,p] of half)c.lineTo(x+r*m,y+p*h);
   for(const [m,p] of half.slice().reverse())c.lineTo(x-r*m,y+p*h);
   c.closePath();
  }
  c.clip('evenodd');
 }
 return (time,night)=>{
  const crowd=[],cars=[];
  for(const [i,[l,v,gap,bias,front]] of paths.entries()){
   for(let j=0;j<11;j++){
    const z=14+mod(bias-14+j*gap+(front?-1:1)*time*v,gap*11);
    if(z>143||abs(l*H)*F/z>1180)continue;
    const index=i*11+j;
    crowd.push({x:l*H,z,v,front,style:[1,0,3,2,4,5,0][index%7],
     offset:mod(.319*index,1),height:.939+.06*Math.sin(index*17),stride:1.31+.12*Math.cos(index*9)});
   }
  }
  for(const [i,l] of lanes.entries()){
   const front=l.x>0;
   l.models.forEach((model,j)=>{
    const z=2+mod(l.bias-2+j*l.gap+(front?-1:1)*l.v*time,l.gap*l.models.length);
    if(z>210||(abs(l.x*H)-1.1)*F/(z+4.12)>1110)return;
    cars.push({x:l.x*H,z,front,v:l.v,auto:model===0,tone:(model+i+j)%4});
   });
  }
  c.clearRect(0,0,canvas.width,canvas.height);c.save();c.translate(0,-base);c.lineCap='round';c.lineJoin='round';
  c.save();pavementClip();
  for(const person of crowd.sort((a,b)=>b.z-a.z)){
   c.globalAlpha=bound((143-person.z)/70);
   walker(person,night,time);
  }
  c.restore();
  for(const car of cars.sort((a,b)=>b.z-a.z)){
   c.globalAlpha=bound((210-car.z)/110);
   vehicle(car,night,time);
  }
  c.restore();
 };
};
