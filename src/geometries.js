// Procedural Geometry and Material Generator for ApexAxle Loading Experience
import * as THREE from 'three';

// Procedural textures
function createNoiseTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  
  // Fill neutral grey for bump
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  
  // Add fine noise
  const imgData = ctx.getImageData(0, 0, 256, 256);
  const data = imgData.data;
  for (let i = 0; i < data.length; i += 4) {
    const val = 128 + Math.floor((Math.random() - 0.5) * 15);
    data[i] = val;
    data[i+1] = val;
    data[i+2] = val;
  }
  ctx.putImageData(imgData, 0, 0);

  // Draw some fine metal scratches
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.05)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 20; i++) {
    ctx.beginPath();
    ctx.moveTo(Math.random() * 256, Math.random() * 256);
    ctx.lineTo(Math.random() * 256, Math.random() * 256);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

function createTireTreadTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  
  // Neutral bump fill
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 512, 256);
  
  // Draw V-tread pattern
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#404040'; // deep grooved treads
  ctx.lineWidth = 14;
  
  const cols = 20;
  const colWidth = 512 / cols;
  
  for (let i = 0; i < cols; i++) {
    const x = i * colWidth;
    
    // Draw tread blocks
    ctx.beginPath();
    ctx.moveTo(x + colWidth * 0.2, 0);
    ctx.lineTo(x + colWidth * 0.7, 128);
    ctx.lineTo(x + colWidth * 0.2, 256);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x + colWidth * 0.7, 0);
    ctx.lineTo(x + colWidth * 1.2, 128);
    ctx.lineTo(x + colWidth * 0.7, 256);
    ctx.stroke();
  }

  // Draw central tire lines
  ctx.strokeStyle = '#202020';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.stroke();

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 1);
  return texture;
}

// Custom Helix Curve for Brake Springs
class HelixCurve extends THREE.Curve {
  constructor(radius, turns, length) {
    super();
    this.radius = radius;
    this.turns = turns;
    this.length = length;
  }
  getPoint(t, optionalTarget = new THREE.Vector3()) {
    const angle = t * Math.PI * 2 * this.turns;
    const x = Math.cos(angle) * this.radius;
    const y = Math.sin(angle) * this.radius;
    const z = (t - 0.5) * this.length;
    return optionalTarget.set(x, y, z);
  }
}

export function createPBRMaterials() {
  const noiseTex = createNoiseTexture();
  const tireTreadTex = createTireTreadTexture();

  return {
    chrome: new THREE.MeshStandardMaterial({
      color: 0xdddddd,
      metalness: 0.95,
      roughness: 0.08,
      bumpMap: noiseTex,
      bumpScale: 0.002
    }),
    darkMetal: new THREE.MeshStandardMaterial({
      color: 0x22252a,
      metalness: 0.85,
      roughness: 0.35,
      bumpMap: noiseTex,
      bumpScale: 0.01
    }),
    castIron: new THREE.MeshStandardMaterial({
      color: 0x2b2e33,
      metalness: 0.65,
      roughness: 0.6,
      bumpMap: noiseTex,
      bumpScale: 0.02,
      side: THREE.DoubleSide
    }),
    rubber: new THREE.MeshStandardMaterial({
      color: 0x181819,
      metalness: 0.05,
      roughness: 0.8,
      bumpMap: noiseTex,
      bumpScale: 0.005
    }),
    tyreRubber: new THREE.MeshStandardMaterial({
      color: 0x121213,
      metalness: 0.0,
      roughness: 0.85,
      bumpMap: tireTreadTex,
      bumpScale: 0.06
    }),
    springSteel: new THREE.MeshStandardMaterial({
      color: 0x4a4f55,
      metalness: 0.9,
      roughness: 0.3
    }),
    copper: new THREE.MeshStandardMaterial({
      color: 0x9c5939,
      metalness: 0.8,
      roughness: 0.4
    }),
    headlightLED: new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xffffff,
      emissiveIntensity: 6.0,
      roughness: 0.1
    }),
    taillightLED: new THREE.MeshStandardMaterial({
      color: 0xff0000,
      emissive: 0xff0000,
      emissiveIntensity: 4.0,
      roughness: 0.1
    }),
    carPaint: new THREE.MeshStandardMaterial({
      color: 0x0a0c10, // Premium Obsidian Black
      metalness: 0.9,
      roughness: 0.15,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08
    }),
    carPaintOrange: new THREE.MeshStandardMaterial({
      color: 0xd95700, // Safety Orange Accent for parts branding
      metalness: 0.85,
      roughness: 0.2,
      clearcoat: 0.8,
      clearcoatRoughness: 0.1
    }),
    glass: new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.3,
      roughness: 0.05,
      metalness: 0.1,
      transmission: 0.9,
      ior: 1.5
    }),
    glowCyan: new THREE.MeshBasicMaterial({
      color: 0x00d9ff,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending
    })
  };
}

