/*
 * Mağaza baxışı: görünüşün Codex GLB modeli həqiqi 3D-də (three.js). Bu modul yalnız baxış açılanda yüklənir
 * (ayrıca chunk), oyunun özü three.js-siz qalır. Fraksiya rəngi sprite borusundakı qaydadır (tools/render/codex.py):
 * 'body' materialı 45% fraksiya rənginə çəkilir, 'team'/'mark' parlaq fraksiya rəngindədir.
 */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

// Bayraqlar (…-flag.glb) baxışda göstərilmir: build-ə düşməsin.
const FILES = import.meta.glob(['../tools/render/codex/skins/*.glb', '!**/*-flag.glb'], {
  query: '?url',
  import: 'default'
});
const PAINT_K = 0.45;
const TEAM = { green: new THREE.Color('#397d6c'), iron: new THREE.Color('#a8462c') };
// codex.py → TEAM_BRIGHT (xətti RGB)
const BRIGHT = {
  green: new THREE.Color().setRGB(0.028, 0.644, 0.323),
  iron: new THREE.Color().setRGB(0.776, 0.087, 0.028)
};
// Fırlanan hissələr: Blender-in yerli Z oxu glTF-də Y-dir, Y isə −Z.
const SPIN = { Rotor: ['y', 16], Rotor_Tail: ['z', -28], Dish: ['y', 0.8] };

export function has(name) {
  return !!FILES[`../tools/render/codex/skins/${name}.glb`];
}

/**
 * cv: WebGL kanvası, name: model (məs. 'qizil-neft-tank'). Qaytarır: { draw(a, el, zoom, fac, t), dispose() }.
 * onProgress(0..1): GLB yüklənməsi. fac: 'green' / 'iron' (döyüş boyası) və ya 'orig' (əsl rənglər).
 * a: fırlanma (sprite baxışındakı bucaq), el: kameranın yüksəklik bucağı (radian).
 */
export async function mount(cv, name, onProgress) {
  const load = FILES[`../tools/render/codex/skins/${name}.glb`];
  if (!load) throw new Error('GLB yoxdur: ' + name);
  const gltf = await new GLTFLoader().loadAsync(await load(), e => {
    if (onProgress && e.lengthComputable) onProgress(e.loaded / e.total);
  });

  const renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.toneMapping = THREE.NeutralToneMapping; // rəngləri Codex-in renderinə yaxın saxlayır
  renderer.toneMappingExposure = 1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = env;
  scene.environmentIntensity = 0.8;

  // Studiya işığı: isti əsas işıq (kölgəli), soyuq arxa kontur.
  const key = new THREE.DirectionalLight(0xfff4e6, 1.9);
  key.position.set(-3, 6, 4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, near: 0.5, far: 20 });
  key.shadow.bias = -0.0005;
  key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xb8d2ff, 0.9);
  rim.position.set(4, 3, -5);
  scene.add(rim);

  const ground = new THREE.Mesh(
    new THREE.CircleGeometry(2.4, 48),
    new THREE.ShadowMaterial({ opacity: 0.38 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  // Model: mərkəzə, altı yerə; ən uzun ölçüsü 2 vahid.
  const root = gltf.scene,
    pivot = new THREE.Group();
  pivot.add(root);
  scene.add(pivot);
  const box = new THREE.Box3().setFromObject(root),
    size = box.getSize(new THREE.Vector3()),
    c = box.getCenter(new THREE.Vector3()),
    k = 2 / Math.max(size.x, size.y, size.z);
  root.position.set(-c.x, -box.min.y, -c.z);
  pivot.scale.setScalar(k);
  const lift = /qartal/.test(name) ? 0.3 : 0; // helikopter havada
  pivot.position.y = lift;
  const h = size.y * k,
    radius = 0.5 * size.length() * k;

  const uTeam = { value: new THREE.Color() },
    uK = { value: 0 },
    bright = [],
    spins = [];
  root.traverse(o => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      for (const m of [].concat(o.material)) {
        const base = (m.name || '').split('.')[0].toLowerCase();
        if (base === 'body' && !m.userData.paint) {
          m.userData.paint = 1;
          m.onBeforeCompile = sh => {
            sh.uniforms.uTeam = uTeam;
            sh.uniforms.uK = uK;
            sh.fragmentShader = sh.fragmentShader
              .replace('void main() {', 'uniform vec3 uTeam;\nuniform float uK;\nvoid main() {')
              .replace(
                '#include <map_fragment>',
                `#include <map_fragment>\n  diffuseColor.rgb = mix(diffuseColor.rgb, uTeam, uK);`
              );
          };
        }
        if ((base === 'team' || base === 'mark') && !bright.some(b => b[0] === m))
          bright.push([m, m.color.clone()]);
      }
    }
    if (SPIN[o.name]) spins.push([o, ...SPIN[o.name]]);
  });
  let fac = null;
  // f: 'green' | 'iron' — döyüşdəki boya; başqa dəyər ('orig') — Codex-in əsl rəngləri.
  const paint = f => {
    if (f === fac) return;
    fac = f;
    const t = TEAM[f];
    uK.value = t ? PAINT_K : 0;
    if (t) uTeam.value.copy(t);
    for (const [m, c0] of bright) m.color.copy(BRIGHT[f] || c0);
  };

  const cam = new THREE.PerspectiveCamera(26, 1, 0.05, 50),
    target = new THREE.Vector3(0, lift + h * 0.42, 0);
  let lastT = null;
  return {
    draw(a, el, zoom, f, t) {
      const w = cv.clientWidth,
        hh = cv.clientHeight;
      if (!w || !hh) return;
      const pr = renderer.getPixelRatio();
      if (cv.width !== Math.round(w * pr) || cv.height !== Math.round(hh * pr)) {
        renderer.setSize(w, hh, false);
        cam.aspect = w / hh;
      }
      paint(f);
      const dt = lastT === null ? 0 : Math.min(0.05, t - lastT);
      lastT = t;
      for (const [o, ax, sp] of spins) o.rotation[ax] += sp * dt;
      // Sprite baxışının bucağı ilə eyni başlanğıc: ön tərəf 3/4 kameraya baxır.
      pivot.rotation.y = -(a - Math.PI * 0.62) - 0.6;
      const fov = (cam.fov * Math.PI) / 180,
        tn = Math.tan(fov / 2),
        // Enli kadrda hündürlüyə görə sıx, dar (telefon) kadrda enə görə tam sığsın.
        d = Math.max((radius / tn) * 0.78, (radius / tn / cam.aspect) * 0.92) / zoom;
      cam.position.set(0, target.y + Math.sin(el) * d, Math.cos(el) * d);
      cam.lookAt(target);
      cam.updateProjectionMatrix();
      renderer.render(scene, cam);
    },
    dispose() {
      root.traverse(o => {
        if (o.isMesh) {
          o.geometry.dispose();
          for (const m of [].concat(o.material)) {
            for (const v of Object.values(m)) if (v && v.isTexture) v.dispose();
            m.dispose();
          }
        }
      });
      ground.geometry.dispose();
      ground.material.dispose();
      env.dispose();
      pm.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}
