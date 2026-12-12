// Lay out the visible comic dialogue before the floating points. A punchline
// needs more screen time than a score tick, especially on a small screen.
import * as THREE from 'three';
import { POSE } from './characters.js';

const v = new THREE.Vector3();
const intersects = (a,b) => a.left < b.right+6 && a.right+6 > b.left && a.top < b.bottom+8 && a.bottom+8 > b.top;

export class BubbleLayer {
  constructor(el) {
    this.el=el;
    this.pool=[];
    this.hud=['meters','scores','live-score','combo-timer','toasts','charge','t-pause','t-fart','t-burp'];
  }

  node(i) {
    if (!this.pool[i]) this.pool[i]=this.el.appendChild(document.createElement('div'));
    return this.pool[i];
  }

  draw(list,chars,camera,w,h) {
    const compact=h<=560 || w<=950;
    const queue=[];
    for (const [owner,text,cls,age,x,y,z,life] of list) {
      if (age>=life) continue;
      if (owner===-2) v.set(x,y+age*.9,z);
      else if (owner===-3) v.set(x,y,z);
      else {
        const c=chars[owner+1];
        if (!c?.root.visible) continue;
        const extra = c.pose===POSE.JUDGE ? 1 : c.pose===POSE.PANIC || c.wild ? .68 : .24;
        v.copy(c.root.position); v.y+=c.height+extra;
      }
      const d=v.distanceTo(camera.position);
      if (d>22 && cls==='chat' && owner>=0) continue;
      v.project(camera);
      if (v.z>1 || v.z< -1 || Math.abs(v.x)>1 || Math.abs(v.y)>1) continue;
      const priority=owner===-3 || owner===-1 ? 0 : cls==='pts' ? 3 : cls==='chat' ? 2 : 1;
      queue.push({text,cls,age,life,priority,d,x:(1+v.x)*w/2,y:(1-v.y)*h/2});
    }
    queue.sort((a,b)=>a.priority-b.priority || a.d-b.d);
    // Write first, then measure in one layout pass.
    queue.forEach(({text,cls},i)=>{
      const el=this.node(i), name='bubble '+cls;
      if(el.className!==name) el.className=name;
      if(el.textContent!==text) el.textContent=text;
      el.style.display='block';
    });
    for(let i=queue.length;i<this.pool.length;i++) this.pool[i].style.display='none';
    if(!queue.length) return;
    const covered=this.hud.map(id=>document.getElementById(id)?.getBoundingClientRect()).filter(r=>r?.height);
    const used=new Set();
    let lines=0;
    queue.forEach(({text,cls,age,life,x,y},i)=>{
      const el=this.pool[i];
      el.style.visibility='hidden';
      if (used.has(text) || (cls!=='pts' && lines>=(compact?3:5))) return;
      const width=el.offsetWidth, height=el.offsetHeight;
      const left=Math.max(7,Math.min(w-width-7,x-width/2));
      for(const lift of [0,height+10,2*(height+10)]) {
        const bottom=y-lift, top=bottom-height, rect={left,right:left+width,top,bottom};
        if(top<5 || covered.some(box=>intersects(rect,box))) continue;
        covered.push(rect);
        used.add(text);
        if(cls!=='pts') lines++;
        el.style.left=left+width/2+'px';
        el.style.top=bottom+'px';
        el.style.setProperty('--tip',Math.max(14,Math.min(width-14,x-left))+'px');
        el.style.opacity=Math.min(1,(life-age)*3,age*9);
        el.style.visibility='visible';
        break;
      }
    });
  }
}