// 1. Axle Housing (Hollow shell for interior view, detailed exterior)
export function createAxleHousing(materials) {
  const group = new THREE.Group();

  // Central Differential Bulb
  const bulbGeo = new THREE.SphereGeometry(1.0, 32, 32);
  const bulb = new THREE.Mesh(bulbGeo, materials.castIron);
  bulb.scale.set(1.2, 1.0, 1.2);
  group.add(bulb);

  // Differential Cover (bolted ring flange look)
  const coverGeo = new THREE.CylinderGeometry(0.75, 0.75, 0.2, 32);
  const cover = new THREE.Mesh(coverGeo, materials.carPaintOrange);
  cover.rotation.x = Math.PI / 2;
  cover.position.z = 0.85;
  group.add(cover);

  // Left & Right Axle Tubes
  const tubeGeo = new THREE.CylinderGeometry(0.32, 0.22, 2.5, 32, 1, true); // Open ends!
  
  const leftTube = new THREE.Mesh(tubeGeo, materials.castIron);
  leftTube.rotation.z = Math.PI / 2;
  leftTube.position.x = -1.6;
  group.add(leftTube);

  const rightTube = new THREE.Mesh(tubeGeo, materials.castIron);
  rightTube.rotation.z = -Math.PI / 2;
  rightTube.position.x = 1.6;
  group.add(rightTube);

  // Tube Flanges at the outer ends
  const flangeGeo = new THREE.CylinderGeometry(0.4, 0.4, 0.08, 32);
  const rightFlange = new THREE.Mesh(flangeGeo, materials.castIron);
  rightFlange.rotation.z = Math.PI / 2;
  rightFlange.position.x = 2.85;
  group.add(rightFlange);

  // Scale group so it lines up with camera path
  group.scale.set(1.5, 1.5, 1.5);
  return group;
}

// 2. Axle Shaft (Chrome-steel spline shaft)
export function createAxleShaft(materials) {
  const group = new THREE.Group();

  // Central shaft cylinder
  const shaftGeo = new THREE.CylinderGeometry(0.12, 0.12, 3.5, 32);
  const shaft = new THREE.Mesh(shaftGeo, materials.chrome);
  shaft.rotation.z = Math.PI / 2;
  group.add(shaft);

  // Splines on one end (small box ridges arranged in a ring)
  const numSplines = 16;
  const splineRadius = 0.12;
  const splineLength = 0.4;
  const splineGeo = new THREE.BoxGeometry(0.015, splineLength, 0.015);
  
  for (let i = 0; i < numSplines; i++) {
    const angle = (i / numSplines) * Math.PI * 2;
    const spline = new THREE.Mesh(splineGeo, materials.chrome);
    spline.position.x = -1.5;
    spline.position.y = Math.cos(angle) * splineRadius;
    spline.position.z = Math.sin(angle) * splineRadius;
    spline.rotation.x = angle;
    spline.rotation.z = Math.PI / 2;
    group.add(spline);
  }

  // Flange at the outer wheel side
  const flangeGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.04, 32);
  const flange = new THREE.Mesh(flangeGeo, materials.chrome);
  flange.rotation.z = Math.PI / 2;
  flange.position.x = 1.75;
  group.add(flange);

  group.scale.set(1.5, 1.5, 1.5);
  return group;
}

