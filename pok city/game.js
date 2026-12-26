import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const canvas = document.querySelector('#game');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x91b8d0);
scene.fog = new THREE.Fog(0x91b8d0, 24, 75);
const camera = new THREE.PerspectiveCamera(58, innerWidth / innerHeight, 0.1, 120);
const renderer = new THREE.WebGLRenderer({ canvas, antialias: false });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

scene.add(new THREE.HemisphereLight(0xccecff, 0x34404b, 2.0));
const sun = new THREE.DirectionalLight(0xffe2b0, 2.5);
sun.position.set(-12, 22, 12); sun.castShadow = true; scene.add(sun);

const mat = (color, extra={}) => new THREE.MeshStandardMaterial({ color, roughness: 1, ...extra });
const mats = {
  snow: mat(0xe8f2f4), road: mat(0x263747), brick: mat(0x8b5360),
  roof: mat(0x334b62), window: mat(0xffd47a, { emissive: 0x8b5a16, emissiveIntensity: .7 }),
  green: mat(0x176b55), red: mat(0xc63e42), gold: mat(0xffc94f),
  dark: mat(0x202938), skin: mat(0xf1bd91), white: mat(0xf4f4e8),
  demon: mat(0x572d70), glow: mat(0xff584c, { emissive: 0xff1b13, emissiveIntensity: 1.4 })
};

const box = (w,h,d, material, x,y,z, parent=scene) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w,h,d), material);
  mesh.position.set(x,y,z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};

// Ground and city street
box(100, .5, 100, mats.snow, 0, -.35, 0);
box(12, .12, 80, mats.road, 0, -.05, 0);
for (let z=-35; z<=35; z+=8) box(.18,.03,3, mats.gold, 0,.03,z);

// Buildings, windows and rooftop ledges
const buildings = [];
for (let x of [-13,13]) for (let z=-28; z<=28; z+=14) {
  const h = 5 + ((Math.abs(z)+Math.abs(x))%3)*1.2;
  box(9,h,10, mats.brick, x,h/2-.2,z);
  box(9.4,.35,10.4,mats.roof,x,h+.05,z);
  for (let side of [-1,1]) for (let yy=1.6; yy<h-1; yy+=2.2) {
    box(.12,.9,.9,mats.window,x+side*4.56,yy,z-2.2);
    box(.12,.9,.9,mats.window,x+side*4.56,yy,z+2.2);
  }
  buildings.push({x,z,h});
}
for(let i=0;i<22;i++){
  const x=(i%2?1:-1)*(6.5+(i%3)*.6), z=-34+i*3.1;
  box(.35,2.4,.35,mats.dark,x,1,z);
  box(.8,.25,.8,mats.gold,x,2.3,z);
}

// Snowy voxel trees
function tree(x,z,s=1){
  box(.65*s,1.6*s,.65*s,mat(0x68452f),x,.65*s,z);
  for(let i=0;i<3;i++) box((2.5-i*.55)*s,(1.5)*s,(2.5-i*.55)*s,mats.green,x,(1.5+i*.8)*s,z);
  box(.3*s,.3*s,.3*s,mats.gold,x,4*s,z);
}
for(let z=-32;z<=32;z+=8){ tree(-7.5,z,.8); tree(7.5,z,.8); }

// Player voxel character
const player = new THREE.Group(); scene.add(player);
box(.8,1,.55,mats.red,0,1,0,player);
box(.65,.65,.6,mats.skin,0,1.8,0,player);
box(.72,.22,.68,mats.white,0,2.18,0,player);
box(.78,.24,.72,mats.red,0,2.32,0,player);
box(.16,.16,.16,mats.dark,-.18,1.88,.29,player);
box(.16,.16,.16,mats.dark,.18,1.88,.29,player);
const playerFeet = [box(.25,.35,.3,mats.dark,-.2,.32,0,player),box(.25,.35,.3,mats.dark,.2,.32,0,player)];

function makeCharacter(material, isDemon=false){
  const g=new THREE.Group();
  box(.95,1.2,.65,material,0,1.15,0,g);
  box(.8,.75,.7,isDemon?mats.demon:mats.skin,0,2.1,0,g);
  box(.85,.22,.78,isDemon?mats.dark:mats.red,0,2.55,0,g);
  box(.18,.18,.12,isDemon?mats.glow:mats.dark,-.2,2.16,.37,g);
  box(.18,.18,.12,isDemon?mats.glow:mats.dark,.2,2.16,.37,g);
  if(isDemon){ box(.18,.65,.18,mats.demon,-.32,2.85,0,g).rotation.z=-.3; box(.18,.65,.18,mats.demon,.32,2.85,0,g).rotation.z=.3; }
  return g;
}
const demon=makeCharacter(mats.demon,true); demon.position.set(0,0,-22); scene.add(demon);
const realSanta=makeCharacter(mats.white); realSanta.position.set(0,0,31); realSanta.visible=false; scene.add(realSanta);

