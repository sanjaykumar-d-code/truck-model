// 3D Scene Manager for ApexAxle Cinematic 9-Chapter Narrative Journey
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/examples/jsm/loaders/DRACOLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

// Volumetric Light Cone Shader
const VolumetricShader = {
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    varying vec2 vUv;
    void main() {
      vUv = uv;
      vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
      vViewPosition = -mvPosition.xyz;
      vNormal = normalize(normalMatrix * normal);
      gl_Position = projectionMatrix * mvPosition;
    }
  `,
  fragmentShader: `
    varying vec3 vNormal;
    varying vec3 vViewPosition;
    varying vec2 vUv;
    uniform vec3 color;
    uniform float opacity;
    uniform float time;
    
    void main() {
      vec3 normal = normalize(vNormal);
      vec3 viewDir = normalize(vViewPosition);
      
      float edgeFalloff = dot(normal, viewDir);
      edgeFalloff = 1.0 - abs(edgeFalloff);
      edgeFalloff = pow(edgeFalloff, 3.0);

      float heightFalloff = (1.0 - smoothstep(0.0, 1.0, vUv.y)) * smoothstep(0.0, 0.1, vUv.y);

      float dust = sin(vUv.x * 30.0 + time * 1.8) * cos(vUv.y * 20.0 - time * 1.2) * 0.5 + 0.5;
      dust += sin(vUv.x * 12.0 - time * 0.7) * 0.2;
      
      float finalAlpha = edgeFalloff * heightFalloff * opacity * (0.6 + 0.4 * dust);
      gl_FragColor = vec4(color, finalAlpha);
    }
  `
};

export class SceneManager {
  constructor(containerId) {
    this.container = document.getElementById(containerId);
    this.scene = null;
    this.camera = null;
    this.renderer = null;
    this.pmremGenerator = null;
    
    this.truckModel = null;
    this.wheels = [];
    this.componentsGroup = null; // Container for detailed procedural parts
    
    // Industrial warehouse gates
    this.leftDoor = null;
    this.rightDoor = null;
    
    // Light references
    this.garageLights = [];
    this.volumetricLights = [];
    this.ambientLight = null;
    this.skylight = null; // Directional Sun/Sky Light
    this.floorMat = null;
    this.gridHelper = null;
    
    // Floating dust particles
    this.dustParticles = null;
    this.dustPositions = null;
    this.dustSpeeds = null;
    this.numDust = 500;
    
    // Dynamic welding sparks particles system
    this.sparksPool = [];
    this.maxSparks = 200;
    this.sparksGeo = null;
    this.sparksPositions = null;
    this.sparksPoints = null;
    
    // Camera shake factor
    this.shakeIntensity = 0.0;
    
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    
    this.init();
  }

  init() {
    // 1. SCENE & CAMERA
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x020305); // Darkness initially (Ch. 1)
    this.scene.fog = new THREE.FogExp2(0x020305, 0.06);

    this.camera = new THREE.PerspectiveCamera(45, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, 1.2, 5.5); // Initial camera position outside warehouse doors

    // 2. RENDERER
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, stencil: false, powerPreference: "high-performance" });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.container.appendChild(this.renderer.domElement);

    // 2.5 ENVIRONMENT MAP (Important for premium metal reflections!)
    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.pmremGenerator.compileEquirectangularShader();
    this.scene.environment = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;

    // 3. INDUSTRIAL ENVIRONMENT (Doors, Floor & Grid)
    this.buildWarehouseDoors();
    this.buildEnvironment();

    // 4. GENERAL LIGHTING
    this.setupLighting();

    // 5. FLOATING DUST & WELDING SPARKS PARTICLE SYSTEMS
    this.buildDustParticles();
    this.buildSparksSystem();

    // 6. COMPONENTS CONTAINER GROUP
    this.componentsGroup = new THREE.Group();
    this.scene.add(this.componentsGroup);

    // 7. RESIZE LISTENER
    window.addEventListener('resize', this.onWindowResize.bind(this));
  }

  buildWarehouseDoors() {
    const doorGeo = new THREE.BoxGeometry(2.2, 5.0, 0.15);
    const doorMat = new THREE.MeshStandardMaterial({
      color: 0x111622,
      roughness: 0.7,
      metalness: 0.85
    });

    this.leftDoor = new THREE.Mesh(doorGeo, doorMat);
    // Left door origin shifted to allow rotation hinges or slide
    this.leftDoor.position.set(-1.1, 1.65, 3.8);
    this.leftDoor.castShadow = true;
    this.leftDoor.receiveShadow = true;
    this.scene.add(this.leftDoor);

    this.rightDoor = new THREE.Mesh(doorGeo, doorMat);
    this.rightDoor.position.set(1.1, 1.65, 3.8);
    this.rightDoor.castShadow = true;
    this.rightDoor.receiveShadow = true;
    this.scene.add(this.rightDoor);
  }

  setupLighting() {
    // Start very dim
    this.ambientLight = new THREE.AmbientLight(0x04060b, 1.0);
    this.scene.add(this.ambientLight);

    // Main overhead light / exterior sun light
    this.skylight = new THREE.DirectionalLight(0x18243c, 3.0);
    this.skylight.position.set(0, 15, -4);
    this.skylight.castShadow = true;
    
    // Crisp shadows
    this.skylight.shadow.mapSize.width = 2048;
    this.skylight.shadow.mapSize.height = 2048;
    this.skylight.shadow.camera.near = 0.5;
    this.skylight.shadow.camera.far = 30;
    this.skylight.shadow.camera.left = -10;
    this.skylight.shadow.camera.right = 10;
    this.skylight.shadow.camera.top = 10;
    this.skylight.shadow.camera.bottom = -10;
    this.skylight.shadow.bias = -0.0005;
    
    this.scene.add(this.skylight);

    // High contrast studio spotlights (fade in dynamically)
    const orangeSpot = new THREE.SpotLight(0xff6b00, 0, 15, Math.PI / 5, 0.5, 1);
    orangeSpot.position.set(-3, 3, 2);
    orangeSpot.target.position.set(0, 0, 0);
    orangeSpot.castShadow = true;
    orangeSpot.shadow.bias = -0.002;
    this.scene.add(orangeSpot);
    this.scene.add(orangeSpot.target);
    this.garageLights.push(orangeSpot);

    const cyanSpot = new THREE.SpotLight(0x00d9ff, 0, 15, Math.PI / 4, 0.8, 1);
    cyanSpot.position.set(3.5, 2.5, 0.5);
    cyanSpot.target.position.set(0, -0.2, 0);
    this.scene.add(cyanSpot);
    this.scene.add(cyanSpot.target);
    this.garageLights.push(cyanSpot);

    // Volumetric spotlight cones
    this.createVolumetricSpotlight(new THREE.Vector3(-3, 3, 2), new THREE.Vector3(0, 0, 0), 0xff6b00, 0.18, 0.9);
    this.createVolumetricSpotlight(new THREE.Vector3(3.5, 2.5, 0.5), new THREE.Vector3(0, -0.2, 0), 0x00d9ff, 0.08, 0.85);

    // Initial outdoor lighting so warehouse doors are visible
    const outdoorLight = new THREE.DirectionalLight(0x3a4f7c, 2.5);
    outdoorLight.position.set(0, 3, 10);
    this.scene.add(outdoorLight);
  }

  createVolumetricSpotlight(position, targetPos, hexColor, maxIntensity, scaleY) {
    const coneGeo = new THREE.CylinderGeometry(0.01, 1.8, 8.0, 32, 4, true);
    const mat = new THREE.ShaderMaterial({
      vertexShader: VolumetricShader.vertexShader,
      fragmentShader: VolumetricShader.fragmentShader,
      uniforms: {
        color: { value: new THREE.Color(hexColor) },
        opacity: { value: 0.0 }, // controlled by GSAP
        time: { value: 0.0 }
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide
    });

    const cone = new THREE.Mesh(coneGeo, mat);
    cone.position.copy(position);
    
    const dir = new THREE.Vector3().subVectors(targetPos, position).normalize();
    const alignAxis = new THREE.Vector3(0, 1, 0);
    const quat = new THREE.Quaternion().setFromUnitVectors(alignAxis, dir);
    cone.quaternion.copy(quat);

    cone.translateY(-4.0);

    this.scene.add(cone);
    this.volumetricLights.push({ mesh: cone, material: mat, targetOpacity: maxIntensity });
  }

  buildEnvironment() {
    // Concrete floor
    this.floorMat = new THREE.MeshStandardMaterial({
      color: 0x07090b,
      roughness: 0.85,
      metalness: 0.15
    });

    const floorGeo = new THREE.PlaneGeometry(300, 300);
    const floor = new THREE.Mesh(floorGeo, this.floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.85;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // Grid helper
    this.gridHelper = new THREE.GridHelper(300, 150, 0xff6b00, 0x141820);
    this.gridHelper.position.y = -0.84;
    this.gridHelper.material.opacity = 0.25;
    this.gridHelper.material.transparent = true;
    this.scene.add(this.gridHelper);

    // Desert background plane
    const textureLoader = new THREE.TextureLoader();
    textureLoader.load('/desert_bg.png', (texture) => {
      texture.colorSpace = THREE.SRGBColorSpace;
      const planeGeo = new THREE.PlaneGeometry(80, 40);
      const planeMat = new THREE.MeshBasicMaterial({ map: texture, transparent: true, opacity: 0.0 });
      this.desertPlane = new THREE.Mesh(planeGeo, planeMat);
      this.desertPlane.position.set(0, 5, -25);
      this.scene.add(this.desertPlane);
    });
  }

  buildDustParticles() {
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(this.numDust * 3);
    const speeds = new Float32Array(this.numDust * 3);

    for (let i = 0; i < this.numDust; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 16;
      positions[i * 3 + 1] = (Math.random() - 0.2) * 8;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 16;

      speeds[i * 3] = (Math.random() - 0.5) * 0.003;
      speeds[i * 3 + 1] = (Math.random() * 0.002) + 0.001;
      speeds[i * 3 + 2] = (Math.random() - 0.5) * 0.003;
    }

    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.dustPositions = positions;
    this.dustSpeeds = speeds;

    const particleMat = new THREE.PointsMaterial({
      color: 0xffb380,
      size: 0.035,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.dustParticles = new THREE.Points(geo, particleMat);
    this.scene.add(this.dustParticles);
  }

  buildSparksSystem() {
    this.sparksGeo = new THREE.BufferGeometry();
    this.sparksPositions = new Float32Array(this.maxSparks * 3);
    
    // Initialize points out of view
    for (let i = 0; i < this.maxSparks * 3; i++) {
      this.sparksPositions[i] = -9999;
    }

    this.sparksGeo.setAttribute('position', new THREE.BufferAttribute(this.sparksPositions, 3));
    
    const sparksMat = new THREE.PointsMaterial({
      color: 0xffaa33,
      size: 0.09,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });

    this.sparksPoints = new THREE.Points(this.sparksGeo, sparksMat);
    this.scene.add(this.sparksPoints);
  }

  // Trigger spark explosion at contact points
  emitSparks(position, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const verticalSpeed = (Math.random() * 2.2) + 0.5;
      const radSpeed = (Math.random() * 1.5) + 0.3;

      const velocity = new THREE.Vector3(
        Math.cos(angle) * radSpeed,
        verticalSpeed,
        Math.sin(angle) * radSpeed
      );

      this.sparksPool.push({
        pos: position.clone(),
        vel: velocity,
        age: 0,
        maxAge: 25 + Math.random() * 20
      });
      
      // Keep within bounds
      if (this.sparksPool.length > this.maxSparks) {
        this.sparksPool.shift();
      }
    }
  }

  updateSparks() {
    const positions = this.sparksPoints.geometry.attributes.position.array;
    
    // Reset positions buffer
    for (let i = 0; i < this.maxSparks; i++) {
      positions[i * 3] = -9999;
      positions[i * 3 + 1] = -9999;
      positions[i * 3 + 2] = -9999;
    }

    // Update active sparks
    for (let i = this.sparksPool.length - 1; i >= 0; i--) {
      const s = this.sparksPool[i];
      s.age++;
      
      // Apply motion and gravity
      s.pos.add(s.vel);
      s.vel.y -= 0.08; // gravity drop

      if (s.age >= s.maxAge || s.pos.y < -0.85) {
        this.sparksPool.splice(i, 1);
        continue;
      }

      // Map to buffer positions
      positions[i * 3] = s.pos.x;
      positions[i * 3 + 1] = s.pos.y;
      positions[i * 3 + 2] = s.pos.z;
    }

    this.sparksPoints.geometry.attributes.position.needsUpdate = true;
  }

  // Load the GLTF truck model
  loadTruck(url) {
    const loader = new GLTFLoader();
    const dracoLoader = new DRACOLoader();
    dracoLoader.setDecoderPath('/draco/');
    loader.setDRACOLoader(dracoLoader);

    return new Promise((resolve, reject) => {
      loader.load(url, (gltf) => {
        this.truckModel = gltf.scene;

        this.truckCab = null;
        this.truckBody = null;
        this.wheelGroups = [];
        this.wheels = [];
        this.originalPositions = new Map();
        this._originalPositionsSaved = false;

        this.truckModel.traverse((child) => {
          if (child.isMesh) {
            child.castShadow = true;
            child.receiveShadow = true;

            if (child.material) {
              child.material.envMap = this.scene.environment;
              child.material.needsUpdate = true;
            }

            // Look for wheels to rotate
            const name = child.name.toLowerCase();
            if (name.includes('wheel') || name.includes('tire') || name.includes('rim') || name.includes('tyre')) {
              this.wheels.push(child);
            }
          }
        });

        // Search specifically under the root structure for groups
        const searchGroups = (node) => {
          if (!node) return;
          if (node.name.includes('Truck_head') || node.name.toLowerCase().includes('head')) {
            this.truckCab = node;
          }
          if (node.name.includes('Truck_body') || node.name.toLowerCase().includes('body')) {
            this.truckBody = node;
          }
          if (node.name.startsWith('Empty.0') || (node.name.startsWith('Empty') && node.name !== 'Empty_2' && node.children.length > 0)) {
            let hasWheel = false;
            node.traverse(c => {
              if (c.name.toLowerCase().includes('wheel') || c.name.toLowerCase().includes('tire') || c.name.toLowerCase().includes('rim')) {
                hasWheel = true;
              }
            });
            if (hasWheel) {
              this.wheelGroups.push(node);
            }
          }
          node.children.forEach(searchGroups);
        };
        searchGroups(this.truckModel);

        // Compute Bounding Box
        const box = new THREE.Box3().setFromObject(this.truckModel);
        const center = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        // Center on X and Z axis
        this.truckModel.position.x = -center.x;
        this.truckModel.position.z = -center.z;
        
        // sit perfectly flush on ground (-0.85)
        const bottomY = box.min.y;
        this.truckModel.position.y = -bottomY - 0.85;

        // Scale it uniformly so it takes up a nice chunk of viewport
        const maxDim = Math.max(size.x, size.y, size.z);
        const scaleFactor = 4.2 / maxDim; // standard sizing length
        this.truckModel.scale.setScalar(scaleFactor);

        this.scene.add(this.truckModel);
        
        // Save original positions and scatter initially
        this._saveOriginalPositions();
        this.scatterParts(1.0);

        resolve(this.truckModel);
      }, (xhr) => {
        const progress = xhr.total ? (xhr.loaded / xhr.total) : 0;
        const event = new CustomEvent('model-loading', { detail: { progress } });
        window.dispatchEvent(event);
      }, (err) => {
        console.error('Error loading truck model:', err);
        reject(err);
      });
    });
  }

  _saveOriginalPositions() {
    this.originalPositions = new Map();
    this.wheelGroups.forEach(group => {
      this.originalPositions.set(group, {
        position: group.position.clone(),
        rotation: group.rotation.clone()
      });
    });
    if (this.truckBody) {
      this.originalPositions.set(this.truckBody, {
        position: this.truckBody.position.clone(),
        rotation: this.truckBody.rotation.clone()
      });
    }
    if (this.truckCab) {
      this.originalPositions.set(this.truckCab, {
        position: this.truckCab.position.clone(),
        rotation: this.truckCab.rotation.clone()
      });
    }
    this._originalPositionsSaved = true;
  }

  scatterParts(factor) {
    if (!this._originalPositionsSaved) return;

    this.wheelGroups.forEach((group, idx) => {
      const orig = this.originalPositions.get(group);
      if (orig) {
        // Scatter wheels outwards along X axis and rotate
        const scatterX = (idx % 2 === 0 ? -4.5 : 4.5) * factor;
        group.position.x = orig.position.x + scatterX;
        group.rotation.z = orig.rotation.z + factor * Math.PI;
      }
    });

    if (this.truckBody) {
      const orig = this.originalPositions.get(this.truckBody);
      if (orig) {
        // Scatter body backwards along Z axis
        const scatterZ = -8.0 * factor;
        this.truckBody.position.z = orig.position.z + scatterZ;
      }
    }

    if (this.truckCab) {
      const orig = this.originalPositions.get(this.truckCab);
      if (orig) {
        // Scatter cab upwards along Y axis
        const scatterY = 8.0 * factor;
        this.truckCab.position.y = orig.position.y + scatterY;
      }
    }
  }

  setAssemblyProgress(t) {
    if (!this._originalPositionsSaved) return;

    // Stage 1 (0 to 0.3): Wheels slide in from sides
    const wheelT = Math.max(0, Math.min(1, t / 0.3));
    this.wheelGroups.forEach((group, idx) => {
      const orig = this.originalPositions.get(group);
      if (!orig) return;
      const scatterX = (idx % 2 === 0 ? -4.5 : 4.5) * (1 - wheelT);
      group.position.x = orig.position.x + scatterX;
      group.rotation.z = orig.rotation.z + (1 - wheelT) * Math.PI;

      // Sparks fly as wheels lock
      if (wheelT > 0.96 && wheelT < 1.0 && Math.random() < 0.15) {
        const worldPos = new THREE.Vector3();
        group.getWorldPosition(worldPos);
        this.emitSparks(worldPos, 4);
      }
    });

    // Stage 2 (0.3 to 0.6): Cargo body slides in from back (Z axis)
    const bodyT = Math.max(0, Math.min(1, (t - 0.3) / 0.3));
    if (this.truckBody) {
      const orig = this.originalPositions.get(this.truckBody);
      if (orig) {
        const scatterZ = -8.0 * (1 - bodyT);
        this.truckBody.position.z = orig.position.z + scatterZ;
      }
      if (bodyT > 0.96 && bodyT < 1.0 && Math.random() < 0.15) {
        const worldPos = new THREE.Vector3();
        this.truckBody.getWorldPosition(worldPos);
        this.emitSparks(worldPos, 5);
      }
    }

    // Stage 3 (0.6 to 0.9): Cabin drops from above (Y axis)
    const cabT = Math.max(0, Math.min(1, (t - 0.6) / 0.3));
    if (this.truckCab) {
      const orig = this.originalPositions.get(this.truckCab);
      if (orig) {
        const scatterY = 8.0 * (1 - cabT);
        // Suspension bounce on impact
        let bounce = 0;
        if (cabT > 0.85 && cabT < 1.0) {
          const bt = (cabT - 0.85) / 0.15;
          bounce = Math.sin(bt * Math.PI * 3.5) * 0.15 * (1 - bt);
        }
        this.truckCab.position.y = orig.position.y + scatterY + bounce;
      }
      if (cabT > 0.96 && cabT < 1.0 && Math.random() < 0.15) {
        const worldPos = new THREE.Vector3();
        this.truckCab.getWorldPosition(worldPos);
        this.emitSparks(worldPos, 6);
      }
    }

    // Stage 4 (0.9 to 1.0): Calibration & welding sparks at front cab edges
    if (t > 0.9 && t < 1.0 && Math.random() < 0.25) {
      if (this.truckCab) {
        const pos = new THREE.Vector3(0.6, -0.6, 2.5); // approximate local front corners
        pos.x *= Math.random() < 0.5 ? 1 : -1;
        this.truckModel.localToWorld(pos);
        this.emitSparks(pos, 5);
      }
    }
  }

  update(phase, progress, time, dt) {
    // 1. Volumetric spotlight cones rotation/time update
    this.volumetricLights.forEach(vol => {
      vol.material.uniforms.time.value = time * 0.0015;
    });

    // 2. Dust particles
    this.animateParticles(time, phase === 4 ? 3.0 : 1.0);

    // 3. Sparks physics
    this.updateSparks();

    if (!this.truckModel) return;

    // Reset default render variables
    this.shakeIntensity = 0.0;
    this.gridHelper.visible = true;
    if (this.desertPlane) this.desertPlane.material.opacity = 0.0;

    // Restore standard fog and sky color
    this.scene.background.setHex(0x020305);
    this.scene.fog.color.setHex(0x020305);
    this.scene.fog.density = 0.06;

    // Restore standard sun light
    this.skylight.color.setHex(0x18243c);
    this.skylight.position.set(0, 15, -4);
    this.skylight.intensity = 3.0;

    // 4. Update according to scroll phase
    if (phase === 0) {
      // CHAPTER 1: ENTERING THE WORLD
      this.scatterParts(1.0);
      this.leftDoor.position.x = -1.1;
      this.rightDoor.position.x = 1.1;
      this.fadeLights(0.2);

      // Camera gently orbits outside closed hangar doors
      const orbitRad = 1.5;
      const camX = Math.sin(time * 0.25) * orbitRad;
      const camY = 1.2 + Math.sin(time * 0.2) * 0.25;
      this.camera.position.set(camX, camY, 5.5);
      this.camera.lookAt(0, 1.2, 0);
    } 
    else if (phase === 1) {
      // CHAPTER 2: COMPONENT DISCOVERY
      // Hangar doors slide open based on scroll progress
      this.leftDoor.position.x = -1.1 - progress * 2.2;
      this.rightDoor.position.x = 1.1 + progress * 2.2;
      this.fadeLights(0.2 + progress * 0.8);
      
      this.scatterParts(1.0);

      // Slow zero-G spin for wheels and cabin
      this.wheels.forEach((w, idx) => {
        w.rotation.x += dt * (idx % 2 === 0 ? 0.3 : -0.3);
      });
      if (this.truckCab) {
        this.truckCab.rotation.y = Math.sin(time * 0.3) * 0.08;
      }
      if (this.truckBody) {
        this.truckBody.rotation.y = Math.cos(time * 0.25) * 0.05;
      }

      // Camera flies through opening doors into the hangar
      const camZ = 5.5 - progress * 3.5;
      const camY = 1.2 - progress * 0.2;
      this.camera.position.set(0, camY, camZ);
      this.camera.lookAt(0, 0, 0);
    } 
    else if (phase === 2) {
      // CHAPTER 3: FACTORY CONVERGENCE
      this.leftDoor.position.x = -3.3;
      this.rightDoor.position.x = 3.3;
      this.fadeLights(1.0);

      // Reset rot back to normal before assembly
      if (this.truckCab) this.truckCab.rotation.set(0, 0, 0);
      if (this.truckBody) this.truckBody.rotation.set(0, 0, 0);

      // Scrub parts assembly
      this.setAssemblyProgress(progress);

      // Orbit camera around assembly to show convergence angles
      const angle = progress * Math.PI * 1.5; // rotate 270 degrees
      const radius = 6.0 - progress * 1.5; // fly in
      const camX = Math.sin(angle) * radius;
      const camZ = Math.cos(angle) * radius;
      const camY = 1.5 - progress * 0.5;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(0, -0.25, 0);
    } 
    else if (phase === 3) {
      // CHAPTER 4: THE MACHINE (REVEAL)
      this.leftDoor.position.x = -3.3;
      this.rightDoor.position.x = 3.3;
      this.fadeLights(1.2);
      this.setAssemblyProgress(1.0);

      // Luxury sweep camera from right-quarter to center-low looking up
      const angle = (1 - progress) * 0.8;
      const camX = Math.sin(angle) * 4.2;
      const camZ = Math.cos(angle) * 4.2;
      const camY = 0.5 - (1 - progress) * 0.3;
      this.camera.position.set(camX, camY, camZ);
      this.camera.lookAt(0, 0.1, 0);
    } 
    else if (phase === 4) {
      // CHAPTER 5: DESERT ENDURANCE
      this.setAssemblyProgress(1.0);
      
      // Translate truck along Z axis (move forward)
      const truckZ = -progress * 25.0;
      this.truckModel.position.z = truckZ;

      // Spin wheels at speed
      this.wheels.forEach((w, idx) => {
        w.rotation.x += dt * 9.0 * (idx % 2 === 0 ? 1 : -1);
      });

      // Warm desert colors
      this.skylight.color.setHex(0xffaa55);
      this.skylight.position.set(-15, 8, 10);
      this.skylight.intensity = 5.0;
      
      const desertBgHex = 0x221308;
      this.scene.background.setHex(desertBgHex);
      this.scene.fog.color.setHex(desertBgHex);
      this.scene.fog.density = 0.02;

      this.gridHelper.visible = false;
      if (this.desertPlane) {
        this.desertPlane.material.opacity = Math.min(progress * 2.2, 0.95);
        this.desertPlane.position.z = truckZ - 25.0; // position background plane behind truck
      }

      // Camera chases the truck (driving shot, slight screen vibration)
      const camZ = truckZ + 5.8;
      this.camera.position.set(2.4, 0.9, camZ);
      this.camera.lookAt(0, 0.25, truckZ - 2.5);
      this.shakeIntensity = 0.015; // dirt road vibration
    } 
    else if (phase >= 5) {
      // CHAPTER 6/7: STATS & CTA
      // Truck accelerates off into the horizon
      const finalDesertProgress = 1.0;
      const escapeProgress = Math.max(0, Math.min(1, progress));
      const truckZ = -25.0 - escapeProgress * 45.0;
      this.truckModel.position.z = truckZ;

      this.wheels.forEach((w, idx) => {
        w.rotation.x += dt * 14.0 * (idx % 2 === 0 ? 1 : -1);
      });

      // Fade sky back to dark warehouse ambient
      const bgHex = 0x020305;
      this.scene.background.setHex(bgHex);
      this.scene.fog.color.setHex(bgHex);
      this.scene.fog.density = 0.05;

      this.gridHelper.visible = true;
      if (this.desertPlane) this.desertPlane.material.opacity = Math.max(0, 0.95 - escapeProgress * 2.0);

      // Camera stands still in the center, watching tail-lights fade
      this.camera.position.set(0, 1.0, 0);
      this.camera.lookAt(0, 0.1, truckZ - 3.0);
      this.shakeIntensity = 0.0;
    }
  }

  fadeLights(intensityRatio) {
    this.garageLights.forEach(light => {
      const maxVal = light.color.getHex() === 0xff6b00 ? 400 : 250;
      light.intensity = intensityRatio * maxVal;
    });

    this.volumetricLights.forEach(vol => {
      vol.material.uniforms.opacity.value = intensityRatio * vol.targetOpacity;
    });
  }

  onWindowResize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setSize(this.width, this.height);
  }

  render(time, speedMultiplier = 1.0) {
    // Volumetric shader update
    this.volumetricLights.forEach(vol => {
      vol.material.uniforms.time.value = time * 0.0015;
    });

    // Animate drift dust particles
    this.animateParticles(time, speedMultiplier);

    // Update active sparks particles
    this.updateSparks();

    // Camera shake offset effect during render
    const basePos = this.camera.position.clone();
    if (this.shakeIntensity > 0.0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.z += (Math.random() - 0.5) * this.shakeIntensity;
    }

    this.renderer.render(this.scene, this.camera);
    
    // Revert camera position back to GSAP coordinates
    this.camera.position.copy(basePos);
  }

  animateParticles(time, speedMultiplier = 1.0) {
    if (!this.dustParticles) return;

    const positions = this.dustParticles.geometry.attributes.position.array;
    
    for (let i = 0; i < this.numDust; i++) {
      positions[i * 3] += this.dustSpeeds[i * 3] * speedMultiplier;
      positions[i * 3 + 1] += this.dustSpeeds[i * 3 + 1];
      positions[i * 3 + 2] += this.dustSpeeds[i * 3 + 2] * speedMultiplier - (speedMultiplier > 1.5 ? 0.03 * speedMultiplier : 0);

      // Recycle boundaries
      if (positions[i * 3 + 1] > 6.0) {
        positions[i * 3 + 1] = -0.8;
      }
      if (Math.abs(positions[i * 3]) > 7.5) {
        positions[i * 3] = (Math.random() - 0.5) * 15;
      }
      if (positions[i * 3 + 2] < -7.5) {
        positions[i * 3 + 2] = 7.5;
      } else if (positions[i * 3 + 2] > 7.5) {
        positions[i * 3 + 2] = -7.5;
      }
    }

    this.dustParticles.geometry.attributes.position.needsUpdate = true;
  }
}