// 3. Precision Roller Bearings
export function createBearing(materials) {
  const group = new THREE.Group();

  // Inner ring
  const innerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.22, 0.22, 0.18, 32, 1, true),
    materials.chrome
  );
  innerRing.rotation.z = Math.PI / 2;
  group.add(innerRing);

  // Outer ring
  const outerRing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.32, 0.18, 32, 1, true),
    materials.chrome
  );
  outerRing.rotation.z = Math.PI / 2;
  group.add(outerRing);

  // Roller Cylinders in a circle
  const rollersCount = 14;
  const rollerRadius = 0.27;
  const rollerGeo = new THREE.CylinderGeometry(0.038, 0.038, 0.15, 16);
  
  for (let i = 0; i < rollersCount; i++) {
    const angle = (i / rollersCount) * Math.PI * 2;
    const roller = new THREE.Mesh(rollerGeo, materials.chrome);
    roller.position.x = 0;
    roller.position.y = Math.cos(angle) * rollerRadius;
    roller.position.z = Math.sin(angle) * rollerRadius;
    roller.rotation.x = -angle;
    group.add(roller);
  }

  group.scale.set(1.5, 1.5, 1.5);
  return group;
}

// 4. Rubber Oil Seal
export function createOilSeal(materials) {
  const group = new THREE.Group();

  // Seal outer ring (rubber casing)
  const ringGeo = new THREE.TorusGeometry(0.31, 0.04, 16, 64);
  const ring = new THREE.Mesh(ringGeo, materials.rubber);
  ring.rotation.y = Math.PI / 2;
  group.add(ring);

  // Inner lip spring-loaded ring (copper/steel detail ring inside seal)
  const springGeo = new THREE.TorusGeometry(0.26, 0.01, 8, 48);
  const spring = new THREE.Mesh(springGeo, materials.springSteel);
  spring.rotation.y = Math.PI / 2;
  group.add(spring);

  group.scale.set(1.5, 1.5, 1.5);
  return group;
}

