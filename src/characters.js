// Cartoon people. One body kit for everybody: smooth lathe-turned torsos, a neck, jointed arms
// (shoulder + elbow) and legs (hip + knee), a face with real eyes. Heroes and pedestrians only
// differ in the numbers. One Character draws one state object:
// { x, z, rot, walk, move, pose, hair, green, red, stain } - the same numbers the replay stores.
import * as THREE from 'three';

export const POSE = { NORMAL: 0, THUMBS: 1, FLEE: 2, CURSE: 3, SHOCK: 4, FART: 5, BURP: 6, SHART: 7, EAT: 8, TALK: 9, DAZED: 10, SELFIE: 11, CHASE: 12, MEASURE: 13, WRITE: 14, PUKE: 15, PHOTO: 16, JUDGE: 17, LAUGH: 18, SWOON: 19, WINDMILL: 20, PANIC: 21, BOW: 22 };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const matCache = new Map();
const toon = (c) => {
  const k = typeof c === 'string' ? c : '#' + c.getHexString();
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshLambertMaterial({ color: k }));
  return matCache.get(k);
};
const OUTLINE = new THREE.MeshBasicMaterial({ color: '#2b1d0e', side: THREE.BackSide });

// big = casts a shadow and gets a cartoon outline
function mesh(geo, mat, parent, x = 0, y = 0, z = 0, big = false) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  if (big) {
    m.castShadow = true;
    const o = new THREE.Mesh(geo, OUTLINE);
    o.scale.setScalar(1.037);
    m.add(o);
  }
  parent.add(m);
  return m;
}
function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
// Profile a whole muscle from its rounded joint to the next joint.
// Rings are bottom-to-top so both the normal and the winding face outwards.
function limb(parent, r1, r2, len, mat, cuff = false) {
  const lower = len===.4 || len===.25;
  const rings = cuff ? [[0,0],[r2,0],[r2*1.03,.028]] :
    [[0,-r2*.87],[r2*.67,-r2*.62],[r2*.96,-r2*.25],[r2,0]];
  rings.push([r2*1.04,len*.17],[(r1+r2)*.57,len*(lower ? .64 : .44)],
    [r1*1.05,len*.84],[r1,len],[r1*.84,len+r1*.51],[r1*.51,len+r1*.85],[0,len+r1]);
  const geo = new THREE.LatheGeometry(rings.map(([r,y])=>new THREE.Vector2(r,y-len)),12);
  const piece=mesh(geo,mat,parent);
  piece.castShadow=true;
  return piece;
}

// Swept, tapered locks. The centreline is curved and the tip curls clear of the face.
function lock(parent,material,x,y,z,length,width,bend) {
  const points=[[.02,1],[.3,.91],[.78,.74],[.99,.53],[1,.3],[.85,.08],[.48,-.035],[0,-.08]];
  const geo=new THREE.LatheGeometry(points.map(([r,h])=>new THREE.Vector2(r,-h)),9);
  const pos=geo.attributes.position;
  for(let i=0;i<pos.count;i++) {
    const f=-pos.getY(i);
    pos.setX(i,pos.getX(i)+bend*f*f);
    pos.setZ(i,pos.getZ(i)+(Math.sin(f*Math.PI)*.52-.75*f*f));
  }
  geo.computeVertexNormals();
  // Same ring profile can be bent in either direction.
  geo.userData.bend=bend;
  const piece=mesh(geo,material,parent,x,y,z);
  piece.scale.set(width,length,width);
  return piece;
}
// A body shape turned on a lathe from [radius, height] points, squashed front to back.
function lathe(parent, pts, mat, depth, y = 0) {
  const geo = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(Math.max(0.001, r), h)), 28);
  const m = mesh(geo, mat, parent, 0, y, 0, true);
  m.scale.z = depth;
  return m;
}
function stripeTexture(a, b) {
  const c = document.createElement('canvas');
  c.width = 8; c.height = 64;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? b : a; g.fillRect(0, i * 8, 8, 8); }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

let card;
function scoreCard() {
  if(card) return card;
  const c=document.createElement('canvas'); c.width=c.height=128;
  const g=c.getContext('2d'); g.fillStyle='#fffbda'; g.fillRect(0,0,128,128);
  g.fillStyle='#cd272d'; g.font='900 86px Arial'; g.textAlign='center'; g.fillText('10',64,95);
  card=new THREE.CanvasTexture(c); card.colorSpace=THREE.SRGBColorSpace;
  return card;
}

const SKINS = ['#f2c9a0', '#e0ac7e', '#c68a5e', '#8d5a3b', '#f5d6b8', '#a86b45'];
const SHIRTS = ['#e74c3c', '#3498db', '#1abc9c', '#9b59b6', '#f1c40f', '#e67e22', '#2ecc71', '#34495e', '#ff7eb6', '#ffffff'];
const PANTS = ['#2c3e50', '#34495e', '#7f8c8d', '#6d4c41', '#1e3a5f', '#c2b280'];
const SKIRTS = ['#e84393', '#6c5ce7', '#00b894', '#fdcb6e', '#d63031', '#0984e3', '#2d3436'];
const HAIRS = ['#2b1a10', '#5a3a1e', '#d9a441', '#a0522d', '#111', '#c0392b', '#e8d8b0'];
const DOWN = new THREE.Vector3(0, -1, 0);
const tmpV = new THREE.Vector3();
const skinTmp = new THREE.Color();
const GREEN = new THREE.Color('#7bd13a');
const RED = new THREE.Color('#ff3b2f');

// Torso outlines, [radius, height above the hip joint]. The bottom part (below `belt`) is trousers.
const BUILDS = {
  slim:   { pts: [[0.13, -0.1], [0.16, -0.06], [0.165, 0.04], [0.15, 0.2], [0.17, 0.36], [0.2, 0.5], [0.2, 0.57], [0.1, 0.63], [0, 0.64]], depth: 0.62, belt: 0.06, hip: 0.09, shoulder: 0.18, arm: 1 },
  normal: { pts: [[0.14, -0.1], [0.17, -0.06], [0.18, 0.04], [0.18, 0.2], [0.19, 0.36], [0.22, 0.5], [0.22, 0.57], [0.11, 0.64], [0, 0.65]], depth: 0.64, belt: 0.06, hip: 0.1, shoulder: 0.2, arm: 1.05 },
  chubby: { pts: [[0.16, -0.1], [0.2, -0.06], [0.23, 0.06], [0.25, 0.2], [0.24, 0.36], [0.23, 0.5], [0.22, 0.57], [0.11, 0.64], [0, 0.65]], depth: 0.75, belt: 0.06, hip: 0.11, shoulder: 0.2, arm: 1.2 },
  fat:    { pts: [[0.18, -0.1], [0.23, -0.06], [0.28, 0.06], [0.31, 0.2], [0.29, 0.38], [0.25, 0.5], [0.23, 0.57], [0.12, 0.64], [0, 0.65]], depth: 0.85, belt: 0.04, hip: 0.12, shoulder: 0.21, arm: 1.35, belly: 0.26 },
  woman:  { pts: [[0.15, -0.1], [0.19, -0.05], [0.19, 0.05], [0.13, 0.24], [0.16, 0.38], [0.17, 0.47], [0.17, 0.54], [0.09, 0.6], [0, 0.61]], depth: 0.66, belt: 0.08, hip: 0.1, shoulder: 0.16, arm: 0.9 },
  curvy:  { pts: [[0.17, -0.1], [0.22, -0.05], [0.22, 0.06], [0.16, 0.24], [0.19, 0.38], [0.19, 0.47], [0.18, 0.54], [0.09, 0.6], [0, 0.61]], depth: 0.72, belt: 0.08, hip: 0.11, shoulder: 0.17, arm: 1 },
  child:  { pts: [[0.14, -0.1], [0.17, -0.06], [0.18, 0.04], [0.18, 0.2], [0.18, 0.34], [0.19, 0.46], [0.19, 0.52], [0.1, 0.58], [0, 0.59]], depth: 0.7, belt: 0.06, hip: 0.1, shoulder: 0.17, arm: 1 },
  old:    { pts: [[0.13, -0.1], [0.16, -0.06], [0.17, 0.04], [0.18, 0.2], [0.18, 0.36], [0.19, 0.5], [0.18, 0.56], [0.1, 0.62], [0, 0.63]], depth: 0.66, belt: 0.06, hip: 0.09, shoulder: 0.17, arm: 0.95 },
};

