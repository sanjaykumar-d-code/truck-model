import fs from 'fs';

let html = fs.readFileSync('index.html', 'utf8');

// 1. Add GLTFLoader import
html = html.replace(
  "import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';",
  "import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';\nimport { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';\nimport { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';"
);

// 2. Replace the procedural building execution with GLTF Loader
const startMarker = "/* =====================================================\n   ASSEMBLE ALL PARTS\n===================================================== */";
const endMarker = "/* FINAL ASSEMBLED POSITIONS */";

const injection = `/* =====================================================
   ASSEMBLE ALL PARTS
===================================================== */
let allParts = [];
let FINAL = {};
let SCATTER = {};
let isLoaded = false;

// We keep these dummy variables for the scroll loop so it doesn't crash before load
let chassis = new THREE.Group(), axle = new THREE.Group(), engine = new THREE.Group(), cab = new THREE.Group(), cargo = new THREE.Group();
let wFL = new THREE.Group(), wFR = new THREE.Group(), wRL = new THREE.Group(), wRR = new THREE.Group(), wRRL = new THREE.Group(), wRRR = new THREE.Group();
[chassis, axle, engine, cab, cargo, wFL, wFR, wRL, wRR, wRRL, wRRR].forEach(p => scene.add(p));

const loader = new GLTFLoader();
const draco = new DRACOLoader();
draco.setDecoderPath('https://www.gstatic.com/draco/versioned/decoders/1.5.6/');
loader.setDRACOLoader(draco);

loader.load('/truck.glb', (gltf) => {
  const model = gltf.scene;
  scene.add(model);
  
  // Clean up dummy parts
  [chassis, axle, engine, cab, cargo, wFL, wFR, wRL, wRR, wRRL, wRRR].forEach(p => scene.remove(p));
  allParts = [];
  
  // Extract parts from GLTF
  model.traverse(c => {
    if(c.isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
      if(c.material) {
        c.material.envMap = scene.environment;
        c.material.needsUpdate = true;
        // Make colors ultra bright!
        if(c.material.color) c.material.color.multiplyScalar(1.5);
      }
    }
  });

  // Collect top-level nodes as "parts"
  const nodes = [...model.children];
  nodes.forEach((node, i) => {
    allParts.push(node);
    partKeys[node.uuid] = 'part_'+i;
    
    // Original local position is FINAL
    FINAL['part_'+i] = { x: node.position.x, y: node.position.y, z: node.position.z };
    
    // Scatter position
    const radius = 12 + Math.random() * 8;
    const angle = (i / nodes.length) * Math.PI * 2;
    SCATTER['part_'+i] = {
      x: Math.cos(angle) * radius,
      y: (Math.random() - 0.5) * 6 + 4,
      z: Math.sin(angle) * radius
    };
    
    node.position.set(SCATTER['part_'+i].x, SCATTER['part_'+i].y, SCATTER['part_'+i].z);
  });
  
  isLoaded = true;
});

// Mock getKey to handle dynamic GLTF parts
const partKeys={};
function getKey(m){ return partKeys[m.uuid] || 'chassis'; }
function lerpTo(mesh, final, scatter, t){
  if(!final || !scatter) return;
  const speed=.05+t*.04;
  const tx=lerp(scatter.x,final.x,t);
  const ty=lerp(scatter.y,final.y,t);
  const tz=lerp(scatter.z,final.z,t);
  mesh.position.x=lerp(mesh.position.x,tx,speed);
  mesh.position.y=lerp(mesh.position.y,ty,speed);
  mesh.position.z=lerp(mesh.position.z,tz,speed);
}
`;

const startIndex = html.indexOf(startMarker);
const endIndex = html.indexOf(endMarker);

html = html.substring(0, startIndex) + injection + html.substring(endIndex);

// Also we need to fix the animation loop which hardcodes parts
// We'll replace the hardcoded s1-s6 logic with a generic loop over allParts
const loopStart = "// Stage-based assembly (scroll scrubbing)";
const loopEnd = "// Camera orbits assembly";

const loopInjection = \`// Generic assembly for GLTF parts
    allParts.forEach((p, i) => {
      const stagger = i / allParts.length;
      // Start assembling this part when pct > stagger * 0.8
      const startPct = stagger * 0.8;
      const endPct = startPct + 0.2;
      let t = 0;
      if (pct > startPct) {
        t = Math.min(1, (pct - startPct) / 0.2);
      }
      lerpTo(p, FINAL[getKey(p)], SCATTER[getKey(p)], t);
      
      // Random sparks when almost assembled
      if(t > 0.9 && t < 0.98 && Math.random() < 0.05) {
         emitSparks(new THREE.Vector3(FINAL[getKey(p)].x, FINAL[getKey(p)].y + 1, FINAL[getKey(p)].z), 3);
      }
      
      // Reset rotations
      p.rotation.x = lerp(p.rotation.x, 0, 0.08);
      p.rotation.y = lerp(p.rotation.y, 0, 0.08);
      p.rotation.z = lerp(p.rotation.z, 0, 0.08);
    });\n\n    \`;

const lsIdx = html.indexOf(loopStart);
const leIdx = html.indexOf(loopEnd);

if (lsIdx !== -1 && leIdx !== -1) {
  html = html.substring(0, lsIdx) + loopInjection + html.substring(leIdx);
}

// In PHASE 3: DESERT DRIVE, the hardcoded parts are lerped to FINAL
// We'll replace the hardcoded "All assembled" block
const dStart = "// All assembled";
const dEnd = "// Drive forward";

const dInjection = \`// All assembled
    allParts.forEach(p => lerpTo(p, FINAL[getKey(p)], FINAL[getKey(p)], 1));\n\n    \`;
    
const dsIdx = html.indexOf(dStart);
const deIdx = html.indexOf(dEnd);
if (dsIdx !== -1 && deIdx !== -1) {
  html = html.substring(0, dsIdx) + dInjection + html.substring(deIdx);
}

// In PHASE 3, spinning wheels:
// Since we don't know which nodes are wheels, we'll just spin any node whose name includes 'wheel' or 'tire'
const sStart = "// Spin wheels";
const sEnd = "// Desert sky";

const sInjection = \`// Spin wheels
    const spd=4+pct*8;
    allParts.forEach(p => {
       if(p.name && (p.name.toLowerCase().includes('wheel') || p.name.toLowerCase().includes('tire'))) {
          p.rotation.x += dt * spd;
       }
    });\n\n    \`;
    
const ssIdx = html.indexOf(sStart);
const seIdx = html.indexOf(sEnd);
if (ssIdx !== -1 && seIdx !== -1) {
  html = html.substring(0, ssIdx) + sInjection + html.substring(seIdx);
}

// Write the modified file back
fs.writeFileSync('index.html', html);
console.log('Successfully injected GLTFLoader and generic assembly logic into index.html');
