// Petals that rise when a tile is placed and slowly sink.
import * as THREE from 'three';

const COLORS = ['#f6b6c1', '#fbd3d9', '#fff4e2', '#f7d676', '#c9b3e6', '#a9cf6b'].map(c => new THREE.Color(c));
const MANY = 240, EACH = 26;
const O = new THREE.Object3D();
interface Petal { x: number; y: number; z: number; vx: number; vy: number; vz: number; age: number; life: number; size: number; turn: number; color: THREE.Color }

export function createPetals(scene: THREE.Scene) {
  const mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshStandardMaterial({ roughness: 1, flatShading: true }), MANY);
  mesh.frustumCulled = false;
  mesh.count = 0;
  mesh.setColorAt(0, COLORS[0]);
  scene.add(mesh);
  let petals: Petal[] = [];
  return {
    // around the edge of a tile
    rise(x: number, z: number) {
      for (let n = EACH; n--;) {
        const a = Math.random() * 6.28, out = .25 + Math.random() * .4;
        petals.push({ x: x + Math.cos(a) * 1.7, y: .1, z: z + Math.sin(a) * 1.7, vx: Math.cos(a) * out, vy: .7 + Math.random() * .6, vz: Math.sin(a) * out,
          age: 0, life: 2.6 + Math.random() * 1.6, size: .07 + Math.random() * .05, turn: (Math.random() - .5) * 3.5, color: COLORS[Math.floor(Math.random() * COLORS.length)] });
      }
      petals = petals.slice(-MANY);
    },
    update(dt: number) {
      petals = petals.filter(p => (p.age += dt) < p.life);
      petals.forEach((p, i) => {
        const slow = Math.exp(-.8 * dt), k = p.size * Math.min(1, p.age * 3, (p.life - p.age) * 1.2);
        p.vx *= slow; p.vz *= slow;
        p.vy = Math.max(-.32, p.vy - .9 * dt); // petals are light: they float up and sink slowly
        p.x += (p.vx + Math.sin(p.age * 1.8 + p.turn * 2) * .28) * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        O.position.set(p.x, p.y, p.z);
        O.rotation.set(p.age * p.turn, p.turn, p.age * p.turn * .6);
        O.scale.set(k, k * .25, k * .7);
        O.updateMatrix();
        mesh.setMatrixAt(i, O.matrix);
        mesh.setColorAt(i, p.color);
      });
      mesh.count = petals.length;
      if (petals.length) mesh.instanceMatrix.needsUpdate = mesh.instanceColor!.needsUpdate = true;
    },
  };
}