// The four playable heroes. s = overall size; body parts are in "adult metres" before scaling.
export const HERO_LOOKS = {
  fat: { s: 1.0, build: 'fat', skin: '#f0b98f', top: '#fbfbf6', sleeves: 'none', bottom: 'shorts', pants: '#3b6fb6', shoes: '#6b3d1d',
    headR: 0.165, hair: 'ring', hairColor: '#3a2616', mustache: true, peek: true },
  man: { s: 1.0, build: 'normal', skin: '#e6b08a', top: '#2f6db5', sleeves: 'short', bottom: 'pants', pants: '#34495e', shoes: '#222',
    headR: 0.155, hair: 'short', hairColor: '#2b1a10', stubble: true, collar: '#ffffff' },
  boy: { s: 0.72, build: 'child', skin: '#f5d0ae', top: '#e74c3c', stripes: '#ffffff', sleeves: 'short', bottom: 'shorts', pants: '#d9a441', shoes: '#2980b9',
    headR: 0.2, hair: 'mop', hairColor: '#6b3d1d', freckles: true },
  old: { s: 0.94, build: 'old', skin: '#e8c0a0', top: '#8b6b4a', sleeves: 'long', bottom: 'pants', pants: '#8a8a8a', shoes: '#3a2616',
    headR: 0.155, hair: 'ring', hairColor: '#eeeeee', mustache: true, mustacheBig: true, flatCap: '#4d4d4d', glasses: true, cane: true, hunch: 0.35 },
};

export class Character {
  // kind: 'hero' (the player; variant = fat | man | boy | old) or 'man' | 'fan' | 'woman' (pedestrians).
  // 'gino' is the old name of the fat hero, still found in saved replays.
  constructor(kind, seed = 1, variant = 'fat') {
    if (kind === 'gino') { kind = 'hero'; variant = 'fat'; }
    this.kind = kind;
    this.variant = variant;
    this.seed = seed;
    this.root = new THREE.Group();
    const r = rng(seed * 7919 + 13);
    const pickC = (arr) => arr[(r() * arr.length) | 0];
    let look;
    if (kind === 'hero') look = HERO_LOOKS[variant] || HERO_LOOKS.fat;
    else if (kind === 'lady') {
      // the fancy lady: long dress, big hat, pearls, sunglasses and a selfie stick
      look = { s: 0.98, build: 'woman', skin: '#f5d6b8', top: '#8e1b4a', skirt: '#8e1b4a', sleeves: 'none', bottom: 'dress', pants: '#8e1b4a', shoes: '#111',
        headR: 0.148, hair: 'bun', hairColor: '#d9a441', hat: '#f5e6c8', hatBand: '#8e1b4a', pearls: true, shades: true, lips: true, selfie: true };
    } else if (kind === 'hazmat') {
      // nuclear team: white suit, yellow boots, gas mask, a Geiger counter or a clipboard
      look = { s: 1, build: 'chubby', skin: '#f2c9a0', top: '#f4f4f4', sleeves: 'long', bottom: 'pants', pants: '#f4f4f4', shoes: '#f1c40f',
        headR: 0.155, hair: 'hood', hairColor: '#f4f4f4', mask: true, tool: variant === 'writer' ? 'clipboard' : 'geiger' };
    } else if (kind === 'kid') {
      // school trip: small, big head, backpack; about half are girls
      const girl = r() < 0.5;
      this.girl = girl;
      look = { s: 0.64 + r() * 0.08, build: 'child', skin: pickC(SKINS), top: pickC(SHIRTS), sleeves: 'short', bottom: girl && r() < 0.6 ? 'skirt' : 'shorts',
        skirt: pickC(SKIRTS), pants: pickC(PANTS), shoes: pickC(['#e74c3c', '#2980b9', '#f1c40f', '#111']), headR: 0.19,
        hair: girl ? 'long' : pickC(['mop', 'short', 'cap']), hairLen: 0.12 + r() * 0.12, hairColor: pickC(HAIRS), cap: pickC(['#e74c3c', '#2980b9', '#27ae60']),
        backpack: pickC(['#e67e22', '#9b59b6', '#16a085', '#c0392b']) };
    } else if (kind === 'teacher') {
      look = { s: 0.97, build: 'woman', skin: pickC(SKINS), top: '#6c5ce7', sleeves: 'long', bottom: 'skirt', skirt: '#2d3436', pants: '#2d3436', shoes: '#111',
        headR: 0.148, hair: 'bun', hairColor: pickC(HAIRS), glasses: true, flag: '#f1c40f', lips: true };
    } else if (kind === 'stag') {
      // stag party: matching pink shirts; the groom-to-be (variant 'groom') wears a veil
      look = { s: 0.95 + r() * 0.1, build: r() < 0.5 ? 'normal' : 'chubby', skin: pickC(SKINS), top: '#ff4fa3', sleeves: 'short', bottom: 'pants', pants: pickC(PANTS),
        shoes: '#222', headR: 0.152, hair: pickC(['short', 'curly', 'short']), hairColor: pickC(HAIRS), veil: variant === 'groom' ? 'party' : null };
    } else if (kind === 'bride') {
      look = { s: 0.96, build: 'woman', skin: pickC(SKINS), top: '#ffffff', sleeves: 'none', bottom: 'dress', skirt: '#ffffff', pants: '#ffffff', shoes: '#ffffff',
        headR: 0.148, hair: 'bun', hairColor: pickC(HAIRS), veil: 'bride', bouquet: true, lips: true };
    } else if (kind === 'suit') {
      look = { s: 1.02, build: 'normal', skin: pickC(SKINS), top: '#1f1f1f', sleeves: 'long', bottom: 'pants', pants: '#1f1f1f', shoes: '#111', headR: 0.152,
        hair: 'short', hairColor: pickC(HAIRS), collar: '#ffffff', flower: true };
    } else if (kind === 'photog') {
      look = { s: 1, build: 'chubby', skin: pickC(SKINS), top: '#7f8c8d', sleeves: 'short', bottom: 'pants', pants: '#6d4c41', shoes: '#222', headR: 0.152,
        hair: 'cap', hairColor: pickC(HAIRS), cap: '#111', camera: true, beard: true };
    } else if (kind === 'woman') {
      const dress = r() < 0.35;
      look = { s: 0.92 + r() * 0.08, build: r() < 0.35 ? 'curvy' : 'woman', skin: pickC(SKINS), top: pickC(SHIRTS), sleeves: r() < 0.5 ? 'short' : 'none',
        bottom: dress ? 'dress' : r() < 0.7 ? 'skirt' : 'pants', skirt: pickC(SKIRTS), pants: pickC(PANTS), shoes: pickC(['#c0392b', '#111', '#8e44ad', '#f5f5f5']),
        headR: 0.148, hair: 'long', hairColor: pickC(HAIRS), hairLen: 0.22 + r() * 0.3, lips: true };
      if (dress) look.top = look.skirt;
    } else {
      const b = r();
      look = { s: 0.95 + r() * 0.1, build: b < 0.3 ? 'slim' : b < 0.8 ? 'normal' : 'chubby', skin: pickC(SKINS), top: pickC(SHIRTS),
        sleeves: r() < 0.6 ? 'short' : 'long', bottom: r() < 0.85 ? 'pants' : 'shorts', pants: pickC(PANTS), shoes: pickC(['#222', '#6b3d1d', '#f5f5f5']),
        headR: 0.152, hair: kind === 'fan' ? 'cap' : pickC(['short', 'short', 'curly', 'ring', 'short']), hairColor: pickC(HAIRS),
        cap: pickC(['#e74c3c', '#2980b9', '#27ae60', '#111', '#f39c12']), shades: kind !== 'fan' && r() < 0.25, beard: r() < 0.2 };
    }
    if (kind === 'woman' && seed % 4 === 0) look.glasses = true;
    if (kind === 'man' && seed % 5 === 0) look.mustache = true;
    this.skin = new THREE.Color(look.skin);
    this.headMat = new THREE.MeshLambertMaterial({ color: this.skin.clone() });
    this.build(look, r);
  }

