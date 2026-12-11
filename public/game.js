(()=>{'use strict';
const cv=document.getElementById('game'),c=cv.getContext('2d');c.imageSmoothingEnabled=false;
const $=id=>document.getElementById(id),R=(a,b)=>a+Math.random()*(b-a),clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const imgs={};function img(src){let x=new Image();x.src='assets/'+src;return x}
for(const id of ['giorgia','gabriele','gabrieleg','federicab','giuseppe','alessia','federicar','simone']){imgs[id]={};for(const pose of ['neutral','smile','giggle','laugh'])imgs[id][pose]=img(id+'_'+pose+'.png')}
const cover=img('copertina.png');
const ids=[['giorgia','Giorgia'],['gabriele','Gabriele'],['gabrieleg','Gabriele G.'],['federicab','Federica B.'],['giuseppe','Giuseppe'],['alessia','Alessia'],['federicar','Federica R.'],['simone','Simone']];
// Eight fixed hiding places; a new free location is chosen on every appearance.
const slots=[
 {x:126,y:352,side:1,thing:'desk'}, {x:355,y:352,side:-1,thing:'cabinet'},
 {x:597,y:352,side:1,thing:'divider'}, {x:832,y:352,side:-1,thing:'desk'},
 {x:122,y:477,side:1,thing:'plant'}, {x:351,y:477,side:-1,thing:'printer'},
 {x:593,y:477,side:1,thing:'desk'}, {x:837,y:477,side:-1,thing:'plant'}
];
const people=ids.map(([id,name],i)=>({id,name,...slots[i],slotIndex:i,lastSlot:-1,cards:0,active:false,kind:'neutral',progress:0,stay:R(.6,2.5),duration:0,exit:0,eliminated:false}));
const GAME_LENGTH=60, WRONG_CLICK_SECONDS=6;
// Difficulty is tied to elapsed play time, not to remaining time: mistakes remove
// seconds but cannot make the animation unexpectedly slower or faster.
function difficulty(){
 const stage=Math.min(3,Math.floor(now/15));
 return [
  {label:'Riscaldamento',min:2.35,max:3.05,enter:.42,leave:.48,coolMin:.75,coolMax:2.4,spawnRate:2.0},
  {label:'Ritmo alto',min:1.75,max:2.35,enter:.33,leave:.38,coolMin:.65,coolMax:1.85,spawnRate:2.5},
  {label:'Sprint',min:1.25,max:1.75,enter:.25,leave:.29,coolMin:.45,coolMax:1.4,spawnRate:3.1},
  {label:'Finale turbo',min:.95,max:1.35,enter:.19,leave:.22,coolMin:.35,coolMax:1.0,spawnRate:3.7}
 ][stage];
}
let mode='menu',paused=false,now=0,last=0,time=GAME_LENGTH,points=0,errors=0,toastFor=0,sound=true,ctx=null,flash=[];
function bleep(freq=600,dur=.12){if(!sound)return;try{ctx??=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume();let osc=ctx.createOscillator(),gain=ctx.createGain();osc.type='triangle';osc.frequency.value=freq;gain.gain.value=.05;gain.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+dur);osc.connect(gain).connect(ctx.destination);osc.start();osc.stop(ctx.currentTime+dur)}catch{}}
function rect(x,y,w,h,col){c.fillStyle=col;c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
function oval(x,y,rx,ry,col){c.fillStyle=col;c.beginPath();c.ellipse(x,y,rx,ry,0,0,2*Math.PI);c.fill()}
function label(s,x,y,size=16,col='#fff'){c.font=`900 ${size}px system-ui`;c.textAlign='center';c.lineWidth=3;c.strokeStyle='#18223c';c.strokeText(s,x,y);c.fillStyle=col;c.fillText(s,x,y)}
function monitor(x,y,scale=1){
 c.save();c.translate(x,y);c.scale(scale,scale);
 // A monitor with clearly visible screen, bezel, stalk, keyboard and mouse.
 rect(-30,-55,60,43,'#28344a');rect(-26,-51,52,34,'#91c6d8');rect(-22,-47,44,26,'#427898');
 rect(-19,-44,22,2,'#c5eff6');rect(-19,-37,30,2,'#70bbd1');
 rect(-4,-12,8,14,'#334156');rect(-20,1,40,5,'#34465e');
 rect(-31,11,52,8,'#dce5e7');rect(-25,13,40,2,'#7e96a8');oval(32,14,6,4,'#e2edf0');
 c.restore();
}
function background(){
 rect(0,0,960,540,'#8c99b4');rect(0,0,960,226,'#d3dbe3');
 // Four windows aligned with the four work areas.
 for(let j=0;j<4;j++){let x=23+j*241;rect(x,24,208,178,'#415a78');rect(x+9,34,190,157,'#a9d8eb');rect(x+9,124,190,67,'#90b6cf');
   for(let k=0;k<6;k++)rect(x+15+k*30,157-k%3*11,24,34+k%3*11,'#b9c8d7');rect(x+99,34,6,157,'#4a6482')}
 rect(0,209,960,18,'#65738e');rect(0,227,960,313,'#a5afc4');
 for(let y=227;y<540;y+=49){rect(0,y,960,2,'#c5ccda');for(let x=0;x<960;x+=100)rect(x+((y/49|0)%2)*50,y,2,49,'#bbc5d5')}
 for(let x of [85,328,570,802]){rect(x-42,0,85,8,'#647692');rect(x-34,8,69,8,'#fff3bb')}
 // Rear workstations: screens now sit ON the desks, not randomly against a wall.
 for(const [x,y] of [[93,247],[476,247],[857,247]]){
  rect(x-86,y-23,172,9,'#bc8c66');rect(x-75,y-14,12,41,'#6b5967');rect(x+63,y-14,12,41,'#6b5967');
  monitor(x-15,y-27,.66);rect(x+54,y-37,17,12,'#f5e9cb');
 }
 // Compact notice board replaces the misplaced freestanding bookshelf.
 rect(330,80,115,76,'#6e7f92');rect(335,85,105,66,'#d9d7bd');
 for(const [dx,dy,col] of [[10,10,'#f2d277'],[44,15,'#9ed4df'],[70,36,'#e9b8b0'],[24,41,'#a6ce9b']])rect(335+dx,85+dy,23,17,col);
 rect(0,521,960,19,'#627590');
}
function plant(x,y,scale=1){c.save();c.translate(x,y);c.scale(scale,scale);rect(-20,-3,40,30,'#926f55');rect(-17,-22,34,21,'#c58a58');rect(-4,-75,8,55,'#3d7456');for(let j=0;j<7;j++){let a=j*Math.PI*2/7;oval(Math.cos(a)*25,Math.sin(a)*16-59,24,18,j%2?'#348559':'#4fa878')}c.restore()}
function furniture(p){let x=p.x,y=p.y;
 if(p.thing==='desk'){
   oval(x,y+11,88,10,'#35435c80');
   // Desk furniture with real equipment rather than a flat blue rectangle.
   rect(x-76,y-29,152,37,'#b47f5c');rect(x-82,y-33,164,13,'#e3b37b');
   rect(x-70,y+8,12,32,'#695563');rect(x+58,y+8,12,32,'#695563');
   rect(x-56,y-25,112,22,'#765e66');rect(x-54,y-23,108,17,'#859bac');
   monitor(x-11,y-38,.85);rect(x+56,y-45,17,12,'#f4e5c4');
 }else if(p.thing==='cabinet'){
   // Low filing unit, leaving visual air above it.
   rect(x-72,y-114,144,131,'#45566e');rect(x-64,y-105,128,111,'#a5b8c9');
   for(let j=0;j<3;j++){rect(x-57,y-97+j*35,114,30,'#829bb5');rect(x+17,y-83+j*35,26,5,'#f8daa6')}
   rect(x-79,y+6,158,13,'#41536c');
 }else if(p.thing==='divider'){
   rect(x-85,y-139,170,155,'#465571');rect(x-77,y-131,154,136,'#98b8c9');
   rect(x-68,y-120,136,113,'#c0d6dc');rect(x-88,y+6,176,15,'#40536c');
 }else if(p.thing==='printer'){
   // Small office printing station instead of the oversized bookshelf.
   rect(x-72,y-98,144,111,'#5a657c');rect(x-64,y-88,128,94,'#b2c1cf');
   rect(x-55,y-80,110,29,'#8197ac');rect(x-45,y-75,75,13,'#43566a');
   rect(x-44,y-122,88,38,'#dbe5e7');rect(x-38,y-115,76,17,'#526b7e');
   rect(x-28,y-136,56,14,'#e7ebdf');rect(x-60,y-34,120,6,'#6a7c8f');
   rect(x-52,y-22,104,22,'#8b9eae');rect(x-9,y-14,18,5,'#e7d69d');
 }else plant(x,y-8,1.1);
}
// The full sprite is always rendered. The corresponding furniture is drawn
// AFTER the character, producing real foreground occlusion rather than a
// vertical crop through the character's face or body.
function smoothstep(a,b,x){const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function avatarPosition(p){
 // The same continuous track is used for emergence and retreat.
 const t=smoothstep(0,1,p.progress);
 return {x:p.x+p.side*(8+120*t),y:p.y};
}
function drawPersonBehind(p){
 if(p.eliminated||p.progress<=.001)return;
 const pos=avatarPosition(p),px=pos.x;
 const pose=p.kind==='laugh'?(Math.sin(now*13)>0?'laugh':'giggle'):(p.kind==='smile'?'smile':'neutral');
 const picture=imgs[p.id][pose];
 if(!picture.complete||!picture.naturalWidth)return;
 // Light opacity transition while deep inside a hiding spot avoids visible
 // floating heads above short desks; NO geometric clipping of the avatar.
 // From 35% emergence onward the character is completely opaque.
 c.save();
 c.globalAlpha=smoothstep(.04,.36,p.progress);
 c.drawImage(picture,Math.round(px-46),p.y-153,92,150);
 c.restore();
}
// Nameplates and yellow cards are UI labels: they appear ONLY once the body
// is mostly outside the hiding place, and are drawn above furniture.
function drawPersonLabel(p){
 if(p.eliminated||p.progress<.84)return;
 const px=avatarPosition(p).x;
 let w=Math.max(105,p.name.length*10+20);
 rect(px-w/2,p.y+4,w,24,'#14233d');rect(px-w/2+3,p.y+7,w-6,18,'#fff0bc');
 c.font='bold 15px Arial';c.textAlign='center';c.fillStyle='#15253b';c.fillText(p.name,px,p.y+22);
 if(p.cards===1){rect(px+27,p.y-144,17,23,'#ffcf36');rect(px+30,p.y-141,11,17,'#ffe47d')}
}
function roster(){const n=$('roster');n.innerHTML=people.map(p=>`<span class="roster-entry ${p.cards===2?'out':''}">${p.name} <b>${p.cards===0?'—':p.cards===1?'🟨':'🟥'}</b></span>`).join('')}
function hud(){$('phase').textContent='🎯 '+difficulty().label;$('score').textContent='⭐ '+points+' punti';$('clock').textContent='⏱ '+Math.max(0,Math.ceil(time))+' s';$('progress').textContent=`🟥 ${people.filter(p=>p.cards===2).length}/8 espulsi`;$('mistakes').textContent=`❌ ${errors}/6 errori`;$('pause').textContent=paused?'▶ Riprendi':'⏸ Pausa';roster()}
function notice(s){$('toast').textContent=s;$('toast').classList.add('show');toastFor=1.35}
function overlay(t,msg,btn,fn){$('title').textContent=t;$('message').textContent=msg;$('action').textContent=btn;$('action').onclick=fn;$('overlay').classList.remove('hidden');$('secondary').classList.add('hidden')}
function reset(){for(const p of people){p.cards=0;p.active=false;p.kind='neutral';p.progress=0;p.stay=R(.3,1.9);p.duration=0;p.exit=0;p.eliminated=false;p.lastSlot=-1;p.slotIndex=-1}}
async function start(){if(!await window.LOLLeaderboard.begin())return;mode='one';paused=false;time=GAME_LENGTH;points=0;errors=0;now=0;flash=[];reset();$('overlay').classList.add('hidden');hud();$('instructions').textContent='Ambiente fermo, fino a tre comparse simultanee. Clicca SOLO chi ride davvero. 🟨 Giallo, 🟥 Rosso. Massimo 6 errori. Ogni errore costa 6 secondi: le comparse accelerano nel tempo!'}
function end(win,info){window.LOLLeaderboard.finish({score:points,mistakes:errors,remaining:Math.max(0,time),victory:win,cards:people.map(p=>p.cards)});mode='end';paused=false;hud();bleep(win?900:210,.3);overlay(win?'🏆 VITTORIA!':'⏱ PARTITA FINITA',info+' · Punti: '+points,'▶ GIOCA ANCORA',start)}
// Reserve the complete emerge/retreat corridor, including the name plaque.
// Two colleagues may use different furniture but still overlap on screen;
// therefore checking only occupied slot indices is not enough.
function emergenceBounds(slot){
 const a=slot.x, b=slot.x+slot.side*117;
 return {left:Math.min(a,b)-63,right:Math.max(a,b)+63,
         top:slot.y-157,bottom:slot.y+31};
}
function intersects(a,b){
 const gap=9;
 return a.left<b.right+gap && a.right+gap>b.left &&
        a.top<b.bottom+gap && a.bottom+gap>b.top;
}
function safeHidingSpot(slotIndex,p){
 const test=emergenceBounds(slots[slotIndex]);
 return !people.some(q=>q!==p&&!q.eliminated&&q.active&&q.slotIndex>=0&&
   intersects(test,emergenceBounds(slots[q.slotIndex])));
}
function spawnPeek(p){
 // Choose a free hiding place whose ENTIRE appearance corridor remains clear.
 const occupied=new Set(people.filter(q=>q!==p&&!q.eliminated&&(q.active||q.progress>.01)).map(q=>q.slotIndex));
 const free=slots.map((_,i)=>i).filter(i=>!occupied.has(i)&&safeHidingSpot(i,p));
 if(!free.length)return false;
 // Avoid the previous location whenever there is another available place.
 const different=free.filter(i=>i!==p.lastSlot);
 const choices=different.length?different:free;
 const index=choices[Math.floor(Math.random()*choices.length)];
 Object.assign(p,slots[index]);p.slotIndex=index;p.lastSlot=index;
 p.active=true;
 const roll=Math.random();p.kind=roll<.42?'laugh':roll<.70?'smile':'neutral';
 const d=difficulty();
 p.duration=R(d.min,d.max);p.stay=p.duration;
 p.enterTime=d.enter;p.leaveTime=d.leave;
 return true;
}
function update(dt){
 if(toastFor>0){toastFor-=dt;if(toastFor<=0)$('toast').classList.remove('show')}
 if(paused||mode!=='one')return;
 now+=dt;time-=dt;flash=flash.filter(f=>(f.life-=dt)>0);
 if(mode==='one'){
   const visible=people.filter(p=>p.active&&!p.eliminated).length;
   for(const p of people){
     if(p.eliminated)continue;
     if(p.exit>0){p.exit-=dt;if(p.exit<=0){p.eliminated=true;p.active=false;p.progress=0}continue}
     if(!p.active){p.stay-=dt;p.progress=Math.max(0,p.progress-dt*3.5);
       if(p.stay<=0&&people.filter(q=>q.active&&!q.eliminated).length<3&&Math.random()<1-Math.exp(-difficulty().spawnRate*dt))spawnPeek(p);
     }else{
       p.stay-=dt;const elapsed=p.duration-p.stay;
       // Smooth emergence, hold in clear sight, smooth retreat.
       const enter=clamp(elapsed/p.enterTime,0,1),leave=clamp(p.stay/p.leaveTime,0,1);
       p.progress=Math.min(enter,leave);
       if(p.stay<=0){p.active=false;p.progress=0;p.stay=R(difficulty().coolMin,difficulty().coolMax)}
     }
   }
 }
 if(time<=0)end(false,`Espulsi ${people.filter(p=>p.cards===2).length} su 8`);
 hud();
}
function render(){
 if(mode==='menu'){if(cover.complete&&cover.naturalWidth)c.drawImage(cover,0,0,960,540);else background();return}
 background();
 // Draw characters BEHIND their furniture. Back-row hiding places go
 // first, then front-row ones. The furniture itself occludes whole character sprites on entry and retreat.
 // Empty slots draw furniture too, so the room remains unchanged.
 for(let i=0;i<slots.length;i++){
   for(const p of people)if(p.slotIndex===i)drawPersonBehind(p);
   furniture(slots[i]);
 }
 // Nameplates are only shown when the colleague has fully emerged.
 for(const p of people)drawPersonLabel(p);
 for(const f of flash)label(f.s,f.x,f.y-24*(1-f.life/.85),22,f.col);
 rect(0,0,960,58,'#1e2b49d8');label('LOL OFFICE · OCCHIO AI NASCONDIGLI!',480,38,22,'#ffe083');
 if(paused){rect(0,0,960,540,'#101b39ac');label('⏸ PAUSA',480,270,43,'#ffe47d')}
}
function shoot(x,y){if(paused)return;
 if(mode==='one'){
   // A character must emerge sufficiently before it becomes clickable.
   // Clicking is enabled only when an avatar has visibly left its hiding place.
   const p=people.slice().reverse().find(p=>{
     if(!p.active||p.eliminated||p.exit>0||p.progress<.84)return false;
     const pos=avatarPosition(p);
     if(x<pos.x-40||x>pos.x+40||y<p.y-151||y>p.y-4)return false;
     return true;
   });
   if(!p)return;
   const pos=avatarPosition(p);
   if(p.kind==='laugh'){
     p.cards++;points+=p.cards===2?175:100;
     flash.push({s:p.cards===1?'🟨':'🟥',x:pos.x,y:p.y-156,col:'#fff3ae',life:.85});
     notice(p.cards===1?'🟨 '+p.name+' AMMONITO!':'🟥 '+p.name+' ESPULSO!');
     bleep(p.cards===1?700:290,.18);p.active=false;p.progress=0;p.stay=R(difficulty().coolMin,difficulty().coolMax);
     if(p.cards===2)p.exit=.8;
     if(people.every(p=>p.cards>=2)){end(true,'Tutti e otto i colleghi espulsi!')}
   }else{
     errors++;points=Math.max(0,points-50);time=Math.max(0,time-WRONG_CLICK_SECONDS);
     notice('❌ NON STAVA RIDENDO! -6 s');bleep(180,.14);if(errors>=6)end(false,'Troppi errori');else if(time<=0)end(false,'Tempo esaurito dopo una penalità')
   }
 }hud()
}
function loop(t){let dt=Math.min(.05,(t-last)/1000||0);last=t;update(dt);render();requestAnimationFrame(loop)}
cv.addEventListener('pointerdown',e=>{const r=cv.getBoundingClientRect();shoot((e.clientX-r.left)*960/r.width,(e.clientY-r.top)*540/r.height)});
$('pause').onclick=()=>{if(mode!=='one')return;paused=!paused;hud()};$('sound').onclick=()=>{sound=!sound;$('sound').textContent=sound?'🔊 Suono':'🔇 Muto'};window.addEventListener('keydown',e=>{if(e.key.toLowerCase()==='p'||e.key==='Escape')$('pause').click()});document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='one'){paused=true;hud()}});
overlay('LOL – OFFICE EDITION 3.0','L’ufficio resta fermo. I colleghi cambiano nascondiglio a ogni comparsa: alcuni ridono, altri sorridono o restano seri. Le comparse accelerano durante la partita e ogni errore toglie 6 secondi. Clicca soltanto chi ride!','▶ INIZIA',start);hud();requestAnimationFrame(loop);
})();