// Gift boxes
const gifts=[];
function addGift(x,z){
 const g=new THREE.Group();
 box(.85,.75,.85,mats.red,0,.5,0,g);
 box(.13,.78,.88,mats.gold,0,.5,0,g);
 box(.88,.78,.13,mats.gold,0,.5,0,g);
 box(.35,.18,.25,mats.gold,-.18,.98,0,g); box(.35,.18,.25,mats.gold,.18,.98,0,g);
 g.position.set(x,0,z); scene.add(g); gifts.push({mesh:g,used:false});
}
[[-4,-15],[4,-7],[-4,3],[4,13],[-4,23]].forEach(([x,z])=>addGift(x,z));

// Rescue marker / chimney
// Elevated rooftop escape lane used by the chase mini-game
const roofLane = box(10,.7,72, mats.roof, 0,6,-1);
roofLane.visible = false;
const roofRails = [
  box(.35,1.1,72,mats.gold,-5.1,6.85,-1),
  box(.35,1.1,72,mats.gold,5.1,6.85,-1)
];
roofRails.forEach(o=>o.visible=false);
const roofObstacles = [];
const chimney= new THREE.Group();
box(2.2,2,2.2,mats.brick,0,1,0,chimney);
box(2.5,.3,2.5,mats.gold,0,2.1,0,chimney);
chimney.position.set(0,0,34); scene.add(chimney);

// State and controls
const keys={}; let started=false, ended=false, giftsCollected=0, ammo=0, health=3;
let roofMode=false, roofProgress=0, lastTime=0, invulnerable=0;
let velocityY=0, isJumping=false;
const projectiles=[];
const ui={
 start:document.querySelector('#start-screen'), end:document.querySelector('#end-screen'),
 count:document.querySelector('#gift-count'), health:document.querySelector('#health'),
 objective:document.querySelector('#objective'), message:document.querySelector('#message'),
 roof:document.querySelector('#roof-banner')
};
function say(t){ui.message.textContent=t;}
function updateHud(){
 ui.count.textContent=`🎁 ของขวัญ: ${giftsCollected}/5`;
 ui.health.textContent=`💫 พลัง: ${health}`;
 ui.objective.textContent= giftsCollected<5?'ภารกิจ: เก็บของขวัญ 5 ชิ้น':(demon.visible?'ภารกิจ: ปากล่องใส่ปีศาจ!':'ภารกิจ: ไปช่วยซานต้าที่ปล่องไฟ');
}
function finish(win){
 ended=true; ui.end.classList.remove('hidden');
 document.querySelector('#end-title').textContent=win?'🎅 ช่วยซานต้าสำเร็จ!':'โดนปีศาจจับได้!';
 document.querySelector('#end-text').textContent=win?'เมืองกลับมาปลอดภัยแล้ว สุขสันต์วันคริสต์มาส!':'ลองอีกครั้ง เก็บของขวัญและรักษาระยะห่างจากปีศาจไว้';
}
function collect(){
 let nearest=null,dist=2.4;
 gifts.forEach(g=>{if(!g.used){const d=player.position.distanceTo(g.mesh.position);if(d<dist){dist=d;nearest=g;}}});
 if(nearest){nearest.used=true;scene.remove(nearest.mesh);giftsCollected++;ammo++;say('เก็บของขวัญแล้ว! ใช้ F หรือคลิกเพื่อปาใส่ปีศาจ');updateHud();}
 else say('เข้าใกล้กล่องของขวัญก่อน');
}
function throwGift(){
 if(ammo<=0){say('ยังไม่มีกล่องของขวัญ!');return;}
 ammo--;
 const p=box(.55,.55,.55,mats.gold,player.position.x,1.5,player.position.z);
 p.userData.life=1.6; projectiles.push(p);
 const dir=new THREE.Vector3(0,0,-1).applyQuaternion(player.quaternion).normalize();
 p.userData.velocity=dir.multiplyScalar(18);
 say('ปากล่องของขวัญ!');
}
function startRoofRun(){
 roofMode=true; roofProgress=0; player.position.set(0,0,0); demon.position.set(0,0,-5);
 ui.roof.classList.remove('hidden'); say('วิ่งไปข้างหน้า หลบสิ่งกีดขวางและไปให้ถึงปล่องไฟ!');
}
function resetGame(){
 location.reload();
}
document.querySelector('#start-btn').addEventListener('click',()=>{started=true;ui.start.classList.add('hidden');say('เก็บของขวัญ 5 ชิ้นให้ครบ ระวังปีศาจ!');});
document.querySelector('#restart-btn').addEventListener('click',resetGame);
addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'&&started&&!ended)collect();if(e.code==='KeyF'&&started&&!ended)throwGift();if(e.code==='Space'&&started&&!ended&&!isJumping){velocityY=8;isJumping=true;}});
addEventListener('keyup',e=>keys[e.code]=false);
addEventListener('pointerdown',()=>{if(started&&!ended)throwGift();});

