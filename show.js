/* News Dekha • Light choreography. Perspective is calculated in CSS
   pixels. Each particle has a position, light radius, RGB and intensity. */
window.createSkyShow=function(canvas,requestPlay,period){
 'use strict';
 const button=document.querySelector('#show'),label=button.querySelector('span');
 const logo=document.querySelector('.brand img');
 const pi=Math.PI,tau=2*pi,cos=Math.cos,sin=Math.sin;
 const clamp=x=>Math.min(1,Math.max(0,x)),lerp=(a,b,k)=>a+(b-a)*k;
 function ease(a,b,u){const x=clamp((u-a)/(b-a));return x*x*(3-2*x)}
 let seed=17543;
 function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
 const ice=[.47,.8,1],white=[1,.96,.84],gold=[1,.61,.22],orange=[1,.35,.055],green=[.09,1,.49],blue=[.1,.45,1];
 const stride=7,buffer=new Float32Array(stride*14400);
 let count=0,width,height,cx,cy,scale,ratio,active=false,elapsed=0,duration=12,formation;
 let particles=[],wheel=[];
 function dot(x,y,r,col,a){
  if(a<.005||count>=buffer.length||x<-35||x>width+35||y<0||y>height+30)return;
  buffer[count++]=x;buffer[count++]=y;buffer[count++]=r;
  buffer[count++]=col[0];buffer[count++]=col[1];buffer[count++]=col[2];buffer[count++]=a;
 }
 // Additive point sprites: hot core with soft, coloured bloom.
 function gpu(gl){
  const program=gl.createProgram();
  function shader(type,src){
   const s=gl.createShader(type);gl.shaderSource(s,src);gl.compileShader(s);
   if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
   gl.attachShader(program,s);gl.deleteShader(s);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0) in vec3 p;
    layout(location=1) in vec4 colour;
    uniform vec3 resolution;
    out vec4 lum;
    void main(){
     vec2 screen=p.xy/resolution.xy*2.-1.;
     gl_Position=vec4(screen.x,-screen.y,0.,1.);
     gl_PointSize=max(2.,p.z*resolution.z*10.);
     lum=colour;
    }`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision mediump float;
    in vec4 lum;
    out vec4 light;
    void main(){
     vec2 p=gl_PointCoord*2.-1.;
     float d=dot(p,p);
     float a=lum.a*(1.-smoothstep(.4,1.,d));
     float core=exp(-d*42.);
     float bloom=.24*exp(-d*5.8);
     light=vec4((lum.rgb*(core+bloom)+vec3(.14*core*core))*a,(core+bloom)*a);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Point shader unavailable');
  gl.useProgram(program);
  const dims=gl.getUniformLocation(program,'resolution');
  const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,buffer.byteLength,gl.DYNAMIC_DRAW);
  gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,stride*4,0);
  gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.FLOAT,false,stride*4,12);
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
  gl.clearColor(0,0,0,0);
  return ()=>{
   gl.viewport(0,0,canvas.width,canvas.height);
   gl.clear(gl.COLOR_BUFFER_BIT);
   gl.uniform3f(dims,width,height,ratio);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,buffer,0,count);
   gl.drawArrays(gl.POINTS,0,count/stride);
  };
 }
 function cpu(){
  const c=canvas.getContext('2d'),cache=new Map();
  return ()=>{
   c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,width,height);
   c.globalCompositeOperation='lighter';
   for(let i=0;i<count;i+=stride){
    const rgb=[3,4,5].map(j=>Math.round(buffer[i+j]*255)).join(',');
    if(!cache.has(rgb)){
     const s=document.createElement('canvas');s.width=s.height=32;
     const d=s.getContext('2d'),g=d.createRadialGradient(16,16,0,16,16,16);
     for(const [p,a] of [[0,1],[.14,.8],[.25,.24],[.5,.07],[1,0]])g.addColorStop(p,'rgba('+rgb+','+a+')');
     d.fillStyle=g;d.fillRect(0,0,32,32);cache.set(rgb,s);
    }
    const r=buffer[i+2]*5;c.globalAlpha=clamp(buffer[i+6]);c.drawImage(cache.get(rgb),buffer[i]-r,buffer[i+1]-r,r*2,r*2);
   }
  };
 }
 let render;
 function setup(){
  try{
   const gl=canvas.getContext('webgl2',{alpha:true,antialias:false,depth:false,stencil:false,premultipliedAlpha:true,powerPreference:'low-power'});
   if(gl){
    render=gpu(gl);
    canvas.addEventListener('webglcontextlost',()=>{
     const next=canvas.cloneNode();canvas.replaceWith(next);canvas=next;
     render=cpu();measure();requestPlay(false);
    },{once:true});
    return;
   }
  }catch(e){
   const replacement=canvas.cloneNode();canvas.replaceWith(replacement);canvas=replacement;
  }
  render=cpu();
 }
 function measure(){
  if(!active)return;
  const body=document.body.getBoundingClientRect(),top=document.querySelector('header').getBoundingClientRect().bottom-body.top;
  const bottom=document.querySelector('.channels').getBoundingClientRect().top-body.top;
  width=body.width;height=body.height;cx=width*.5;cy=(top+bottom)*.5;
  scale=Math.max(60,Math.min(width*.291,(bottom-top)*.382,245));
  ratio=Math.min(2,devicePixelRatio||1,Math.sqrt(4600000/(width*height)));
  canvas.width=Math.round(width*ratio);canvas.height=Math.round(height*ratio);
 }
 // Read the actual transparent mark, including its cutouts and the iris.
 // Assign each drone a position on the printed logo, then on a wave grid.
 function targets(){
  if(!logo.naturalWidth)return false;
  const ref=document.createElement('canvas');ref.width=320;ref.height=193;
  const ctx=ref.getContext('2d');ctx.drawImage(logo,0,0,320,193);
  const img=ctx.getImageData(0,0,320,193).data;
  const mark=[];
  for(let y=13;y<183;y+=4)for(let x=16;x<307;x+=4){
   const i=4*(y*320+x);
   if(img[i+3]<160)continue;
   const r=img[i],g=img[i+1],b=img[i+2];
   const dx=x-223,dy=y-93,dist=Math.hypot(dx,dy);
   let color=x<176?ice:orange;
   if(x>176&&y>66&&y<119){
    if(dist<9)continue;
    if(dist<18)color=blue;
    else if(b>118&&g>132)color=white;
   }
   mark.push([(x-160)/91,(y-96)/91,color]);
  }
  if(mark.length<200)return false;
  // Local sorting keeps the morph readable instead of jumbling every point.
  mark.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const columns=63,rows=42;
  for(let j=0;j<columns;j++)for(let k=0;k<rows;k++){
   const i=j*rows+k,p=mark[Math.floor(i*mark.length/(columns*rows))];
   const u=(j+.5)/columns-.5,v=(k+.5)/rows-.5;
   const hole=Math.hypot(u*1.5,v)<.148;
   particles.push({x:p[0],y:p[1],color:p[2],u,v,flag:hole?null:k<14?orange:k<28?white:green,
    a:tau*rnd(),b:rnd(),z:rnd()-.5,delay:rnd()*.45,lane:(i%2?1:-1)*(1.25+rnd()*1.65)});
  }
  for(let i=0;i<96;i++)wheel.push([.144*cos(i*tau/96),.144*sin(i*tau/96)]);
  for(let i=0;i<24;i++)for(let r=.018;r<.142;r+=.028)wheel.push([r*cos(i*tau/24),r*sin(i*tau/24)]);
  return true;
 }
 function wave(u,v,t){
  const a=u*6.8-t*2.55,depth=sin(a)*.18+u*.32;
  const s=scale*1.79/(1-.19*depth);
  return [cx+s*(u*1.49+.017*sin(a)),cy+s*(v+.065*cos(a)+.046*u+.02*v*sin(a))];
 }
 function flourish(t,side,shade){
  if(t<0||t>2.2)return;
  const size=Math.min(width*.14,scale*.87),x=cx+side*Math.min(width*.365,scale*2.45),y=cy+scale*(side>0?-.22:.13);
  const progress=1-Math.exp(-t*2.25);
  for(let i=0;i<58;i++){
   const ang=i*2.39996,dist=(.4+.6*((i*31)%59)/59)*size;
   for(let j=0;j<4;j++){
    const a=progress-j*.022;
    if(a<0)continue;
    dot(x+cos(ang)*dist*a,y+sin(ang)*dist*a+t*t*size*.095,1.6-j*.24,i%3?shade:white,(1-ease(.32,2.1,t))*(1-j*.24));
   }
  }
 }
 function lights(t){
  count=0;
  const shift=ease(4.85,6.75,t),sway=.28*sin((t-2.5)*1.05),turn=cos(sway);
  const intensity=ease(.35,1.12,t)*(1-ease(10.3,11.94,t));
  const radius=Math.min(3.1,Math.max(1.28,scale*.015));
  const flight=Math.sin(pi*shift);
  for(let i=0;i<particles.length;i++){
   const p=particles[i],enter=ease(.48+p.delay,2.06+p.delay,t),exit=ease(9.5+p.delay,11.75+p.delay,t);
   const spin=t*2.85+p.a;
   const k=shift===0||shift===1?shift:ease(4.85+p.delay,6.3+p.delay,t);
   const bend=1/(1+.115*(p.x*sin(sway)+p.z*.14));
   const wx=cx+scale*p.x*turn*bend,wy=cy+scale*p.y*bend;
   let x=wx,y=wy;
   if(k>0){
    const aim=wave(p.u,p.v,t);
    x=lerp(x,aim[0],k)+scale*flight*sin(spin)*(.2+p.b*.65);
    y=lerp(y,aim[1],k)+scale*flight*cos(spin)*(.2+p.b*.51);
   }
   if(enter<1){
    const r=1-enter;
    x=lerp(cx+p.lane*Math.min(width*.121,scale)*(.72+.23*cos(spin)),x,enter);
    y=lerp(height*(.80+.14*p.b),y,enter)-scale*sin(enter*pi)*(.55+p.b);
    x+=scale*.5*sin(enter*tau)*r;
   }
   if(exit>0){
    const reach=(.7+p.b)*exit;
    x+=cos(p.a)*reach*width*.48;
    y+=sin(p.a)*reach*height*.36+scale*exit*exit*.42;
   }
   const a=intensity*(.73+.21*sin(p.a+t*3.6)+.09*sin(6*t+p.x*2))*(1-exit*.67);
   const col=k<p.b?p.color:p.flag;
   if(!col)continue;
   const head=radius*(1+.36*(1-enter)+flight*.3+exit*p.z);
   dot(x,y,head,col,a);
   if(enter<.92||flight>.1||exit>.02){
    const streak=1-enter+flight*.45+exit;
    dot(x-streak*4*sin(spin),y+streak*6,head*.82,col,a*.33*streak);
   }
  }
  const chakra=ease(5.4,6.45,t)*(1-ease(9.35,10.36,t));
  if(chakra>0)for(const [x,y] of wheel){
   const point=wave(x/1.49,y,t);dot(point[0],point[1],radius*.88,blue,chakra*.91);
  }
  if(width>630){
   flourish(t-2.8,-1,gold);flourish(t-3.25,1,ice);
   flourish(t-7.36,1,green);flourish(t-7.82,-1,orange);
  }
  render();
 }
 // Use the same clock as the sun. Crossing the cue consumes this night's
 // slot even when a visitor is already watching a manual presentation.
 const cue=21.5;
 const prompt=document.querySelector('#next-show');
 const countdown=prompt.querySelector('#countdown');
 const action=prompt.querySelector('.prompt-action');
 let lastTime=null,remaining=0,paused=false,reduced=false,previousText='';
 function refreshPrompt(){
  const hi=document.documentElement.lang==='hi';
  let text,cta;
  if(active){
   text=paused?(hi?'स्काई शो रुका है':'Sky show paused'):(hi?'स्काई शो चल रहा है':'Sky show playing');
   cta=paused?(hi?'जारी रखें':'Resume'):(hi?'बंद करें':'End show');
  }else{
   text=paused||reduced?(hi?'रात का स्काई शो':'Night sky show')
    :(hi?'स्काई शो '+remaining+' सेकंड में':'Night sky show in '+remaining+'s');
   cta=hi?'अभी देखें':'Play now';
  }
  if(previousText!==text+cta){
   countdown.textContent=text;
   action.textContent=cta;
   previousText=text+cta;
  }
  if(prompt.hidden!==button.hidden)prompt.hidden=button.hidden;
 }
 function labels(){
  const hindi=document.documentElement.lang==='hi';
  label.textContent=active?(hindi?'बंद करें':'End show'):(hindi?'स्काई शो':'Sky show');
  button.setAttribute('aria-pressed',String(active));
  refreshPrompt();
 }
 function stop(){
  active=false;canvas.hidden=true;
  document.body.style.removeProperty('--copy-opacity');
  labels();
 }
 function start(manual){
  // A missing or cross-origin logo must not interrupt the street or the sky.
  try{if(!formation)formation=targets()}catch{button.hidden=prompt.hidden=true;return}
  if(!formation)return;
  if(!render)setup();
  active=true;elapsed=0;duration=manual?13.5:9.4;
  canvas.hidden=false;measure();labels();
 }
 prompt.onclick=()=>{
  if(active&&paused)requestPlay(true);
  else button.click();
 };
 button.onclick=()=>{
  if(active){stop();requestPlay(false)}
  else {start(true);requestPlay(true)}
 };
 new ResizeObserver(measure).observe(document.body);
 document.addEventListener('languagechange',labels);
 labels();
 return {
  update(t,dt,reduce,isPaused=false){
   paused=isPaused;reduced=reduce;
   const crossed=lastTime!==null && (lastTime<=t
    ? lastTime<cue && t>=cue
    : lastTime<cue || t>=cue);
   lastTime=t;
   const until=Math.round((cue-t+period)*1000)%(period*1000);
   remaining=Math.ceil((until||period*1000)/1000);
   if(crossed&&!active&&!paused&&!reduced&&!button.hidden){
    start(false);
    dt=0;
   }
   refreshPrompt();
   if(!active)return 0;
   elapsed+=dt;
   const s=elapsed*12/duration;
   if(s>=12){stop();return 0}
   const amount=ease(0,1.2,s)*(1-ease(10.6,12,s));
   document.body.style.setProperty('--copy-opacity',String(1-ease(.18,.91,s)+ease(10.96,11.94,s)));
   try{lights(s)}catch{stop();button.hidden=prompt.hidden=true;return 0}
   return amount;
  },
  cancel:stop
 };
};