  build(L, r) {
    const R = this.root;
    const B = BUILDS[L.build];
    const skin = toon(this.skin), top = L.stripes ? new THREE.MeshLambertMaterial({ map: stripeTexture(L.top, L.stripes) }) : toon(L.top);
    const pants = toon(L.pants), shoes = toon(L.shoes), hairM = toon(L.hairColor);
    const hipY = L.build === 'child' ? .74 : B.belly ? .775 : .845;
    this.hipY = hipY;
    this.hunch = L.hunch || 0;
    this.hip = group(R, 0, hipY, 0);
    const torso = (this.torso = group(this.hip));

    // ---- legs: thigh + knee + shin + shoe
    const bareLegs = L.bottom !== 'pants';
    const makeLeg = (side) => {
      const hipJ = group(R, side * B.hip*1.09, hipY, 0);
      hipJ.scale.y = hipY / .937;
      hipJ.scale.x = hipJ.scale.z = L.bottom === 'pants' ? 1.2 : 1.09;
      const thighM = L.bottom === 'pants' ? pants : skin;
      limb(hipJ, 0.085 * B.arm, 0.066, 0.44, thighM);
      if (L.bottom === 'shorts') {
        limb(hipJ,.097*B.arm,.092*B.arm,.33,pants,true);
        const cuff=mesh(new THREE.CylinderGeometry(.098*B.arm,.097*B.arm,.042,14),toon(new THREE.Color(L.pants).lerp(new THREE.Color('#ffe3bd'),.21)),hipJ,0,-.309,0);
        cuff.scale.z=1.04;
      }
      const knee = group(hipJ, 0, -0.44, 0);
      limb(knee,.067,bareLegs ? .048 : .065,.4,bareLegs?skin:pants);
      if(!bareLegs) mesh(new THREE.CylinderGeometry(.072,.078,.049,12),pants,knee,0,-.35,0);
      const shoe = mesh(new THREE.CapsuleGeometry(0.055, 0.12, 4, 8), shoes, knee, 0, -0.43, 0.05, true);
      shoe.rotation.x = Math.PI / 2;
      shoe.scale.set(1.52,1.32,1.18);
      for (let j=0;j<2;j++) {
        const lace=mesh(new THREE.BoxGeometry(.091,.011,.021),toon('#f6d29e'),knee,0,-.371+j*.005,.087+j*.038);
        lace.rotation.y=(j-.5)*.68;
      }
      const sole = mesh(new THREE.CapsuleGeometry(.071,.136,3,10), toon('#3a2a36'), knee, 0,-.465,.05);
      sole.rotation.x = Math.PI/2;
      sole.scale.set(1.19,1.12,.33);
      if (bareLegs && L.bottom === 'shorts') {
        mesh(new THREE.CylinderGeometry(.062,.056,.16,10),toon('#fff8e4'),knee,0,-.305,0);
        mesh(new THREE.CylinderGeometry(.064,.064,.026,10),pants,knee,0,-.246,0);
      }
      return { hipJ, knee };
    };
    ({ hipJ: this.legL, knee: this.kneeL } = makeLeg(1));
    ({ hipJ: this.legR, knee: this.kneeR } = makeLeg(-1));

    // ---- torso: trousers below the belt, top above
    const pts = B.pts;
    const low = pts.filter(([, h]) => h <= B.belt + 0.001);
    const cut = pts.find(([, h]) => h > B.belt);
    const beltR = low.at(-1)[0] + (cut[0] - low.at(-1)[0]) * ((B.belt - low.at(-1)[1]) / (cut[1] - low.at(-1)[1]));
    const dressy = L.bottom === 'dress';
    lathe(torso, [[0, -0.11], ...low, [beltR, B.belt]], dressy ? toon(L.skirt) : L.bottom === 'skirt' ? toon(L.skirt) : pants, B.depth);
    const upper = [[beltR, B.belt], ...pts.filter(([, h]) => h > B.belt)];
    // sleeveless / arm holes: the top stops below the shoulders, skin shows
    if (B.belly) {
      // One asymmetric shirt silhouette from hem to shoulders. Keep the underbelly
      // behind the rolled hem, without intersecting the front of the shirt.
      const profile = [[.01,-.012],[.269,.013],[.319,.072],[.358,.162],[.365,.254],[.344,.36],[.312,.45],[.284,.535],[.212,.592],[.135,.623],[0,.64]];
      const geo=new THREE.LatheGeometry(profile.map(p=>new THREE.Vector2(...p)),40);
      const positions=geo.attributes.position;
      for(let i=0;i<positions.count;i++){
        const y=positions.getY(i);
        const z=positions.getZ(i);
        const front=Math.max(0,z);
        const sweep=Math.max(0,1-y/.48);
        positions.setZ(i,z*.84+front*(.34+sweep*.21));
        positions.setY(i,y+front*sweep*.165);
      }
      geo.computeVertexNormals();
      this.body=mesh(geo,top,torso,0,0,0,true);
      this.belly=this.body;
      this.bellyScale=[1,1,1];
      mesh(new THREE.SphereGeometry(.206,24,16),skin,torso,0,.079,.173).scale.set(1.13,.77,1.08);
      mesh(new THREE.SphereGeometry(.016,12,8),toon('#b16a4d'),torso,0,.024,.38).scale.y=.58;
      for(const [x,y,z,r] of [[.095,.291,.438,.038],[.054,.241,.46,.018],[.15,.282,.41,.012]]) {
        const spot=mesh(new THREE.SphereGeometry(r,12,8),toon('#d73a24'),this.body,x,y,z);
        spot.scale.set(1,.83,.43); spot.rotation.y=x*3;
      }
    } else {
      this.body=lathe(torso,upper,top,B.depth);
    }
    if (L.collar) {
      const c = mesh(new THREE.TorusGeometry(0.075, 0.02, 6, 16), toon(L.collar), torso, 0, 0.635, 0);
      c.rotation.x = Math.PI / 2;
    }
    if (L.bottom === 'skirt' || dressy) {
      const skirtTop = pts.find(([, h]) => h >= 0.05)[0] * 1.02;
      const sk = new THREE.CylinderGeometry(skirtTop, skirtTop * 1.5, 0.5, 20, 1, true);
      sk.translate(0, -0.2, 0);
      const skirt = mesh(sk, toon(L.skirt), torso, 0, 0.06, 0, true);
      const hem=mesh(new THREE.CylinderGeometry(skirtTop*1.47,skirtTop*1.52,.038,20),toon('#ffdf9a'),torso,0,-.367,0);
      hem.scale.z=B.depth+.31;
      const sash=mesh(new THREE.CylinderGeometry(skirtTop*.975,skirtTop*1.029,.056,20),toon('#52243f'),torso,0,.112,0);
      sash.scale.z=B.depth+.15;
      skirt.material.side = THREE.DoubleSide;
      skirt.scale.z = B.depth + .31;
      this.skirted = true;
    }
    // butt, and the shart stain that nobody wants to see
    const hipR = pts.find(([, h]) => h >= 0)[0];
    const buttZ = hipR * B.depth;
    for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(hipR * 0.55, 12, 10), dressy || L.bottom === 'skirt' ? toon(L.skirt) : pants, torso, sx * hipR * 0.42, 0.0, -buttZ * 0.72);
    this.stainMesh = mesh(new THREE.SphereGeometry(hipR * 0.7, 14, 10), toon('#6b4217'), torso, 0, -0.02, -buttZ - 0.01);
    this.stainMesh.scale.set(1.2, 0.9, 0.3);
    this.stainMesh.visible = false;

    if (L.bottom === 'pants' || L.bottom === 'shorts') {
      const belt = mesh(new THREE.CylinderGeometry(beltR+.012,beltR+.006,.046,24),toon('#643433'),torso,0,B.belt,0);
      belt.scale.z=B.depth;
      mesh(new THREE.BoxGeometry(.091,.059,.022),toon('#ffc650'),torso,0,B.belt,beltR*B.depth);
    }
    if (this.kind==='woman' || this.kind==='fan' || this.kind==='man') {
      // Contrast collars, buttons and bow ties.
      const accent=toon(this.seed%2?'#fff5ce':'#253151');
      const neck=pts.at(-2)[1];
      const neckband=mesh(new THREE.TorusGeometry(.09,.022,6,16),accent,torso,0,neck-.018,0);
      neckband.rotation.x=1.42;
      const front=pts.find(([,h])=>h>=.45)[0]*B.depth;
      if (this.kind==='woman') {
        for(const s of [-1,1]) {
          const tie=mesh(new THREE.SphereGeometry(.041,10,7),accent,torso,s*.042,neck-.099,front+.012);
          tie.scale.set(1.37,.79,.69);
          tie.rotation.z=s*.29;
        }
      } else {
        for(let i=0;i<3;i++) mesh(new THREE.SphereGeometry(.014,6,5),accent,torso,0,neck-.095-i*.057,front+.005-i*.006);
      }
    }
    if (this.kind === 'hero') {
      const red=toon('#da2d36');
      if (L.build==='fat') {
        // Knotted neckerchief, tail and a patch pocket visible in the chase camera.
        mesh(new THREE.TorusGeometry(.124,.046,8,24),red,torso,0,.61,0).rotation.x=1.38;
        mesh(new THREE.SphereGeometry(.062,12,8),red,torso,-.07,.59,-.14);
        for(const s of [-1,1]) {
          const tail=mesh(new THREE.ConeGeometry(.062,.222,5),red,torso,-.07+s*.07,.491,-.263);
          tail.rotation.set(.58,0,s*.53);
        }
        const patch=mesh(new THREE.BoxGeometry(.155,.118,.016),toon('#2a5495'),torso,.126,-.019,-.315);
        patch.rotation.y=-.28;
        mesh(new THREE.BoxGeometry(.15,.012,.02),toon('#ffcc7b'),patch,0,.037,0);
        mesh(new THREE.SphereGeometry(.016,8,6),toon('#ffe081'),patch,0,.013,-.012);
        // A tricolour patch stitched to the centre of the vest.
        const patchBack=mesh(new THREE.BoxGeometry(.196,.123,.012),toon('#30455a'),this.body,0,.303,-.304);
        for (let j=-1;j<=1;j++) mesh(new THREE.BoxGeometry(.055,.094,.014),toon(['#d73343','#fffaf0','#168057'][j+1]),patchBack,j*.055,0,-.008);
      } else if (L.build==='old') {
        for(const s of [-1,1]) {
          mesh(new THREE.SphereGeometry(.045,10,8),red,torso,s*.043,.553,.129).scale.set(1,.8,.58);
          mesh(new THREE.BoxGeometry(.043,.49,.032),toon('#5b3830'),torso,s*.092,.31,-.1).rotation.z=-s*.12;
        }
      } else if (L.build==='normal') {
        for(const s of [-1,1]) mesh(new THREE.BoxGeometry(.087,.12,.028),toon('#fff9dc'),torso,s*.065,.56,.117).rotation.z=-s*.55;
        for(let i=0;i<3;i++) mesh(new THREE.SphereGeometry(.014,8,6),toon('#fff9dc'),torso,0,.48-i*.058,.135-i*.006);
      }
    }