function update(dt){
 if(!started||ended)return;
 invulnerable=Math.max(0,invulnerable-dt);
 if(roofMode){
   roofProgress+=dt*8;
   player.position.z+=dt*8;
   player.position.x+=(keys.ArrowLeft||keys.KeyA?-1:0)+(keys.ArrowRight||keys.KeyD?1:0);
   player.position.x=THREE.MathUtils.clamp(player.position.x,-4.2,4.2);
   if(isJumping){player.position.y+=velocityY*dt;velocityY-=20*dt;if(player.position.y<=6.35){player.position.y=6.35;velocityY=0;isJumping=false;}}
   if(Math.floor(roofProgress/4)!==Math.floor((roofProgress-dt*8)/4)){
     const obstacle=box(1.25,1.4,1.25,mats.dark,THREE.MathUtils.randFloat(-3.5,3.5),7.4,player.position.z+13);
     roofObstacles.push(obstacle);
   }
   for(const obstacle of roofObstacles){
     if(Math.abs(player.position.z-obstacle.position.z)<1.05 &&
        Math.abs(player.position.x-obstacle.position.x)<1.15 && player.position.y<7.1 && invulnerable<=0){
       health--; invulnerable=1.1; updateHud(); say('ระวังสิ่งกีดขวาง! กระโดดด้วย SPACE');
       if(health<=0){finish(false);break;}
     }
   }
   demon.position.z += dt*7.3;
   demon.position.x += (player.position.x-demon.position.x)*Math.min(1,dt*2);
   if(player.position.z-demon.position.z<2.1){finish(false);}
   if(player.position.z>30){ui.roof.classList.add('hidden');roofMode=false;roofLane.visible=false;roofRails.forEach(o=>o.visible=false);finish(true);}
 } else {
   const forward=(keys.KeyW||keys.ArrowUp?1:0)-(keys.KeyS||keys.ArrowDown?1:0);
   const side=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0);
   const move=new THREE.Vector3(side,0,-forward);
   if(move.lengthSq()>0){move.normalize();player.position.addScaledVector(move,dt*7);player.rotation.y=Math.atan2(move.x,-move.z);}
   player.position.x=THREE.MathUtils.clamp(player.position.x,-5.2,5.2);
   player.position.z=THREE.MathUtils.clamp(player.position.z,-37,36);
   if(isJumping){player.position.y+=velocityY*dt;velocityY-=20*dt;if(player.position.y<=0){player.position.y=0;velocityY=0;isJumping=false;}}
   const d=player.position.distanceTo(demon.position);
   if(d>3.5){const chase=new THREE.Vector3().subVectors(player.position,demon.position).setY(0).normalize();demon.position.addScaledVector(chase,dt*2.25);demon.lookAt(player.position.x,0,player.position.z);}
   if(d<1.55&&invulnerable<=0){health--;invulnerable=1.5;updateHud();say('ปีศาจเข้ามาใกล้! รีบหนี!');if(health<=0)startRoofRun();}
   if(giftsCollected===5&&demon.visible&&ammo>0)say('ของขวัญพร้อมแล้ว! หันหน้าเข้าหาปีศาจแล้วกด F หรือคลิก');
   if(!demon.visible&&player.position.distanceTo(chimney.position)<3.2)finish(true);
 }
 projectiles.forEach((p,i)=>{
   p.position.addScaledVector(p.userData.velocity,dt);p.userData.life-=dt;
   if(demon.visible&&p.position.distanceTo(demon.position.clone().add(new THREE.Vector3(0,1.5,0)))<1.7){
     demon.visible=false;realSanta.visible=true;realSanta.position.set(0,0,29);
     say('ปีศาจสลายไปแล้ว! ไปที่ปล่องไฟเพื่อช่วยซานต้าตัวจริง');updateHud();
   }
   if(p.userData.life<=0){scene.remove(p);projectiles.splice(i,1);}
 });
 updateHud();
}

function animate(t){
 requestAnimationFrame(animate);
 const dt=Math.min((t-lastTime)/1000||0,.04);lastTime=t;
 update(dt);
 const target=new THREE.Vector3(player.position.x,player.position.y+2,player.position.z);
 camera.position.lerp(new THREE.Vector3(player.position.x,player.position.y+8,player.position.z+12),.08);
 camera.lookAt(target);
 renderer.render(scene,camera);
}
animate(0);
addEventListener('resize',()=>{
 camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);
});
