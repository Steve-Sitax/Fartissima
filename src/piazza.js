import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const tau = Math.PI * 2;
const cream = '#fff2cd', iron = '#20434a';
const colors = ['#ea8562','#ffd077','#f39286','#91cfbe','#f5b282','#e37969','#ffdd98','#ef9973'];
const paints = ['#147a74','#cb373c','#23618d','#bb3545','#218263','#ad3959','#d45f29','#167577'];
const shops = ['GELATO','BAR BUM','TRATTORIA','CIAO BELLA','PIZZERIA','CAFFÈ','AL DENTE','DA GINO'];

function paint(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

function paving() {
  const tile = paint(1024, 1024, g => {
    g.fillStyle = '#b39483'; g.fillRect(0,0,1024,1024);
    for (let j = 0; j < 16; j++) for (let i = 0; i < 10; i++) {
      const x = i * 102.4 - (j % 2) * 51.2, y = j * 64;
      const l = 72 + Math.random() * 9;
      for (const dx of x < 0 ? [x,x+1024] : [x]) {
        g.fillStyle = '#ffe5bf';
        g.beginPath(); g.roundRect(dx+1,y+1,101,62,7); g.fill();
        g.fillStyle = `hsl(32 36% ${l}%)`;
        g.beginPath(); g.roundRect(dx+2,y+4,100,59,6); g.fill();
      }
    }
    for (let i=0; i<27000; i++) {
      g.fillStyle = i%2 ? '#82463410' : '#fff9df29';
      g.fillRect(Math.random()*1024,Math.random()*1024,Math.random()*7,2);
    }
  });
  tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
  tile.repeat.set(12,12);
  return tile;
}

// The facade maps carry fine detail. Anything with a recognizable silhouette is geometry.
function facade(id, floors) {
  const h = 174 * floors, trim = paints[id];
  return paint(512,h,g => {
    const rect = (c,x,y,w,d) => {g.fillStyle=c; g.fillRect(x,y,w,d);};
    rect(colors[id],0,0,512,h);
    for (let i=0; i<3600; i++) rect('#843f2610',Math.random()*512,Math.random()*h,4+Math.random()*10,2);
    for (let y=0;y<h;y+=22) for (const x of [0,512]) rect('#ffe5bc88',x,y,(x?-1:1)*(y%44?18:26),20);
    for (let row=0; row<floors-1; row++) {
      const top=row*174;
      rect('#6c35372b',0,top,512,13);
      for (const x of [86,256,426]) {
        const y=top+32;
        rect('#6c353738',x-62,y+4,143,120);
        rect(cream,x-41,y-5,82,117);
        for (const s of [-1,1]) {
          const left=x+(s<0?-73:43);
          rect(trim,left,y,30,106);
          for(let j=6;j<102;j+=9) {
            rect('#18363060',left+3,y+j,24,4);
            rect('#ffffff30',left+3,y+j+4,24,2);
          }
        }
        rect('#40313f',x-34,y,68,106);
        const glass=g.createLinearGradient(0,y,0,y+106);
        glass.addColorStop(0,'#1c344b'); glass.addColorStop(1,(id+row+x)%3?'#669199':'#ffc974');
        rect(glass,x-30,y+4,60,99);
        rect(cream,x-2,y,4,106); rect(cream,x-32,y+35,64,4);
        rect(cream,x-45,y-9,90,6);
      }
    }
    rect('#60333b4d',0,h-174,512,174);
    for(const x of [86,256,426]) {
      rect(cream,x-70,h-151,140,151);
      rect(iron,x-64,h-145,128,145);
      rect('#326071',x-58,h-138,116,124);
      rect('#f6b469',x-56,h-64,112,48);
      for(let i=0;i<5;i++) {
        const d=15+((id+i)*17)%33;
        rect(i%2?trim:cream,x-51+i*21,h-22-d,15,d);
      }
      rect(iron,x-3,h-140,6,137); rect(iron,x-58,h-100,116,6);
      rect(iron,x-58,h-25,116,7);
    }
    // Painted fascia below the projecting canopy.
    rect(trim,28,h-144,456,37);
    rect(cream,32,h-111,448,2);
    g.fillStyle=cream; g.font='900 29px Georgia'; g.textAlign='center';
    g.fillText('✦  '+shops[id]+'  ✦',256,h-116);
  });
}

// Collect repeated shapes with per-instance colours, one draw per shape per block.
class Block {
  constructor(parent) {
    this.root = new THREE.Group();
    parent.add(this.root);
    this.parts = new Map();
    this.temp = new THREE.Object3D();
  }
  put(shape,color,x,y,z,w,h,d,rx=0,ry=0,rz=0) {
    if (!this.parts.has(shape)) this.parts.set(shape, []);
    const o=this.temp;
    o.position.set(x,y,z); o.rotation.set(rx,ry,rz); o.scale.set(w,h,d); o.updateMatrix();
    this.parts.get(shape).push([o.matrix.clone(),new THREE.Color(color)]);
  }
  finish(shapes,material) {
    for(const [shape,parts] of this.parts) {
      const batch = new THREE.InstancedMesh(shapes[shape],material,parts.length);
      parts.forEach(([m,c],i)=>{ batch.setMatrixAt(i,m); batch.setColorAt(i,c); });
      batch.castShadow=batch.receiveShadow=true;
      this.root.add(batch);
    }
    this.parts.clear();
  }
}

function district(b,side,maps) {
  const put=b.put.bind(b);
  for(let i=0;i<8;i++) {
    const x=i*10-35, id=(i+3*side)%8, floors=[4,3,4,5,3,4,3,5][id], h=3.4*floors;
    put('box',colors[id],x,h/2,-4.01,10,h,8);
    const face=new THREE.Mesh(new THREE.PlaneGeometry(10,h),maps[id] ||= new THREE.MeshLambertMaterial({map:facade(id,floors)}));
    face.position.set(x,h/2,0); face.receiveShadow=true; b.root.add(face);
    for (let j=1;j<=floors;j++) {
      put('box',cream,x,j*3.4,0,10,.14,.35);
      if(j===floors) break;
      for (let k=-1;k<=1;k++) {
        const xx=x+k*3.33, y=j*3.4+.62;
        put('box',cream,xx,y,.13,1.96,.14,.42);
        if((j+k+i)%3!==0) continue;
        put('box','#b14d35',xx,y+.2,.27,1.5,.29,.4);
        for(let l=-2;l<=2;l++){
          put('leaf',l%2?'#32865a':'#67983e',xx+l*.3,y+.45,.33,.32,.23,.26);
          put('leaf',j%2?'#ff4468':'#ffce3c',xx+l*.3,y+.61,.48,.15,.135,.13);
        }
      }
    }
    put('box','#9e4935',x,h+.17,-3.9,10.06,.32,8.85);
    for (const s of [-1,1]) put('box','#cf603c',x,h+.81,-4+s*2.15,10.04,.21,4.6,s*.26);
    put('box',colors[id],x+2.7,h+1.4,-3,.74,2,.75);
    put('box','#904234',x+2.7,h+2.44,-3,1,.22,1);
    for(let k=-7;k<=7;k++){
      const c=k%2?cream:paints[id], xx=x+k*.6;
      put('box',c,xx,3.18,.92,.602,.1,1.95,.25);
      put('box',c,xx,2.85,1.85,.602,.22,.09);
      put('ball',c,xx,2.75,1.85,.3,.15,.05);
    }
    // Potted citrus trees with light-catching clumps, fruit and terracotta rims.
    const tx=x+4.8;
    put('pot','#bf5939',tx,.5,2.2,.92,1,.92);
    put('rod','#ef9061',tx,.95,2.2,1.01,.22,1.01);
    put('rod','#925536',tx,2.12,2.2,.22,2.7,.22);
    for(let k=0;k<8;k++){
      const a=k*tau/8;
      put('leaf',['#44834b','#72a943','#418854'][k%3],tx+Math.cos(a)*.96,3.8+(k%2)*.58,2.2+Math.sin(a),1.16,1.1,1.13);
      put('ball','#ff9724',tx+Math.cos(a)*1.97,3.73+(k%2)*.5,2.2+Math.sin(a)*1.98,.16,.17,.16);
    }
    put('leaf','#8cbd42',tx,4.94,2.2,1.49,1.09,1.48);
    if(i%2===0) cafe(put,x,2.65);
  }
  for(const x of [-19,0,19]){
    const z=x?10:12;
    put('rod',iron,x,2.48,z,.082,4.96,.082);
    put('pot',iron,x,.47,z,.16,.94,.16,Math.PI);
    for(const y of [.15,.89,4.43,4.91]) put('rod','#cc9537',x,y,z,.17,.1,.17);
    put('pot',iron,x,5,z,.38,.2,.38);
    put('pot','#fff0a0',x,5.48,z,.36,.78,.36);
    put('cone',iron,x,6.08,z,.59,.53,.59);
    put('ball','#ffbb49',x,6.4,z,.12,.19,.12);
    for (const s of [-1,1]) put('rod',iron,x+s*.3,5.47,z,.037,.81,.037,0,0,-s*.13);
  }
  // Strings of fiesta pennants sag between the lanterns.
  for(const s of [-1,1]) for(let i=0;i<22;i++){
    const u=(i+.5)/22, x=s*19*u, y=5.86-4.5*u*(1-u), z=12-2*u;
    const a=Math.atan(s*4.5*(2*u-1)/19);
    put('box',iron,x,y,z,.92,.035,.035,0,s*.105,a);
    put('flag',['#ff5260',cream,'#16ae9a','#ffbd27'][i%4],x,y-.35,z,.33,.68,.085,.12,0,Math.PI+a);
  }
}

function cafe(put,x,z) {
  put('rod',iron,x,1.39,z,.053,2.75,.053);
  put('rod',cream,x,1,z,.78,.099,.78);
  put('cone','#e54b44',x,2.77,z,1.58,.69,1.58);
  put('cone',cream,x,2.88,z,1.17,.52,1.17);
  put('cone','#e54b44',x,2.98,z,.78,.37,.78);
  put('ball','#ffc451',x,3.22,z,.1,.16,.1);
  for(const s of [-1,1]){
    put('box','#275963',x+s*1.07,.52,z,.58,.1,.57);
    put('box','#31757c',x+s*1.34,.87,z,.09,.7,.58,0,0,-s*.1);
    for(const j of [-1,1]) put('box',iron,x+s*1.1,.26,z+j*.22,.44,.52,.06);
    put('pot',cream,x+s*.43,1.16,z,.124,.23,.124);
  }
}

function fountain(scene) {
  new GLTFLoader().load('fontana.glb', ({scene:model})=>{
    model.traverse(o=>{
      if(!o.isMesh) return;
      o.material=new THREE.MeshLambertMaterial({vertexColors:true});
      o.castShadow=o.receiveShadow=true;
    });
    model.rotation.y=-.32;
    scene.add(model);
  });
  const water = new THREE.Mesh(new THREE.CircleGeometry(4.79,64),new THREE.MeshPhongMaterial({color:'#18baca', shininess:28}));
  water.rotation.x=-Math.PI/2; water.position.y=.963; water.receiveShadow=true; scene.add(water);
  const spray=new THREE.MeshBasicMaterial({color:'#b5ffff',transparent:true,opacity:.76,depthWrite:false});
  const path=new THREE.QuadraticBezierCurve3(new THREE.Vector3(1.95,3.57,0),new THREE.Vector3(3.75,4.05,0),new THREE.Vector3(4.19,.98,0));
  const jet=new THREE.InstancedMesh(new THREE.TubeGeometry(path,22,.046,6),spray,8);
  const rings=new THREE.InstancedMesh(new THREE.RingGeometry(.93,1,32),spray,16);
  const drops=new THREE.InstancedMesh(new THREE.SphereGeometry(1,6,4),spray,96);
  const o = new THREE.Object3D();
  for(let j=0;j<8;j++) {
    o.rotation.y=j*tau/8; o.updateMatrix(); jet.setMatrixAt(j,o.matrix);
  }
  scene.add(jet,rings,drops);
  rings.frustumCulled=drops.frustumCulled=false;
  return t=>{
    for(let j=0;j<8;j++){
      const a=j*tau/8, x=4.19*Math.cos(a), z=-4.19*Math.sin(a);
      for(let i=0;i<2;i++){
        const f=(t*1.15+j*.31+i*.5)%1;
        o.position.set(x,.98,z); o.rotation.set(-Math.PI/2,0,0); o.scale.setScalar(.07+f*.53);
        o.updateMatrix(); rings.setMatrixAt(j*2+i,o.matrix);
      }
      for(let i=0;i<12;i++){
        const f=(t*1.69+i*.39+j*.23)%1;
        o.position.set(x+Math.cos(i*8)*f*.54,.98+f*(1-f)*(i%3+.64),z+Math.sin(i*8)*f*.54);
        o.scale.setScalar(.021+.038*(1-f)); o.updateMatrix(); drops.setMatrixAt(j*12+i,o.matrix);
      }
    }
    rings.instanceMatrix.needsUpdate=drops.instanceMatrix.needsUpdate=true;
  };
}

// Soft contact at the feet keeps small characters grounded when they cross
// shadows or the sun map is downsampled on a phone.
function contacts(scene) {
  const tile=paint(64,64,g=>{
    const a=g.createRadialGradient(32,32,1,32,32,32);
    a.addColorStop(0,'#48203099'); a.addColorStop(.55,'#4820304a'); a.addColorStop(1,'#48203000');
    g.fillStyle=a; g.fillRect(0,0,64,64);
  });
  const geo=new THREE.PlaneGeometry(1,1);
  geo.rotateX(-Math.PI/2);
  const shadows=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({map:tile,transparent:true,depthWrite:false}),80);
  shadows.frustumCulled=false;
  scene.add(shadows);
  const o=new THREE.Object3D();
  return chars=>{
    shadows.count=0;
    for(const c of chars){
      if(!c.root.visible) continue;
      const {x,z}=c.root.position;
      o.position.set(x,.023,z);
      o.scale.set(c.height*.52,1,c.height*.34);
      o.rotation.y=c.root.rotation.y;
      o.updateMatrix();
      shadows.setMatrixAt(shadows.count++,o.matrix);
    }
    shadows.instanceMatrix.needsUpdate=true;
  };
}