    // ---- arms: shoulder + elbow
    const shY = pts.at(-3)[1] - 0.047;
    const makeArm = (side) => {
      const sh = group(torso, side * (B.shoulder + (B.belly ? .067 : .03)), shY, 0);
      const upperM = L.sleeves === 'none' ? skin : top;
      limb(sh, 0.073 * B.arm, 0.055 * B.arm, 0.28, L.sleeves === 'short' || L.sleeves === 'long' ? top : upperM);
      const elbow = group(sh, 0, -0.28, 0);
      limb(elbow, 0.058 * B.arm, 0.043 * B.arm, 0.25, L.sleeves === 'long' ? top : skin);
      const hand=group(elbow,0,-.282,.013);
      hand.scale.setScalar(B.arm);
      mesh(new THREE.SphereGeometry(.063,12,10),skin,hand).scale.set(.9,1.13,1.11);
      for (let j=0;j<3;j++) {
        const knuckle=mesh(new THREE.SphereGeometry(.028,9,6),skin,hand,-side*.015,-.051+.008*Math.abs(j-1),(j-1)*.036);
        knuckle.scale.set(1.49,1,.95);
      }
      const thumb=mesh(new THREE.SphereGeometry(.032,10,7),skin,hand,-side*.036,.005,.052);
      thumb.scale.set(1,1.49,.95);
      thumb.rotation.x=.64;
      if (L.sleeves === 'short') mesh(new THREE.CylinderGeometry(.062*B.arm,.06*B.arm,.036,10),toon('#fff4cf'),sh,0,-.196,0);
      return { sh, elbow };
    };
    ({ sh: this.armL, elbow: this.elbowL } = makeArm(1));
    ({ sh: this.armR, elbow: this.elbowR } = makeArm(-1));
    if (L.flag) {
      // tour flag on a stick, so the class can follow the teacher
      const st = new THREE.CylinderGeometry(0.012, 0.012, 0.9, 6);
      st.translate(0, -0.45, 0);
      mesh(st, toon('#555'), this.elbowR, 0, -0.29, 0.02, true);
      const fl = mesh(new THREE.BoxGeometry(0.01, 0.2, 0.3), toon(L.flag), this.elbowR, 0, -1.1, 0.17, true);
      void fl;
      this.flag = true;
    }
    if (L.backpack) mesh(new THREE.BoxGeometry(0.26, 0.3, 0.12), toon(L.backpack), torso, 0, 0.32, -pts.find(([, h]) => h >= 0.3)[0] * B.depth - 0.05, true);
    if (L.bouquet) {
      for (let k = 0; k < 5; k++) mesh(new THREE.SphereGeometry(0.045, 8, 6), toon(['#ff7eb6', '#ffffff', '#f1c40f', '#e84393', '#ffffff'][k]), this.elbowL, Math.cos(k * 1.3) * 0.05, -0.36 - (k % 2) * 0.03, 0.06 + Math.sin(k * 1.3) * 0.05);
    }
    if (L.camera) {
      const cam = mesh(new THREE.BoxGeometry(0.18, 0.12, 0.1), toon('#111'), this.elbowR, 0.06, -0.3, 0.08, true);
      const lens = mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.1, 12), toon('#333'), cam, 0, 0, 0.09);
      lens.rotation.x = Math.PI / 2;
    }
    if (L.flower) mesh(new THREE.SphereGeometry(0.03, 8, 6), toon('#e84393'), torso, 0.1, 0.52, pts.find(([, h]) => h >= 0.5)[0] * B.depth + 0.01);
    if (L.selfie) {
      // selfie stick with a phone on the end
      const st = new THREE.CylinderGeometry(0.012, 0.012, 0.85, 6);
      st.translate(0, -0.42, 0);
      mesh(st, toon('#222'), this.elbowR, 0, -0.29, 0.02, true);
      mesh(new THREE.BoxGeometry(0.08, 0.15, 0.015), toon('#111'), this.elbowR, 0, -1.16, 0.03, true);
      this.selfie = true;
    }
    if (L.tool === 'geiger') {
      mesh(new THREE.BoxGeometry(0.12, 0.08, 0.18), toon('#f1c40f'), this.elbowR, 0, -0.33, 0.06, true);
      const wand = new THREE.CylinderGeometry(0.015, 0.02, 0.28, 6);
      wand.rotateX(Math.PI / 2);
      mesh(wand, toon('#333'), this.elbowR, 0, -0.33, 0.28);
    } else if (L.tool === 'clipboard') {
      const cb = mesh(new THREE.BoxGeometry(0.22, 0.3, 0.02), toon('#8b5a2b'), this.elbowL, 0, -0.3, 0.1, true);
      cb.rotation.x = -0.9;
      const paper = mesh(new THREE.BoxGeometry(0.18, 0.24, 0.005), toon('#ffffff'), cb, 0, 0, 0.013);
      void paper;
    }
    if (L.cane) {
      const wood = toon('#5a3a1e');
      const c = new THREE.CylinderGeometry(0.015, 0.015, 0.78, 6);
      c.translate(0, -0.39, 0);
      mesh(c, wood, this.elbowR, 0, -0.29, 0.06, true);
      const handle = mesh(new THREE.TorusGeometry(0.04, 0.014, 6, 12, Math.PI), wood, this.elbowR, 0, -0.27, 0.1);
      handle.rotation.y = Math.PI / 2;
    }

    // ---- neck + head
    const neckY = pts.at(-2)[1];
    mesh(new THREE.CylinderGeometry(0.05, 0.058, 0.1, 10), skin, torso, 0, neckY + 0.02, 0);
    const hr = L.headR * (this.kind === 'hero' ? 1.58 : 1.49);
    const head = (this.head = group(torso, 0, neckY + .026, 0));
    const hy = hr * 0.95;       // head centre above the neck
    this.headMesh = mesh(new THREE.SphereGeometry(hr, 24, 18), this.headMat, head, 0, hy, 0, true);
    this.headMesh.scale.set(.97,1.06,1);
    // Fuller jowls, a softer jaw, and a slight point at the chin.
    const headPos=this.headMesh.geometry.attributes.position;
    for(let i=0;i<headPos.count;i++){
      const y=headPos.getY(i)/hr;
      const fullness=(B.belly ? .16 : L.lips ? .065 : .105)*Math.exp(-((y+.39)**2)/.17);
      headPos.setX(i,headPos.getX(i)*(1+fullness));
      headPos.setZ(i,headPos.getZ(i)+hr*.077*Math.max(0,-y));
    }
    this.headMesh.geometry.computeVertexNormals();
    this.headMesh.geometry.userData.sculpt=L.build;
    this.headMesh.geometry.userData.radius=hr;
    const eyeY = hy + hr * .12, eyeX = hr * .34, faceZ = hr * .88;
    this.eyes = [];
    this.hr = hr;
    for (const sx of [-1, 1]) {
      const socket=group(head,sx*eyeX,eyeY,faceZ);
      const white=mesh(new THREE.SphereGeometry(hr*.285,14,10),toon('#fffdf3'),socket);
      white.scale.set(.93,1.18,.69);
      const pupil=mesh(new THREE.SphereGeometry(hr*.145,12,8),toon('#271c30'),socket,-sx*hr*.034,0,hr*.17);
      pupil.scale.set(.83,1.17,.54);
      mesh(new THREE.SphereGeometry(hr*.052,8,6),toon('#ffffff'),socket,hr*.009,hr*.083,hr*.233);
      mesh(new THREE.SphereGeometry(hr*.233,10,8),this.headMat,head,sx*hr*.93,hy,0);
      mesh(new THREE.SphereGeometry(hr*.126,8,6),toon('#d57c6c'),head,sx*hr*.99,hy,hr*.143);
      const brow=mesh(new THREE.CapsuleGeometry(hr*.06,hr*.36,3,6),hairM,head,sx*eyeX,eyeY+hr*.37,faceZ+.035*hr);
      this.eyes.push({socket,brow,sx});
      if(L.lips) mesh(new THREE.SphereGeometry(hr*.074,8,6),toon('#ffbd32'),head,sx*hr,hy-hr*.224,hr*.12);
      if(!L.mask) mesh(new THREE.SphereGeometry(hr*.183,12,8),this.headMat,head,sx*hr*.46,hy-hr*.27,hr*.74).scale.set(1.48,1,.78);
      if (L.glasses) {
        const gl = mesh(new THREE.TorusGeometry(hr * 0.333, hr * 0.041, 6, 16), toon('#222'), head, sx * eyeX, eyeY, faceZ + hr * 0.22);
        void gl;
      }
      if (L.lips && !L.shades) {
        for(let j=0;j<2;j++) {
          const lash=mesh(new THREE.CapsuleGeometry(.016*hr,.13*hr,3,5),toon('#412139'),socket,sx*hr*(.21+j*.056),hr*(.244-j*.069),hr*.08);
          lash.rotation.z=-sx*(.65+j*.37);
        }
      }
      if (L.freckles) for (let k = 0; k < 3; k++) mesh(new THREE.SphereGeometry(hr * 0.038, 6, 4), toon('#c0703f'), head, sx * (hr * 0.38 + k * hr * 0.07), eyeY - hr * .38 - (k % 2) * hr * .056, faceZ + hr * .05);
    }
    if (L.shades) {
      for (const s of [-1,1]) {
        mesh(new THREE.SphereGeometry(hr*.35,12,8),toon('#281f37'),head,s*eyeX,eyeY,hr*1.11).scale.set(1.14,.91,.39);
        mesh(new THREE.BoxGeometry(hr*.19,hr*.047,hr*.012),toon('#70d3e2'),head,s*eyeX,eyeY+.09*hr,hr*1.246).rotation.z=.62;
      }
    }
    mesh(new THREE.SphereGeometry(hr * (L.mustache ? .276 : .21), 14, 10), this.kind === 'hero' && L.build === 'fat' ? toon('#e8907a') : this.headMat, head, 0, hy - hr * 0.1, hr * 0.98).scale.set(1, 1, 1.2); // nose
    this.mouth = mesh(new THREE.SphereGeometry(hr * 0.2, 12, 8), toon(L.lips ? '#b03a48' : '#5a1a1a'), head, 0, hy - hr * .525, hr * .922);
    this.mouth.scale.set(1.2,.3,.4);
    this.teeth=mesh(new THREE.SphereGeometry(hr*.137,12,8),toon('#fffae8'),this.mouth,0,hr*.064,hr*.163);
    this.teeth.scale.set(1,.36,.33);
    this.tongue=mesh(new THREE.SphereGeometry(hr*.104,10,8),toon('#ff7e83'),this.mouth,0,-hr*.107,hr*.14);
    this.tongue.scale.set(1,.57,.45);
    if (L.mustache) {
      for(const s of [-1,1]){
        const tuft=mesh(new THREE.SphereGeometry(hr*.193,16,10),hairM,head,s*hr*.29,hy-hr*.317,hr*.968);
        tuft.scale.x=L.mustacheBig ? 2.4 : 1.9;
        tuft.rotation.z=-s*.32;
        mesh(new THREE.SphereGeometry(hr*.085,10,8),hairM,head,s*hr*.58,hy-hr*.36,hr*.957).scale.y=1.28;
      }
    }
    if (L.stubble || L.beard) {
      const st = mesh(new THREE.SphereGeometry(hr * 1.02, 18, 10, 0, Math.PI * 2, Math.PI * 0.6, Math.PI * 0.32), toon(L.beard ? L.hairColor : '#6b5646'), head, 0, hy, 0.005);
      st.scale.set(1.068,1.083,1.052);
      if (!L.beard) { st.material = st.material.clone(); st.material.transparent = true; st.material.opacity = 0.4; }
    }
    // hair
    const cap = (from, to, scale = 1.07) => {
      const m = mesh(new THREE.SphereGeometry(hr * scale, 20, 12, 0, Math.PI * 2, from, to), hairM, head, 0, hy, -hr * 0.03, true);
      m.scale.set(0.95, 1.06, 1);
      return m;
    };
    switch (L.hair) {
      case 'ring': {
        // bald on top, a ring of hair around the back
        const ring = mesh(new THREE.TorusGeometry(hr * 0.88, hr * 0.17, 8, 20, Math.PI), hairM, head, 0, hy - hr * 0.05, -hr * 0.05);
        ring.rotation.set(Math.PI / 2, 0, Math.PI);
        for(let k=0;k<11;k++) {
          const a=k*Math.PI/10;
          const tuft=mesh(new THREE.SphereGeometry(hr*.22,10,8),hairM,head,hr*.91*Math.cos(a),hy,-hr*.91*Math.sin(a));
          tuft.scale.y=1.15+.24*Math.cos(k*3);
        }
        if(L.peek) for(let j=0;j<3;j++){
          const tuft=mesh(new THREE.TorusGeometry(hr*(.22+j*.04),hr*.027,6,12,2.52),hairM,head,hr*(j*.09-.2),hy+hr*.941,-hr*j*.12);
          tuft.rotation.z=-.42;
        }
        break;
      }
      case 'short':
        cap(0,Math.PI*.395);
        mesh(new THREE.SphereGeometry(hr*.36,14,8),hairM,head,-.16*hr,hy+hr*.831,hr*.546).scale.set(1.81,1,1);
        if(L.stubble) {
          for (let j=0;j<4;j++) {
            const wave=mesh(new THREE.SphereGeometry(hr*.244,14,9),hairM,head,hr*(j*.246-.38),hr*(1.97-j*.04),hr*.476);
            wave.scale.set(.93,1.72,1.43); wave.rotation.z=-.81;
          }
          for(const s of [-1,1]) mesh(new THREE.SphereGeometry(hr*.155,12,8),hairM,head,hr*.87*s,hy+hr*.32,hr*.22).scale.y=2.27;
        }
        break;
      case 'curly':
        cap(0, Math.PI * 0.38);
        for (let k = 0; k < 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          mesh(new THREE.SphereGeometry(hr * 0.24, 8, 6), hairM, head, Math.sin(a) * hr * 0.62, hy + hr * 0.72, Math.cos(a) * hr * 0.62 - hr * 0.05);
        }
        break;
      case 'mop':
        cap(0, Math.PI * .36, 1.1);
        for(let j=-2;j<=2;j++){
          const fringe=lock(head,hairM,hr*j*.29,hy+hr*.91,hr*.615,hr*(.38+.14*Math.cos(j*3)),hr*.24,-.77);
          fringe.rotation.x=-.58;
          const tuft=lock(head,hairM,hr*j*.206,hy+hr*.93,hr*.16,hr*(.29+.078*Math.sin(j*4)),hr*.261,-.59);
          tuft.rotation.z=2.72-j*.21;
        }
        break;
      case 'cap': {
        cap(0, Math.PI * 0.42);
        // backwards cap: the universal sign of a man who appreciates a good fart
        this.baseballCap = group(head);
        const cm = toon(L.cap);
        mesh(new THREE.SphereGeometry(hr * 1.1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.42), cm, this.baseballCap, 0, hy + hr * 0.05, 0, true);
        const bill = mesh(new THREE.BoxGeometry(hr * 1.2, hr * 0.1, hr * 0.9), cm, this.baseballCap, 0, hy + hr * 0.45, -hr * 1.2);
        bill.rotation.x = -0.2;
        mesh(new THREE.SphereGeometry(hr*.115,10,7),cm,this.baseballCap,0,hy+hr*1.14,0);
        const band=mesh(new THREE.TorusGeometry(hr*1.03,hr*.052,6,20),toon('#fff5d5'),this.baseballCap,0,hy+hr*.38,0);
        band.rotation.x=Math.PI/2;
        mesh(new THREE.BoxGeometry(hr*.59,hr*.168,hr*.078),cm,this.baseballCap,0,hy+hr*.39,hr*1.024);
        break;
      }
      case 'bun':
        cap(0, Math.PI * .38, 1.06);
        mesh(new THREE.SphereGeometry(hr * 0.4, 12, 10), hairM, head, 0, hy + hr * 0.45, -hr * 0.85, true);
        break;
      case 'hood': {
        // hazmat hood: covers the whole head, only the mask shows
        const hood = mesh(new THREE.SphereGeometry(hr * 1.18, 20, 14), hairM, head, 0, hy, -hr * 0.02, true);
        hood.scale.set(1, 1.1, 1);
        break;
      }
      case 'long': {
        cap(0, Math.PI * .37, 1.08);
        for(const s of [-1,1]){
          const lock=mesh(new THREE.SphereGeometry(hr*.35,12,8),hairM,head,s*hr*.53,hy+hr*.68,hr*.49);
          lock.scale.set(1.59,1,.93); lock.rotation.z=-s*.51;
        }
        // hair strands: neat when calm, blown wild after a close blast
        this.strands = [];
        const n = 13, len = L.hairLen;
        const highlight=toon(new THREE.Color(L.hairColor).lerp(new THREE.Color('#ffbb7a'),.105));
        for (let i = 0; i < n; i++) {
          const a = Math.PI * 0.38 + (i / (n - 1)) * Math.PI * 1.24; // sides and back, not over the face
          const piv = group(head, Math.sin(a) * hr * 0.75, hy + hr * 0.55, Math.cos(a) * hr * 0.75 - hr * 0.05);
          const bend=(i%2 ? -.91 : .95);
          const strand=lock(piv,i%4===0 ? highlight : hairM,0,0,0,
            (len+.09)*(1+Math.sin(i*7)*.14),hr*.349,bend);
          strand.rotation.y=a;
          const neat = new THREE.Vector3(Math.sin(a) * 0.3, -1, Math.cos(a) * 0.3 - 0.1).normalize();
          const wild = new THREE.Vector3(Math.sin(a) * (0.55 + r()), 0.62 + r() * 1.5, Math.cos(a) * (0.62 + r()) + (r() - 0.5)).normalize();
          this.strands.push({ piv, neat, wild, wob: r() * 6 });
        }
        break;
      }
    }
    if (L.veil) {
      // a veil hanging from the back of the head; the bride's one flies up in a blast
      this.veil = group(head, 0, hy + hr * 0.7, -hr * 0.4);
      const big = L.veil === 'bride';
      const vm = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.75, side: THREE.DoubleSide });
      const vg = new THREE.ConeGeometry(big ? hr * 1.8 : hr * 1.2, big ? 0.9 : 0.5, 16, 1, true);
      vg.translate(0, -(big ? 0.45 : 0.25), 0);
      const v = new THREE.Mesh(vg, vm);
      v.rotation.x = 0.25;
      this.veil.add(v);
      mesh(new THREE.TorusGeometry(hr * 0.5, hr * 0.06, 6, 16), toon(big ? '#ffffff' : '#ff4fa3'), this.veil, 0, 0.02, 0).rotation.x = Math.PI / 2;
    }
    if (L.hat) {
      const hm = toon(L.hat);
      const brim = mesh(new THREE.CylinderGeometry(hr * 2.3, hr * 2.3, hr * 0.06, 28), hm, head, 0, hy + hr * 0.62, 0, true);
      brim.rotation.x = -0.1;
      mesh(new THREE.CylinderGeometry(hr * 0.95, hr * 1.02, hr * 0.55, 22), hm, head, 0, hy + hr * 0.9, -hr * 0.05, true);
      mesh(new THREE.CylinderGeometry(hr * 1.03, hr * 1.03, hr * 0.14, 22), toon(L.hatBand), head, 0, hy + hr * 0.72, -hr * 0.05);
    }
    if (L.pearls) {
      for (let k = 0; k < 14; k++) {
        const a = (k / 14) * Math.PI * 2;
        mesh(new THREE.SphereGeometry(0.014, 6, 4), toon('#fffaf0'), torso, Math.sin(a) * 0.075, neckY - 0.01 - Math.max(0, Math.cos(a)) * 0.04, Math.cos(a) * 0.06);
      }
    }
    if (L.mask) {
      // gas mask: a dark visor and two filter cans
      const visor = mesh(new THREE.SphereGeometry(hr * 0.75, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.5), toon('#223344'), head, 0, hy + hr * 0.05, hr * 0.62);
      visor.rotation.x = Math.PI / 2;
      visor.scale.set(1, 0.5, 0.8);
      for (const sx of [-1, 1]) {
        const can = mesh(new THREE.CylinderGeometry(hr * 0.2, hr * 0.2, hr * 0.3, 10), toon('#555'), head, sx * hr * 0.42, hy - hr * 0.45, hr * 0.95, true);
        can.rotation.x = Math.PI / 2;
      }
    }
    if (L.flatCap) {
      const fc = toon(L.flatCap);
      const c = mesh(new THREE.CylinderGeometry(hr * 1.02, hr * 1.08, hr * 0.32, 20), fc, head, 0, hy + hr * 0.78, -hr * 0.04, true);
      c.rotation.x = -0.12;
      mesh(new THREE.SphereGeometry(hr,20,10),fc,head,0,hy+hr*.93,-hr*.12).scale.set(1.09,.425,1.17);
      mesh(new THREE.SphereGeometry(hr*.092,10,6),toon('#36282b'),head,0,hy+hr*1.346,-hr*.14);
      const brim = mesh(new THREE.BoxGeometry(hr * 1.4, hr * 0.08, hr * 0.6), fc, head, 0, hy + hr * 0.68, hr * 0.9);
      brim.rotation.x = 0.25;
    }

    if (this.kind === 'fan') {
      this.paddle=group(this.elbowR,0,-.29,0);
      mesh(new THREE.CylinderGeometry(.024,.024,.52,8),toon('#975735'),this.paddle,0,-.215,0);
      const disk=mesh(new THREE.CylinderGeometry(.267,.267,.049,32),toon('#ba292d'),this.paddle,0,-.57,0);
      disk.rotation.x=Math.PI/2;
      const label=new THREE.MeshBasicMaterial({map:scoreCard(),side:THREE.DoubleSide});
      for(const side of [-1,1]){
        const face=mesh(new THREE.CircleGeometry(.236,32),label,this.paddle,0,-.57,.026*side);
        face.rotation.set(Math.PI,side===1?Math.PI:0,0);
      }
      this.paddle.visible=false;
    }

    // world-space measurements (the whole body is scaled by L.s)
    const s = L.s;
    R.scale.set(s*1.105,s,s*1.06);
    this.height = (hipY + neckY + .026 + hy + hr * 1.06) * s;
    this.mouthZ = (hr + 0.05) * s;
    this.mouthY = (hipY + neckY + .026 + hy - hr * 0.45) * s;
    this.buttY = hipY * s;
    this.buttZ = (buttZ + 0.05) * s;
    this.armOut = B.belly ? .39 : .21;
  }

  // Positions all parts for state s. t = seconds, for idle wiggles.
  apply(s, t) {
    const R = this.root;
    const beat = t + (this.seed % 23) * .17;
    R.position.set(s.x, 0, s.z);
    R.rotation.y = s.rot;
    this.pose = s.pose;
    this.wild = s.hair > .35;
    const mv = s.move, w = s.walk;
    const sw = Math.sin(w) * .59 * mv;
    const out = this.armOut;
    // walking: legs swing, the knee bends on the back swing, arms swing the other way
    this.legL.rotation.set(sw, 0, 0);
    this.legR.rotation.set(-sw, 0, 0);
    this.kneeL.rotation.set(Math.max(0,Math.sin(w+.99))*.87*mv+.09,0,0);
    this.kneeR.rotation.set(Math.max(0,-Math.sin(w+.99))*.87*mv+.09,0,0);
    this.armL.rotation.set(-sw * 0.8, 0, out);
    this.armR.rotation.set(sw * 0.8, 0, -out);
    this.elbowL.rotation.set(-0.25 - mv * 0.3, 0, 0);
    this.elbowR.rotation.set(-0.25 - mv * 0.3, 0, 0);
    this.hip.position.y = this.hipY + Math.abs(Math.cos(w)) * .041 * mv;
    this.legL.position.y=this.legR.position.y=this.hip.position.y;
    this.legL.rotation.y=.118; this.legR.rotation.y=-.118;
    this.hip.rotation.set(0, 0, Math.sin(w) * 0.05 * mv);
    this.torso.rotation.set(0, Math.sin(w) * 0.08 * mv, 0);
    this.head.rotation.set(0, 0, 0);
    if (this.flag && s.pose === POSE.NORMAL) {
      this.armR.rotation.set(-2.5 + Math.sin(t * 2) * 0.1, 0, -0.2);
      this.elbowR.rotation.set(-0.2, 0, 0);
    }
    if (this.veil && this.kind === 'bride') {
      const h = Math.min(1, s.hair);
      this.veil.rotation.set(-h * 1.9 + Math.sin(beat * 14) * 0.35 * h, Math.sin(t * 9) * 0.3 * h, 0);
      this.veil.position.y = this.veil.userData.y0 ?? (this.veil.userData.y0 = this.veil.position.y);
      this.veil.position.y += h * 0.35;
    }
    if (this.selfie && s.pose === POSE.NORMAL) {
      // holds the selfie stick forward like a sceptre
      this.armR.rotation.set(-0.35, 0, -0.1);
      this.elbowR.rotation.set(-1.25, 0, 0);
    }
    if (this.hunch && s.pose === POSE.NORMAL) {
      // an old back: bent forward, head up, the cane taps along
      this.torso.rotation.x = this.hunch;
      this.head.rotation.x = -this.hunch * 0.8;
      this.armR.rotation.set(-0.35 + Math.sin(w) * 0.25 * mv, 0, -0.1);
      this.elbowR.rotation.set(-0.1, 0, 0);
    }
    if (this.paddle) this.paddle.visible = s.pose === POSE.JUDGE;
    let mouthOpen = .24;
    if (s.pose === POSE.NORMAL && !this.hunch) {
      this.head.rotation.y = Math.sin(beat*1.6)*.18*(1-mv);
      this.torso.rotation.x = .024*Math.sin(beat*3) + .1*mv;
      this.head.rotation.z = .045*Math.cos(beat*1.8);
    }
    switch (s.pose) {
      case POSE.JUDGE: {
        this.armR.rotation.set(-Math.PI,0,-.17+Math.sin(beat*5)*.09);
        this.elbowR.rotation.set(.05,0,0);
        this.armL.rotation.set(-1.27,0,.25);
        this.elbowL.rotation.set(-.35,0,0);
        this.head.rotation.x=-.19;
        mouthOpen=1.5;
        break;
      }
      case POSE.BOW: {
        const bow=.5+.5*Math.sin(beat*5);
        this.torso.rotation.x=.14+bow*.97;
        this.head.rotation.x=-.18;
        this.armR.rotation.set(-.69,-.45,.29);
        this.elbowR.rotation.set(-1.61,.91,0);
        this.armL.rotation.set(.5,0,1.22);
        this.elbowL.rotation.x=.26;
        mouthOpen=1.2;
        break;
      }
      case POSE.LAUGH: {
        const h=Math.abs(Math.sin(beat*11));
        this.torso.rotation.x=.21+.39*h;
        this.head.rotation.x=-.67+.12*h;
        this.hip.position.y-=h*.047;
        this.kneeL.rotation.x=this.kneeR.rotation.x=.49*h;
        this.legL.rotation.x=this.legR.rotation.x=-.26*h;
        this.armR.rotation.set(-.31,-.34,.33);
        this.armL.rotation.set(-.31,.34,-.33);
        this.elbowR.rotation.set(-1.12,.52,0);
        this.elbowL.rotation.set(-1.12,-.52,0);
        mouthOpen=1.6+h;
        break;
      }
      case POSE.SWOON: {
        // Back of the hand to the forehead, knees going weak.
        const lean=Math.sin(beat*5);
        this.torso.rotation.set(-.42,0,.19*lean);
        this.head.rotation.x=-.37;
        this.armL.rotation.set(-1.95,0,-.11);
        this.elbowL.rotation.set(-1.57,0,-.93);
        this.armR.rotation.set(.21,0,-1.34+.23*lean);
        this.elbowR.rotation.x=-.12;
        this.kneeL.rotation.x=this.kneeR.rotation.x=.74;
        this.legL.rotation.x=this.legR.rotation.x=-.39;
        this.hip.position.y-=.056;
        mouthOpen=1.67;
        break;
      }
      case POSE.WINDMILL: {
        this.torso.rotation.set(-.36,0,.16*Math.sin(beat*10));
        this.head.rotation.x=.2;
        this.armL.rotation.set(beat*14,0,.67);
        this.armR.rotation.set(beat*14+Math.PI,0,-.67);
        this.legL.rotation.x=-.63+.32*Math.sin(beat*11);
        this.kneeL.rotation.x=.62;
        mouthOpen=2.2;
        break;
      }
      case POSE.PANIC: {
        // Feel for the missing hairdo and hop from foot to foot.
        const bounce=Math.sin(beat*13);
        this.armL.rotation.set(-.34,0,1.68+.21*bounce);
        this.armR.rotation.set(-.34,0,-1.68+.21*bounce);
        this.elbowL.rotation.set(0,0,2.1);
        this.elbowR.rotation.set(0,0,-2.1);
        this.head.rotation.set(-.21,.38*bounce,.12*bounce);
        this.legL.rotation.x=-.55*Math.max(0,bounce);
        this.legR.rotation.x=.55*Math.min(0,bounce);
        R.position.y=.12*Math.abs(bounce);
        mouthOpen=1.73+.45*bounce;
        break;
      }
      case POSE.THUMBS: {
        this.armR.rotation.set(-2.6 + Math.sin(beat * 14) * 0.25, 0, -0.2);
        this.elbowR.rotation.set(-0.3, 0, 0);
        this.armL.rotation.set(-0.6, 0, 0.4);
        this.elbowL.rotation.set(-1.2, 0, 0);
        this.hip.position.y += Math.abs(Math.sin(t * 9)) * 0.08;
        mouthOpen = 1.3;
        break;
      }
      case POSE.FLEE: {
        this.armR.rotation.set(-1.25, 0, 0.35);         // pinch the nose
        this.elbowR.rotation.set(-1.9, 0, 0);
        this.armL.rotation.set(-2.6 + Math.sin(beat * 20) * 0.6, 0, 0.8); // flail
        this.elbowL.rotation.set(-0.4, 0, 0);
        this.torso.rotation.x = 0.2;
        mouthOpen = 1;
        break;
      }
      case POSE.CURSE: {
        this.armR.rotation.set(-2.7 + Math.sin(beat * 22) * 0.3, 0, -0.1);
        this.elbowR.rotation.set(-0.7, 0, 0);
        this.armL.rotation.set(0.2, 0, 0.7);            // hand on hip
        this.elbowL.rotation.set(-1.6, 0.6, 0);
        this.torso.rotation.x = -0.08 + Math.sin(beat * 22) * 0.03;
        mouthOpen = 1.8;
        break;
      }
      case POSE.SHOCK: {
        this.armL.rotation.set(-0.3, 0, 2.2);
        this.armR.rotation.set(-0.3, 0, -2.2);
        this.elbowL.rotation.set(-0.5, 0, 0);
        this.elbowR.rotation.set(-0.5, 0, 0);
        this.torso.rotation.x = -0.18;
        mouthOpen = 2;
        break;
      }
      case POSE.FART: {
        // the push: knees bent, bum out, fists clenched
        const q = 0.1 + Math.sin(t * 30) * 0.015;
        this.hip.position.y -= q;
        this.legL.rotation.set(-0.55, 0, 0.08); this.legR.rotation.set(-0.55, 0, -0.08);
        this.kneeL.rotation.set(0.9, 0, 0); this.kneeR.rotation.set(0.9, 0, 0);
        this.torso.rotation.x = 0.4;
        this.head.rotation.x = -0.4;
        this.armL.rotation.set(-0.4, 0, 0.5); this.armR.rotation.set(-0.4, 0, -0.5);
        this.elbowL.rotation.set(-1.4, 0, 0); this.elbowR.rotation.set(-1.4, 0, 0);
        mouthOpen = 0.9;
        break;
      }
      case POSE.BURP: {
        this.torso.rotation.x = -0.28;
        this.head.rotation.x = -0.45;
        this.armL.rotation.set(0.1, 0, 0.7); this.armR.rotation.set(0.1, 0, -0.7);
        this.elbowL.rotation.set(-0.8, 0, 0); this.elbowR.rotation.set(-0.8, 0, 0);
        mouthOpen = 2.4;
        break;
      }
      case POSE.SHART: {
        // knees together, both hands on the bum
        this.legL.rotation.set(0, 0, -0.12); this.legR.rotation.set(0, 0, 0.12);
        this.kneeL.rotation.set(0.35, 0, 0); this.kneeR.rotation.set(0.35, 0, 0);
        this.armL.rotation.set(0.7, 0, 0.3); this.armR.rotation.set(0.7, 0, -0.3);
        this.elbowL.rotation.set(-0.9, 0, 0); this.elbowR.rotation.set(-0.9, 0, 0);
        this.torso.rotation.x = 0.2 + Math.sin(t * 25) * 0.04;
        this.hip.position.y -= 0.06;
        mouthOpen = 1.5;
        break;
      }
      case POSE.EAT: {
        this.armR.rotation.set(-1.1, 0, 0.3);
        this.elbowR.rotation.set(-2 + Math.sin(t * 18) * 0.25, 0, 0);
        mouthOpen = 1 + Math.abs(Math.sin(t * 18));
        break;
      }
      case POSE.PUKE: {
        // bent over, hands on the knees, heaving
        const heave = Math.abs(Math.sin(t * 7));
        this.torso.rotation.x = 0.85 + heave * 0.12;
        this.head.rotation.x = 0.3 + heave * 0.2;
        this.armL.rotation.set(-0.9, 0, 0.25); this.armR.rotation.set(-0.9, 0, -0.25);
        this.elbowL.rotation.set(-0.3, 0, 0); this.elbowR.rotation.set(-0.3, 0, 0);
        this.kneeL.rotation.set(0.35, 0, 0); this.kneeR.rotation.set(0.35, 0, 0);
        this.legL.rotation.set(-0.25, 0, 0); this.legR.rotation.set(-0.25, 0, 0);
        this.hip.position.y -= 0.08;
        mouthOpen = 1.5 + heave;
        break;
      }
      case POSE.PHOTO: {
        // camera up to the eye
        this.armR.rotation.set(-1.5, 0, 0.35); this.elbowR.rotation.set(-1.5, 0, 0);
        this.armL.rotation.set(-1.4, 0, -0.35); this.elbowL.rotation.set(-1.5, 0, 0);
        this.head.rotation.x = 0.05;
        break;
      }
      case POSE.DAZED: {
        // seeing stars: wobbling in circles, arms dangling
        this.torso.rotation.set(Math.cos(t * 6) * 0.12, 0, Math.sin(t * 6) * 0.15);
        this.head.rotation.set(Math.cos(t * 6 + 1) * 0.2, 0, Math.sin(t * 6 + 1) * 0.3);
        this.armL.rotation.set(0, 0, 0.25 + Math.sin(t * 6) * 0.2); this.armR.rotation.set(0, 0, -0.25 + Math.sin(t * 6) * 0.2);
        this.elbowL.rotation.set(0, 0, 0); this.elbowR.rotation.set(0, 0, 0);
        this.kneeL.rotation.set(0.25, 0, 0); this.kneeR.rotation.set(0.25, 0, 0);
        mouthOpen = 1.2;
        break;
      }
      case POSE.SELFIE: {
        // stick up and out, head tilted, duck face
        this.armR.rotation.set(-2.2, 0, -0.5);
        this.elbowR.rotation.set(-0.15, 0, 0);
        this.armL.rotation.set(0.1, 0, 0.5);
        this.elbowL.rotation.set(-1.7, 0, 0);
        this.head.rotation.set(-0.1, 0.25, 0.2);
        mouthOpen = 0.9;
        break;
      }
      case POSE.CHASE: {
        // stick raised high, ready to strike
        this.armR.rotation.set(-2.9 + Math.sin(t * 16) * 0.35, 0, -0.15);
        this.elbowR.rotation.set(-0.4 + Math.sin(t * 16) * 0.3, 0, 0);
        this.armL.rotation.set(-sw * 1.2, 0, 0.3);
        this.torso.rotation.x = 0.15;
        mouthOpen = 2;
        break;
      }
      case POSE.MEASURE: {
        // Geiger counter held out, sweeping
        this.armR.rotation.set(-1.2 + Math.sin(t * 3) * 0.2, Math.sin(t * 2) * 0.4, -0.1);
        this.elbowR.rotation.set(-0.2, 0, 0);
        this.torso.rotation.x = 0.25;
        this.head.rotation.x = 0.3;
        break;
      }
      case POSE.WRITE: {
        this.armL.rotation.set(-0.9, 0, 0.2);
        this.elbowL.rotation.set(-0.9, 0, 0);
        this.armR.rotation.set(-0.8, 0, -0.1);
        this.elbowR.rotation.set(-1.2 + Math.sin(beat * 20) * 0.1, 0, 0);
        this.head.rotation.x = 0.35;
        break;
      }
      case POSE.TALK: {
        // chatting: hands going like a real Italian
        const k = this.seed % 7;
        this.armR.rotation.set(-0.6 + Math.sin(t * (3 + k * 0.3) + k) * 0.35, 0, -0.3 + Math.sin(t * 2.1 + k) * 0.15);
        this.elbowR.rotation.set(-1.3 + Math.sin(t * 4 + k) * 0.4, 0, 0);
        this.armL.rotation.set(-0.3 + Math.sin(t * 2.7 + k * 2) * 0.25, 0, 0.25);
        this.elbowL.rotation.set(-1 + Math.sin(t * 3.3 + k) * 0.3, 0, 0);
        this.head.rotation.x = Math.sin(t * 2.3 + k) * 0.08;
        mouthOpen = 0.6 + Math.abs(Math.sin(t * 11 + k)) * 1.1;
        break;
      }
    }
    if (this.belly) {
      const j = Math.sin(w * 2) * 0.04 * mv + (s.pose === POSE.FART ? Math.sin(t * 40) * 0.03 : 0);
      const [bx, by, bz] = this.bellyScale;
      this.belly.scale.set(bx + j * 0.5, by - j, bz + j * 0.5);
    }
    const alarm = [POSE.SHOCK,POSE.PANIC,POSE.WINDMILL,POSE.FLEE,POSE.SHART].includes(s.pose);
    const angry = s.pose===POSE.CURSE || s.pose===POSE.CHASE;
    const squint = [POSE.LAUGH, POSE.SWOON, POSE.FART, POSE.PUKE].includes(s.pose);
    const blink = (beat + .11) % 3.74 < .115;
    for(const {socket,brow,sx} of this.eyes) {
      socket.scale.y = blink || squint ? .12 : alarm ? 1.29 : angry ? .71 : 1;
      socket.scale.x = alarm ? 1.13 : 1;
      brow.position.y = socket.position.y + this.hr*(alarm ? .55 : angry ? .21 : .39 + .043*sx);
      brow.rotation.z = Math.PI/2 + sx*(angry ? .56 : alarm ? -.46 : -.14);
    }
    this.mouth.scale.set(alarm ? .97 : 1.46, .54 * mouthOpen, .71);
    this.mouth.rotation.z = squint ? .21 : 0;
    this.teeth.visible = mouthOpen>.45;
    this.tongue.visible = mouthOpen>1.3;
    // face tint: green from stench, red from rage
    skinTmp.copy(this.skin);
    if (s.green > 0) skinTmp.lerp(GREEN, Math.min(1, s.green) * 0.8);
    if (s.red > 0) skinTmp.lerp(RED, Math.min(1, s.red) * 0.6);
    this.headMat.color.copy(skinTmp);
    if (this.baseballCap) {
      // Fan caps use the existing replay hair channel for a one-second ballistic toss.
      const k = this.kind === 'fan' ? s.hair : 0;
      const lift = 4*k*(1-k);
      this.baseballCap.position.set(.085*lift,.82*lift,0);
      this.baseballCap.rotation.set(0,Math.PI*2*k,lift*.38);
    }
    if (this.strands) {
      const h = Math.min(1, s.hair);
      for (const st of this.strands) {
        tmpV.copy(st.neat).lerp(st.wild, h);
        if (h > 0.05) tmpV.x += Math.sin(t * 9 + st.wob) * 0.15 * h;
        tmpV.normalize();
        st.piv.quaternion.setFromUnitVectors(DOWN, tmpV);
      }
    }
    if (s.pose===POSE.FART || s.pose===POSE.SHART || s.pose===POSE.SWOON || s.pose===POSE.PUKE || s.pose===POSE.LAUGH)
      this.legL.position.y=this.legR.position.y=this.hip.position.y;
    if (this.skirted) {
      // Let the knees carry the high step below the hem.
      for (const leg of [this.legL,this.legR]) {
        leg.rotation.x=THREE.MathUtils.clamp(leg.rotation.x,-.253,.253);
      }
    }
    this.stainMesh.visible = s.stain > 0;
  }
}

export function newState(x = 0, z = 0) {
  return { x, z, rot: 0, walk: 0, move: 0, pose: 0, hair: 0, green: 0, red: 0, stain: 0 };
}
