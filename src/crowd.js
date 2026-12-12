// The puppets retain their own skeletons. Draw matching body parts across the
// visible crowd in a single call, taking transforms and tints from the live rig.
import * as THREE from 'three';

const cloth = new THREE.MeshLambertMaterial({side: THREE.DoubleSide});
const view = new THREE.Frustum(), vp = new THREE.Matrix4(), bounds = new THREE.Sphere();
const scale = new THREE.Matrix4(), matrix = new THREE.Matrix4();

export class Crowd {
  constructor(parent, people) {
    this.people = people;
    const types = new Map();
    for (const person of people) {
      person.parts = [];
      person.root.traverse(m => {
        if (!m.isMesh || m.material.transparent || m.material.map) return;
        // The extra outline shell on tiny joints flickers at street distances.
        m.layers.disableAll();
        if (m.material.side === THREE.BackSide) return;
        const geo = m.geometry, p = geo.parameters;
        let key = geo.type + JSON.stringify(p), size = null;
        if (geo.userData.sculpt) key='sculpt'+geo.userData.sculpt+geo.userData.radius;
        else if (geo.userData.bend) key='lock'+geo.userData.bend+JSON.stringify(p.points);
        else if (geo.type === 'SphereGeometry' && p.thetaLength === Math.PI) {
          key = p.radius > .145 ? 'head' : 'round';
          size = [p.radius,p.radius,p.radius];
        } else if (geo.type === 'BoxGeometry') {
          key = 'box';
          size = [p.width,p.height,p.depth];
        }
        let batch = types.get(key);
        if (!batch) {
          const base = key === 'head' ? new THREE.SphereGeometry(1,18,14)
            : key === 'round' ? new THREE.SphereGeometry(1,10,7)
            : key === 'box' ? new THREE.BoxGeometry() : geo;
          batch = {base, count:0, shadow:false};
          types.set(key,batch);
        }
        batch.count++;
        batch.shadow ||= m.castShadow;
        person.parts.push({m,batch,size,small: p.radius < .045 || p.width < .07});
      });
    }
    this.batches = [...types.values()].map(b=>{
      const mesh = b.mesh = new THREE.InstancedMesh(b.base,cloth,b.count);
      mesh.castShadow = b.shadow;
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      parent.add(mesh);
      return mesh;
    });
  }

  update(camera) {
    camera.updateMatrixWorld();
    view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    for (const mesh of this.batches) mesh.count = 0;
    for (const person of this.people) {
      const root=person.root;
      bounds.center.copy(root.position).y=1.1;
      bounds.radius=1.85;
      root.visible = root.visible && view.intersectsSphere(bounds);
      if (!root.visible) continue;
      const far = camera.position.distanceToSquared(root.position) > 24*24;
      root.updateMatrixWorld();
      for (const {m,batch,size,small} of person.parts) {
        if (!m.visible || (far && small) || (person.paddle && !person.paddle.visible && m.parent === person.paddle)) continue;
        const mesh = batch.mesh;
        const transform = size ? matrix.multiplyMatrices(m.matrixWorld,scale.makeScale(...size)) : m.matrixWorld;
        mesh.setMatrixAt(mesh.count,transform);
        mesh.setColorAt(mesh.count++,m.material.color);
      }
    }
    for (const mesh of this.batches) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
    }
  }
}

// Three doesn't release GPU buffers when a round or replay is removed.
export function clearActors(group) {
  group.traverse(o=>{
    if (o.isInstancedMesh) o.dispose();
    if (o.isMesh) o.geometry.dispose();
    if (o.material?.transparent || o.material?.map) o.material.dispose();
    if (o.material?.map && o.material.isMeshLambertMaterial) o.material.map.dispose();
  });
  group.clear();
}
