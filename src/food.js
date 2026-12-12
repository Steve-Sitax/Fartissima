// Food lying around the piazza. Drawn from snapshots [x, z, foodIndex] like the clouds.
import * as THREE from 'three';
import { FOODS, FOOD_WEIGHT } from './data.js';
import { randomSpot } from './world.js';

export const MAX_FOOD = 14;

export function randomFoodIndex() {
  const total = FOODS.reduce((a, f) => a + FOOD_WEIGHT[f.id], 0);
  let r = Math.random() * total;
  for (let i = 0; i < FOODS.length; i++) { r -= FOOD_WEIGHT[FOODS[i].id]; if (r <= 0) return i; }
  return 0;
}

export function spawnFood(awayFrom) {
  let p;
  do { p = randomSpot(); } while (awayFrom && Math.hypot(p.x - awayFrom.x, p.z - awayFrom.z) < 8);
  return { x: p.x, z: p.z, i: randomFoodIndex() };
}

// Row-major coordinates in the VectorCraft export, shared by the lab and 3D pickups.
const stickers = ['beans','chili','broc','egg','cheese','garlic','onion','pizza','kebab','burrito',
  'hotdog','peach','gelato','salad','banana','cola','beer','prosecco','milk','espresso'];

export function foodIcon(food) {
  const i=stickers.indexOf(food.id);
  return `<i class="icon" style="background-position:${i%5*25}% ${Math.floor(i/5)*25}%" aria-hidden="true"></i>`;
}

function stickerTexture(food, sheet) {
  const cv=document.createElement('canvas');
  cv.width=cv.height=192;
  const g=cv.getContext('2d'), i=stickers.indexOf(food.id);
  g.fillStyle=food.drink ? '#c1f3ff' : food.shart<0 ? '#dbff9a' : '#fff3ce';
  g.strokeStyle='#382036'; g.lineWidth=7;
  g.beginPath(); g.arc(96,96,89,0,Math.PI*2); g.fill(); g.stroke();
  g.drawImage(sheet,i%5*192,Math.floor(i/5)*192,192,192,17,17,158,158);
  const texture=new THREE.CanvasTexture(cv);
  texture.colorSpace=THREE.SRGBColorSpace;
  return texture;
}

export class FoodRenderer {
  constructor(scene) {
    this.scene = scene;
    this.mats = FOODS.map(() => new THREE.SpriteMaterial({visible:false,alphaTest:.1}));
    const sheet=new Image();
    sheet.onload=()=>this.mats.forEach((mat,i)=>{
      mat.map=stickerTexture(FOODS[i],sheet);
      mat.visible=true;
      mat.needsUpdate=true;
    });
    sheet.src='stickers.png';
    this.shadowGeo = new THREE.CircleGeometry(0.45, 16);
    this.shadowMat = new THREE.MeshBasicMaterial({ color: '#000', transparent: true, opacity: 0.25, depthWrite: false });
    this.pool = [];
  }

  item(i) {
    while (this.pool.length <= i) {
      const s = new THREE.Sprite(this.mats[0]);
      const sh = new THREE.Mesh(this.shadowGeo, this.shadowMat);
      sh.rotation.x = -Math.PI / 2;
      this.scene.add(s, sh);
      this.pool.push({ s, sh });
    }
    return this.pool[i];
  }

  draw(list, t) {
    list.forEach(([x, z, fi], k) => {
      const { s, sh } = this.item(k);
      s.material = this.mats[fi];
      const bob = Math.sin(t * 3 + k) * 0.12;
      s.position.set(x, 0.9 + bob, z);
      s.scale.setScalar(1.1);
      sh.position.set(x, 0.02, z);
      s.visible = sh.visible = true;
    });
    for (let k = list.length; k < this.pool.length; k++) this.pool[k].s.visible = this.pool[k].sh.visible = false;
  }
}