// 5. Brakes - Backing Plate
export function createBackingPlate(materials) {
  const group = new THREE.Group();

  // Large flat plate with a lip
  const plateGeo = new THREE.CylinderGeometry(0.8, 0.8, 0.03, 32);
  const plate = new THREE.Mesh(plateGeo, materials.castIron);
  plate.rotation.z = Math.PI / 2;
  group.add(plate);

  // Reinforcement ridges (radial rectangular beams)
  const ridgeGeo = new THREE.BoxGeometry(0.03, 0.02, 0.6);
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const ridge = new THREE.Mesh(ridgeGeo, materials.castIron);
    ridge.position.x = 0.02;
    ridge.position.y = Math.cos(angle) * 0.35;
    ridge.position.z = Math.sin(angle) * 0.35;
    ridge.rotation.x = angle;
    group.add(ridge);
  }

  // Anchor block at the bottom
  const anchorGeo = new THREE.BoxGeometry(0.12, 0.12, 0.08);
  const anchor = new THREE.Mesh(anchorGeo, materials.darkMetal);
  anchor.position.set(0.04, -0.65, 0);
  group.add(anchor);

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 6. Brakes - Wheel Cylinder (Hydraulic Actuator)
export function createWheelCylinder(materials) {
  const group = new THREE.Group();

  // Central hydraulic body
  const bodyGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.26, 16);
  const body = new THREE.Mesh(bodyGeo, materials.castIron);
  body.rotation.x = Math.PI / 2;
  group.add(body);

  // Rubber boot bellows on left and right
  const bootGeo = new THREE.TorusGeometry(0.065, 0.02, 8, 16);
  const leftBoot = new THREE.Mesh(bootGeo, materials.rubber);
  leftBoot.position.z = -0.13;
  leftBoot.rotation.y = Math.PI / 2;
  group.add(leftBoot);

  const rightBoot = new THREE.Mesh(bootGeo, materials.rubber);
  rightBoot.position.z = 0.13;
  rightBoot.rotation.y = Math.PI / 2;
  group.add(rightBoot);

  // Steel push rods extending
  const rodGeo = new THREE.CylinderGeometry(0.03, 0.03, 0.06, 16);
  const leftRod = new THREE.Mesh(rodGeo, materials.chrome);
  leftRod.position.z = -0.16;
  leftRod.rotation.x = Math.PI / 2;
  group.add(leftRod);

  const rightRod = new THREE.Mesh(rodGeo, materials.chrome);
  rightRod.position.z = 0.16;
  rightRod.rotation.x = Math.PI / 2;
  group.add(rightRod);

  // Copper hydraulic tube connection
  const tubeGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.15, 8);
  const tube = new THREE.Mesh(tubeGeo, materials.copper);
  tube.position.set(-0.06, 0, 0);
  tube.rotation.z = Math.PI / 2;
  group.add(tube);

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 7. Brakes - Brake Shoes (Crescent linings)
export function createBrakeShoes(materials) {
  const group = new THREE.Group();

  // Left Brake Shoe
  const leftShoeGroup = new THREE.Group();
  // We model the shoe steel frame using Torus segments
  const shoeFrameGeo = new THREE.TorusGeometry(0.68, 0.03, 8, 24, Math.PI - 0.4);
  const leftFrame = new THREE.Mesh(shoeFrameGeo, materials.darkMetal);
  leftFrame.position.set(0, 0, 0);
  leftFrame.rotation.x = Math.PI / 2;
  leftFrame.rotation.y = Math.PI / 2 + 0.2; // align left
  leftShoeGroup.add(leftFrame);

  // Brake lining friction pad (applied on top)
  const liningGeo = new THREE.TorusGeometry(0.72, 0.02, 8, 24, Math.PI - 0.6);
  const leftLining = new THREE.Mesh(liningGeo, materials.rubber); // rough material
  leftLining.position.set(0, 0, 0);
  leftLining.rotation.x = Math.PI / 2;
  leftLining.rotation.y = Math.PI / 2 + 0.3;
  leftShoeGroup.add(leftLining);
  group.add(leftShoeGroup);

  // Right Brake Shoe (Mirrored)
  const rightShoeGroup = new THREE.Group();
  const rightFrame = new THREE.Mesh(shoeFrameGeo, materials.darkMetal);
  rightFrame.rotation.x = Math.PI / 2;
  rightFrame.rotation.y = -Math.PI / 2 + 0.2; // align right
  rightShoeGroup.add(rightFrame);

  const rightLining = new THREE.Mesh(liningGeo, materials.rubber);
  rightLining.rotation.x = Math.PI / 2;
  rightLining.rotation.y = -Math.PI / 2 + 0.3;
  rightShoeGroup.add(rightLining);
  group.add(rightShoeGroup);

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 8. Brakes - Springs (Helical Return Springs)
export function createSprings(materials) {
  const group = new THREE.Group();

  // Upper Tension Spring
  const topSpringCurve = new HelixCurve(0.02, 15, 0.45);
  const topSpringGeo = new THREE.TubeGeometry(topSpringCurve, 64, 0.006, 8, false);
  const topSpring = new THREE.Mesh(topSpringGeo, materials.springSteel);
  topSpring.position.set(0.06, 0.48, 0);
  topSpring.rotation.x = Math.PI / 2;
  group.add(topSpring);

  // Lower Hold-down spring pins
  const pinCurve = new HelixCurve(0.015, 8, 0.12);
  const pinGeo = new THREE.TubeGeometry(pinCurve, 32, 0.005, 8, false);
  
  const leftPin = new THREE.Mesh(pinGeo, materials.springSteel);
  leftPin.position.set(0.05, -0.25, -0.35);
  group.add(leftPin);

  const rightPin = new THREE.Mesh(pinGeo, materials.springSteel);
  rightPin.position.set(0.05, -0.25, 0.35);
  group.add(rightPin);

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 9. Brakes - Brake Drum
export function createBrakeDrum(materials) {
  const group = new THREE.Group();

  // Drum barrel (covering shoes)
  const barrelGeo = new THREE.CylinderGeometry(0.78, 0.78, 0.35, 32, 1, true);
  const barrel = new THREE.Mesh(barrelGeo, materials.castIron);
  barrel.rotation.z = Math.PI / 2;
  group.add(barrel);

  // Back wall plate
  const backGeo = new THREE.CylinderGeometry(0.78, 0.78, 0.03, 32);
  const back = new THREE.Mesh(backGeo, materials.castIron);
  back.rotation.z = Math.PI / 2;
  back.position.x = -0.165;
  group.add(back);

  // Mounting flange center ring (raised front center)
  const mountGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.05, 32);
  const mount = new THREE.Mesh(mountGeo, materials.darkMetal);
  mount.rotation.z = Math.PI / 2;
  mount.position.x = 0.165;
  group.add(mount);

  // Wheel stud bolt holes (5 holes spaced symmetrically)
  // Since CSG operations are heavy in vanilla JS, we can simulate the holes visually
  // by arranging dark grey circles or cylinders flush with the hub, OR just let studs slide in.
  // We'll let the studs slide through, which looks amazing!

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 10. Wheel Studs
export function createWheelStuds(materials) {
  const group = new THREE.Group();

  const numStuds = 5;
  const studRadius = 0.18;
  const studGeo = new THREE.CylinderGeometry(0.02, 0.02, 0.16, 16);
  
  for (let i = 0; i < numStuds; i++) {
    const angle = (i / numStuds) * Math.PI * 2;
    const stud = new THREE.Mesh(studGeo, materials.chrome);
    stud.position.x = 0.18; // offset on X axis (wheel face)
    stud.position.y = Math.cos(angle) * studRadius;
    stud.position.z = Math.sin(angle) * studRadius;
    stud.rotation.z = Math.PI / 2;
    group.add(stud);
  }

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 11. Wheel Rim (Deep dish steel-alloy commercial rim)
export function createWheelRim(materials) {
  // We build a highly accurate truck wheel rim profile using LatheGeometry
  const points = [];
  
  // Custom 2D curve profile for commercial rim
  points.push(new THREE.Vector2(0.16, -0.16)); // Center hole
  points.push(new THREE.Vector2(0.24, -0.16)); // Center mount face
  points.push(new THREE.Vector2(0.24, -0.11)); // Deep dish raise
  points.push(new THREE.Vector2(0.36, -0.06)); // Contour incline
  points.push(new THREE.Vector2(0.38, -0.06)); // Flat barrel base
  points.push(new THREE.Vector2(0.39, 0.06));  // Barrel width
  points.push(new THREE.Vector2(0.42, 0.14));  // Flange edge
  points.push(new THREE.Vector2(0.44, 0.16));  // Lip curve

  const latheGeo = new THREE.LatheGeometry(points, 48);
  const rim = new THREE.Mesh(latheGeo, materials.chrome);
  rim.rotation.z = Math.PI / 2;
  
  const group = new THREE.Group();
  group.add(rim);

  // Add decorative rim ventilation cooling holes
  // We place 10 metallic arches or cylindrical cutouts. To avoid CSG, we can place
  // dark-colored bevel rings/plates around the back to make the holes look hollow.
  // Better yet, let's create a beautiful front cover with 5 safety orange highlights
  const accentGeo = new THREE.TorusGeometry(0.26, 0.015, 8, 32);
  const accentRing = new THREE.Mesh(accentGeo, materials.carPaintOrange);
  accentRing.rotation.y = Math.PI / 2;
  accentRing.position.x = 0.125;
  group.add(accentRing);

  group.scale.set(2.0, 2.0, 2.0);
  return group;
}

// 12. Tyre (Thick offroad tyre with tread normal mapping)
export function createTyre(materials) {
  const group = new THREE.Group();

  // Tyre casing - custom shape using LatheGeometry for beveled side profiles
  const points = [];
  points.push(new THREE.Vector2(0.41, -0.18)); // bead mount
  points.push(new THREE.Vector2(0.50, -0.22)); // sidewall flex
  points.push(new THREE.Vector2(0.78, -0.20)); // shoulder
  points.push(new THREE.Vector2(0.82, -0.15)); // tread boundary
  points.push(new THREE.Vector2(0.84, 0.0));   // tread center
  points.push(new THREE.Vector2(0.82, 0.15));  // tread boundary
  points.push(new THREE.Vector2(0.78, 0.20));  // shoulder
  points.push(new THREE.Vector2(0.50, 0.22));  // sidewall flex
  points.push(new THREE.Vector2(0.41, 0.18));  // bead mount

  const tyreGeo = new THREE.LatheGeometry(points, 48);
  const tyre = new THREE.Mesh(tyreGeo, materials.tyreRubber);
  tyre.rotation.z = Math.PI / 2;
  group.add(tyre);

  // Highlight side lettering brand ("APEX AXLE")
  // We can simulate this with thin rings
  const brandGeo = new THREE.TorusGeometry(0.62, 0.005, 4, 64);
  const brandRing = new THREE.Mesh(brandGeo, materials.darkMetal);
  brandRing.rotation.y = Math.PI / 2;
  brandRing.position.x = 0.21;
  group.add(brandRing);

  group.scale.set(2.0, 2.0, 2.0);
  return group;
}

// 13. Wheel Nuts
export function createWheelNuts(materials) {
  const group = new THREE.Group();

  const numNuts = 5;
  const studRadius = 0.18;
  
  // Nut geometry (hexagonal shape)
  const nutGeo = new THREE.CylinderGeometry(0.024, 0.024, 0.04, 6);
  
  for (let i = 0; i < numNuts; i++) {
    const angle = (i / numNuts) * Math.PI * 2;
    const nut = new THREE.Mesh(nutGeo, materials.chrome);
    nut.position.x = 0.21; // sit flush over studs on wheel face
    nut.position.y = Math.cos(angle) * studRadius;
    nut.position.z = Math.sin(angle) * studRadius;
    nut.rotation.z = Math.PI / 2;
    group.add(nut);
  }

  group.scale.set(1.2, 1.2, 1.2);
  return group;
}

// 14. Full Truck model (Sleek modern Scania/Volvo layout)
export function createFullTruck(materials) {
  const truck = new THREE.Group();

  // 1. CHASSIS BEAMS (Deep Charcoal boxes)
  const frameGeo = new THREE.BoxGeometry(0.4, 0.3, 6.5);
  const frame = new THREE.Mesh(frameGeo, materials.darkMetal);
  frame.position.y = 0.6;
  truck.add(frame);

  // 2. FUEL TANKS (Brushed Chrome Cylinders)
  const tankGeo = new THREE.CylinderGeometry(0.35, 0.35, 1.4, 16);
  
  const leftTank = new THREE.Mesh(tankGeo, materials.chrome);
  leftTank.rotation.x = Math.PI / 2;
  leftTank.position.set(-0.6, 0.5, -0.5);
  truck.add(leftTank);

  const rightTank = new THREE.Mesh(tankGeo, materials.chrome);
  rightTank.rotation.x = Math.PI / 2;
  rightTank.position.set(0.6, 0.5, -0.5);
  truck.add(rightTank);

  // 3. CABIN (Premium Metallic Car Paint, bevel box layout)
  const cabGroup = new THREE.Group();
  
  // Main cab body
  const cabBodyGeo = new THREE.BoxGeometry(2.3, 2.2, 2.2);
  const cabBody = new THREE.Mesh(cabBodyGeo, materials.carPaint);
  cabBody.position.set(0, 1.8, 1.8);
  cabGroup.add(cabBody);

  // Lower bumper and wind splitter
  const bumperGeo = new THREE.BoxGeometry(2.4, 0.5, 0.8);
  const bumper = new THREE.Mesh(bumperGeo, materials.darkMetal);
  bumper.position.set(0, 0.7, 2.7);
  cabGroup.add(bumper);

  // Front grill (safety orange accent lines + steel mesh)
  const grillGeo = new THREE.BoxGeometry(1.6, 0.9, 0.1);
  const grill = new THREE.Mesh(grillGeo, materials.carPaintOrange);
  grill.position.set(0, 1.5, 2.91);
  cabGroup.add(grill);

  // Windshield (Black Glass)
  const windowGeo = new THREE.BoxGeometry(2.0, 0.8, 0.1);
  const windshield = new THREE.Mesh(windowGeo, materials.glass);
  windshield.position.set(0, 2.2, 2.91);
  cabGroup.add(windshield);

  // Side windows
  const sideWindowGeo = new THREE.BoxGeometry(0.1, 0.7, 1.0);
  const leftWindow = new THREE.Mesh(sideWindowGeo, materials.glass);
  leftWindow.position.set(-1.16, 2.0, 1.8);
  cabGroup.add(leftWindow);

  const rightWindow = new THREE.Mesh(sideWindowGeo, materials.glass);
  rightWindow.position.set(1.16, 2.0, 1.8);
  cabGroup.add(rightWindow);

  // Headlights (LED clusters)
  const headlightGeo = new THREE.BoxGeometry(0.25, 0.15, 0.1);
  
  const leftHeadlight = new THREE.Mesh(headlightGeo, materials.headlightLED);
  leftHeadlight.position.set(-0.85, 0.8, 3.1);
  cabGroup.add(leftHeadlight);

  const rightHeadlight = new THREE.Mesh(headlightGeo, materials.headlightLED);
  rightHeadlight.position.set(0.85, 0.8, 3.1);
  cabGroup.add(rightHeadlight);

  // Add the cab
  truck.add(cabGroup);

  // 4. COMMERCIAL CARGO BODY (Behind Cab)
  const cargoGeo = new THREE.BoxGeometry(2.35, 2.4, 4.0);
  const cargo = new THREE.Mesh(cargoGeo, materials.darkMetal);
  cargo.position.set(0, 2.0, -1.4);
  truck.add(cargo);

  // Orange stripes along the cargo container side
  const stripeGeo = new THREE.BoxGeometry(2.37, 0.15, 3.8);
  const cargoStripe = new THREE.Mesh(stripeGeo, materials.carPaintOrange);
  cargoStripe.position.set(0, 2.0, -1.4);
  truck.add(cargoStripe);

  // 5. WHEELS
  // Helper to place wheels (smaller copies of procedural rim/tyre)
  const wheelGroup = new THREE.Group();
  
  const rimM = materials.chrome;
  const tyreM = materials.tyreRubber;
  
  const singleWheelGeo = new THREE.CylinderGeometry(0.65, 0.65, 0.32, 24);
  
  // Wheel Positions: Front Axle (single), Rear Axles (dually setup, two axles)
  const wheelPositions = [
    [-1.0, 0.65, 1.8],   // Front Left
    [1.0, 0.65, 1.8],    // Front Right
    [-0.95, 0.65, -1.0],  // Mid Left Outer
    [-1.15, 0.65, -1.0],  // Mid Left Inner
    [0.95, 0.65, -1.0],   // Mid Right Outer
    [1.15, 0.65, -1.0],   // Mid Right Inner
    [-0.95, 0.65, -2.2],  // Rear Left Outer
    [-1.15, 0.65, -2.2],  // Rear Left Inner
    [0.95, 0.65, -2.2],   // Rear Right Outer
    [1.15, 0.65, -2.2],   // Rear Right Inner
  ];

  wheelPositions.forEach((pos, idx) => {
    const wheel = new THREE.Mesh(singleWheelGeo, tyreM);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(pos[0], pos[1], pos[2]);

    // Simple rim inside wheel
    const innerRimGeo = new THREE.CylinderGeometry(0.38, 0.38, 0.33, 16);
    const innerRim = new THREE.Mesh(innerRimGeo, rimM);
    wheel.add(innerRim);

    // Differentiate left vs right rotations
    wheelGroup.add(wheel);
  });
  
  truck.add(wheelGroup);

  // 6. Rear brake tail lights
  const tailGeo = new THREE.BoxGeometry(0.2, 0.08, 0.05);
  const leftTail = new THREE.Mesh(tailGeo, materials.taillightLED);
  leftTail.position.set(-0.8, 0.5, -3.26);
  truck.add(leftTail);

  const rightTail = new THREE.Mesh(tailGeo, materials.taillightLED);
  rightTail.position.set(0.8, 0.5, -3.26);
  truck.add(rightTail);

  // Cast shadow on all meshes
  truck.traverse(child => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  return truck;
}