function sky(scene) {
  const map=paint(2048,512,g=>{
    const tint=g.createLinearGradient(0,0,0,340);
    tint.addColorStop(0,'#2985eb'); tint.addColorStop(.5,'#59c5fa'); tint.addColorStop(.86,'#fff6d0');
    g.fillStyle=tint; g.fillRect(0,0,2048,512);
    for(let i=0;i<15;i++){
      const x=70+i*136,y=174+Math.sin(i*49)*32;
      for(let j=-2;j<3;j++){
        g.fillStyle='#fffbec';
        g.beginPath(); g.ellipse(x+j*17,y-5,24,7+17*Math.cos(j*.75),0,0,Math.PI*2); g.fill();
      }
    }
  });
  const dome=new THREE.Mesh(new THREE.SphereGeometry(195,48,32),new THREE.MeshBasicMaterial({side:THREE.BackSide,map,fog:false,depthWrite:false}));
  dome.renderOrder=-2;
  scene.add(dome);
}

export function buildWorld(scene, compact) {
  sky(scene);
  scene.background=new THREE.Color('#8ddcfa');
  scene.fog=new THREE.Fog('#ffe8ce',25,115);
  scene.add(new THREE.HemisphereLight('#fffaff','#e9c2c0',1.92));
  const sun=new THREE.DirectionalLight('#fff1dc',2.24);
  sun.position.set(33,62,25); sun.castShadow=true;
  const resolution=compact?1024:2048;
  sun.shadow.mapSize.set(resolution,resolution);
  Object.assign(sun.shadow.camera,{left:-52,right:52,top:52,bottom:-52,near:1,far:155});
  sun.shadow.bias=-.00032; sun.shadow.normalBias=.026;
  scene.add(sun);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(96,96),new THREE.MeshLambertMaterial({map:paving()}));
  ground.rotation.x=-Math.PI/2; ground.receiveShadow=true; scene.add(ground);
  // Inlaid stone rings break up the paving and mark the way back to the centre.
  for(const [r,w,c] of [[5.21,1.14,cream],[6.36,.15,'#b66b4c'],[6.55,.09,cream],[11,.14,cream],[11.16,.33,'#c18364'],[11.51,.14,cream],[27,.39,cream],[27.42,.15,'#be8269']]){
    const band=new THREE.Mesh(new THREE.RingGeometry(r,r+w,144),new THREE.MeshLambertMaterial({color:c}));
    band.rotation.x=-Math.PI/2; band.position.y=.012; band.receiveShadow=true; scene.add(band);
  }
  const shapes={box:new THREE.BoxGeometry(),ball:new THREE.SphereGeometry(1,8,6),leaf:new THREE.IcosahedronGeometry(1,0),
    rod:new THREE.CylinderGeometry(1,1,1,10),pot:new THREE.CylinderGeometry(1,.7,1,10),
    cone:new THREE.ConeGeometry(1,1,12),flag:new THREE.ConeGeometry(1,1,4)};
  const mat=new THREE.MeshLambertMaterial(), maps=[];
  for(let i=0;i<4;i++){
    const b=new Block(scene), a=i*Math.PI/2;
    b.root.position.set(-40*Math.sin(a),0,-40*Math.cos(a)); b.root.rotation.y=a;
    district(b,i,maps); b.finish(shapes,mat);
  }
  const water=fountain(scene), shadows=contacts(scene);
  return (time,chars)=>{ water(time); shadows(chars); };
}
