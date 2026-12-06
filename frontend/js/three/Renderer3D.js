import * as THREE from '../vendor/three.module.js';
import { EffectComposer } from '../vendor/postprocessing/EffectComposer.js';
import { RenderPass } from '../vendor/postprocessing/RenderPass.js';
import { UnrealBloomPass } from '../vendor/postprocessing/UnrealBloomPass.js';
import { OutputPass } from '../vendor/postprocessing/OutputPass.js';
import { TextureFactory } from './TextureFactory.js';
import { CharacterRig3D } from './CharacterRig3D.js';
import { WorldBuilder3D, to3DX, to3DY } from './WorldBuilder3D.js';

function detectMobileDevice() {
  if (typeof window === 'undefined') return false;
  return (
    /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent || '') ||
    window.matchMedia?.('(pointer: coarse)').matches ||
    window.innerWidth <= 900
  );
}

const LEVEL_PALETTES = {
  1: { bg: 0x061326, fog: 0x0b213b, hemiSky: 0x6ad4f5, hemiGround: 0x0c1e33, dir: 0xffdfba, rim: 0x29ffd4 },
  2: { bg: 0x050a1c, fog: 0x0b1533, hemiSky: 0x5caeff, hemiGround: 0x0b132b, dir: 0xd9eeff, rim: 0x8f6bff },
  3: { bg: 0x08101c, fog: 0x111f30, hemiSky: 0x62c5e8, hemiGround: 0x121b29, dir: 0xffc994, rim: 0xff8a3d },
  4: { bg: 0x090b1c, fog: 0x131636, hemiSky: 0x7c8dff, hemiGround: 0x14122b, dir: 0xffe2a8, rim: 0xb366ff },
  5: { bg: 0x10071c, fog: 0x1b0e30, hemiSky: 0x9b7dff, hemiGround: 0x180b26, dir: 0xffcfa3, rim: 0xff4da6 },
};

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.webglReady = false;
    this.isMobile = detectMobileDevice();
    this.bloomEnabled = !this.isMobile;
    this.snowCount = this.isMobile ? 280 : 900;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: !this.isMobile,
        powerPreference: 'high-performance',
      });
      // Mobile phones get DPR 1.0 + zero shadow/bloom overhead for smooth 60 FPS
      this.renderer.setPixelRatio(this.isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25));
      this.renderer.setSize(1280, 720, false);
      this.renderer.shadowMap.enabled = !this.isMobile;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 0.96;
      this.webglReady = true;
    } catch (err) {
      console.warn('WebGL initialization failed; falling back gracefully:', err);
      return;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071529);
    this.scene.fog = new THREE.FogExp2(0x0c213b, 0.017);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 180);
    this.camera.position.set(6, 9.5, 15);

    this.textures = new TextureFactory().getAll();
    this.worldBuilder = new WorldBuilder3D(this.textures, { isMobile: this.isMobile });
    this.characterRig = new CharacterRig3D({ isMobile: this.isMobile });

    this._setupEnvironmentReflections();
    this._setupGlobalLights();
    this._setupStarfieldAndSky();
    this._setupSnowField();
    this._setupMenuShowcase();
    if (!this.isMobile) {
      this._setupPostProcessing();
    }

    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));

    // Subtle pointer parallax on the landing page diorama
    this._pointerNdc = { x: 0, y: 0 };
    window.addEventListener('pointermove', (e) => {
      this._pointerNdc.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
      this._pointerNdc.y = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
    });

    this.activeLevelGroup = null;
    this.activeHandles = null;
    this.activeLevelId = null;
    this._clockTime = 0;
    this._camPos = new THREE.Vector3(4, 8, 17);
    this._camLook = new THREE.Vector3(4, 7, 0);
    this._snapCamera = true;
    this._shockwaves3D = [];
    this._lastFlashPulse = 0;
  }

  _setupPostProcessing() {
    const w = this.canvas.parentElement?.clientWidth || 1280;
    const h = this.canvas.parentElement?.clientHeight || 720;
    this.composer = new EffectComposer(this.renderer);
    this.renderPass = new RenderPass(this.scene, this.camera);
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(w, h),
      0.28, // Crisp HDR glow without washing out bright snow surfaces
      0.55,
      0.86  // High threshold so only vivid emissives glow
    );
    this.outputPass = new OutputPass();
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.outputPass);
  }

  setBloomEnabled(enabled) {
    this.bloomEnabled = Boolean(enabled);
    if (this.bloomEnabled && !this.composer) {
      this._setupPostProcessing();
    }
  }

  stepDownQuality() {
    this.bloomEnabled = false;
    this.renderer?.setPixelRatio(1.0);
  }

  handleResize() {
    if (!this.webglReady) return;
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent?.clientWidth || window.innerWidth);
    const h = Math.max(240, parent?.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.fov = w < h ? 58 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.composer) {
      this.composer.setSize(w, h);
    }
    if (this.bloomPass) {
      this.bloomPass.setSize(w, h);
    }
  }

  _setupEnvironmentReflections() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x2b8ac4);

    const skyLight = new THREE.Mesh(
      new THREE.SphereGeometry(20, 14, 10),
      new THREE.MeshBasicMaterial({ color: 0x4fc3f7, side: THREE.BackSide })
    );
    const auroraStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 8),
      new THREE.MeshBasicMaterial({ color: 0x52ffd8, side: THREE.DoubleSide })
    );
    auroraStrip.position.set(0, 10, -8);
    const sunSpot = new THREE.Mesh(
      new THREE.SphereGeometry(4, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff3d9 })
    );
    sunSpot.position.set(-10, 12, 8);
    envScene.add(skyLight, auroraStrip, sunSpot);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    pmrem.dispose();
  }

  _setupStarfieldAndSky() {
    // Radiant Bright Sky Backdrop Sphere (glowing cyan, cobalt, and warm horizon)
    const skySphere = new THREE.Mesh(
      new THREE.SphereGeometry(120, 20, 14),
      new THREE.MeshBasicMaterial({
        map: this.textures.skyGradient,
        side: THREE.BackSide,
        fog: false,
      })
    );
    this.scene.add(skySphere);
    this.skySphere = skySphere;

    const starGeom = new THREE.BufferGeometry();
    const starCount = 320;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      pos[i * 3] = (Math.random() - 0.2) * 180;
      pos[i * 3 + 1] = 15 + Math.random() * 44;
      pos[i * 3 + 2] = -44 - Math.random() * 32;
    }
    starGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xffffff,
      size: 0.26,
      transparent: true,
      opacity: 0.72,
      fog: false,
    });
    this.scene.add(new THREE.Points(starGeom, starMat));
  }

  _setupGlobalLights() {
    const hemi = new THREE.HemisphereLight(0x9be2ff, 0x1c4c70, 1.15);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const dir = new THREE.DirectionalLight(0xffe8c7, 1.75);
    dir.position.set(-14, 24, 14);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 512;
    dir.shadow.mapSize.height = 512;
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 65;
    const d = 16;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.scene.add(dir);
    this.dirLight = dir;
    this.scene.add(dir.target);

    const rim = new THREE.DirectionalLight(0xc270ff, 1.35);
    rim.position.set(12, 14, -12);
    this.scene.add(rim);
    this.rimLight = rim;

    this.flashLight = new THREE.PointLight(0xa27aff, 0, 24, 1.15);
    this.scene.add(this.flashLight);
  }

  _setupSnowField() {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(this.snowCount * 3);
    for (let i = 0; i < this.snowCount; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = Math.random() * 26 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.textures.snowParticle,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(geom, mat);
    this.scene.add(this.snowPoints);
  }

  _setupMenuShowcase() {
    this.menuGroup = new THREE.Group();

    // Foreground cliff bastion where Lyra stands
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(10.5, 5.2, 4.6),
      this.worldBuilder.mats.rock
    );
    ridge.position.set(0.5, -2.4, 0);
    ridge.receiveShadow = true;
    this.menuGroup.add(ridge);

    const snowTop = new THREE.Mesh(
      new THREE.BoxGeometry(10.7, 0.3, 4.8),
      this.worldBuilder.mats.snow
    );
    snowTop.position.set(0.5, 0.22, 0);
    snowTop.receiveShadow = true;
    this.menuGroup.add(snowTop);

    // Sweeping diagonal suspension bridge extending into the background gorge (living 3D gameplay preview!)
    const bridgeGroup = new THREE.Group();
    bridgeGroup.position.set(3.2, 0.28, -0.8);
    bridgeGroup.rotation.y = 0.42;
    this.menuBridgePlanks = [];
    for (let i = 0; i < 14; i += 1) {
      const pMat = this.worldBuilder.mats.timber.clone();
      pMat.emissive.setHex(0x168a84);
      pMat.emissiveIntensity = 0.35;
      const plank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 1.5), pMat);
      plank.position.set(i * 0.58, -Math.sin((i / 13) * Math.PI) * 0.35, 0);
      bridgeGroup.add(plank);
      this.menuBridgePlanks.push({ mesh: plank, mat: pMat });
    }
    for (const pz of [-0.75, 0.75]) {
      const cableCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-0.3, 1.15, pz),
        new THREE.Vector3(3.8, 0.45, pz),
        new THREE.Vector3(7.9, 1.25, pz),
      ]);
      const cable = new THREE.Mesh(
        new THREE.TubeGeometry(cableCurve, 18, 0.035, 6, false),
        this.worldBuilder.mats.metal
      );
      bridgeGroup.add(cable);
    }
    this.menuGroup.add(bridgeGroup);

    // Living Stroboscope Pedestal right on the landing ridge beside Lyra
    const menuStrobe = new THREE.Group();
    menuStrobe.position.set(1.25, 0.37, -0.45);
    const msBase = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 0.9, 8), this.worldBuilder.mats.metal);
    msBase.position.y = 0.45;
    const msRing = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 8, 22), this.worldBuilder.mats.violetGlow);
    msRing.position.y = 1.15;
    const msDisc = new THREE.Group();
    msDisc.position.y = 1.15;
    for (let b = 0; b < 4; b += 1) {
      const bl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.1, 0.06), this.worldBuilder.mats.brass);
      const ang = (b * Math.PI) / 2;
      bl.position.set(Math.cos(ang) * 0.18, Math.sin(ang) * 0.18, 0);
      bl.rotation.z = ang;
      msDisc.add(bl);
    }
    menuStrobe.add(msBase, msRing, msDisc);
    this.menuGroup.add(menuStrobe);
    this.menuStrobeDisc = msDisc;

    // Stone parapet towers + glowing lanterns & warm amber brazier
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.68, 2.3, 0.68), this.worldBuilder.mats.rock);
    tower.position.set(3.4, 1.2, -1.4);
    tower.castShadow = true;
    this.menuGroup.add(tower);

    const towerLantern = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.18, 0),
      this.worldBuilder.mats.cyanGlow
    );
    towerLantern.position.set(3.4, 2.55, -1.4);
    this.menuGroup.add(towerLantern);

    const brazierFlame = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.2, 0),
      this.worldBuilder.mats.amberGlow
    );
    brazierFlame.position.set(1.0, 1.15, -1.3);
    this.menuGroup.add(brazierFlame);
    const brazierPost = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.09, 0.9, 8),
      this.worldBuilder.mats.metal
    );
    brazierPost.position.set(1.0, 0.6, -1.3);
    this.menuGroup.add(brazierPost);

    const warmLight = new THREE.PointLight(0xff9e44, 2.4, 7);
    warmLight.position.set(1.0, 1.25, -1.0);
    this.menuGroup.add(warmLight);

    // Distant sculpted mountain cliff & sanctuary portal + rotating monumental gear
    const cliff = new THREE.Mesh(
      new THREE.ConeGeometry(18, 38, 6),
      this.worldBuilder.mats.cliffFace
    );
    cliff.position.set(7.5, 8, -15);
    this.menuGroup.add(cliff);

    const farPortalRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.15, 0.08, 10, 28),
      this.worldBuilder.mats.tealGlow
    );
    farPortalRing.position.set(8.6, 2.2, -4.4);
    farPortalRing.rotation.y = -0.35;
    const farHearth = new THREE.Mesh(
      new THREE.PlaneGeometry(1.6, 2.5),
      new THREE.MeshBasicMaterial({ color: 0xffbe6b, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    farHearth.position.set(8.6, 1.9, -4.5);
    farHearth.rotation.y = -0.35;
    this.menuGroup.add(farPortalRing, farHearth);
    this.menuPortalRing = farPortalRing;

    // Sweeping 3D Volumetric Searchlight Beam over the landing diorama
    const spotPivot = new THREE.Group();
    spotPivot.position.set(3.8, 8.2, -2.8);
    const spotConeGeom = new THREE.ConeGeometry(2.6, 12, 20, 1, true);
    spotConeGeom.translate(0, -6, 0);
    const spotCone = new THREE.Mesh(
      spotConeGeom,
      new THREE.MeshBasicMaterial({
        color: 0x68e1f2,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    spotPivot.add(spotCone);
    this.menuGroup.add(spotPivot);
    this.menuSpotlight = spotPivot;

    // Giant rotating clockwork gear behind the bastion with cyan target arc + amber needle
    const menuGearWrap = new THREE.Group();
    menuGearWrap.position.set(4.8, 3.3, -4.2);
    const mgArc = new THREE.Mesh(
      new THREE.TorusGeometry(1.78, 0.09, 8, 24, 0.9),
      this.worldBuilder.mats.cyanGlow
    );
    mgArc.rotation.z = Math.PI / 2 - 0.45;
    mgArc.position.z = 0.2;
    menuGearWrap.add(mgArc);

    const menuGear = new THREE.Group();
    const mgRim = new THREE.Mesh(new THREE.TorusGeometry(1.45, 0.22, 10, 28), this.worldBuilder.mats.metal);
    const mgBrass = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.08, 8, 24), this.worldBuilder.mats.brass);
    const mgNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.45, 4), this.worldBuilder.mats.amberGlow);
    mgNeedle.rotation.z = -Math.PI / 2;
    mgNeedle.position.set(1.62, 0, 0.22);
    menuGear.add(mgRim, mgBrass, mgNeedle);
    for (let s = 0; s < 6; s += 1) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(2.7, 0.14, 0.16), this.worldBuilder.mats.metal);
      sp.rotation.z = (s * Math.PI) / 6;
      menuGear.add(sp);
    }
    menuGearWrap.add(menuGear);
    this.menuGroup.add(menuGearWrap);
    this.menuGear = menuGear;
    this._menuLastShockTime = -2;

    // Bright colorful aurora ribbons on the landing diorama
    const auroraColors = [0x38ffd8, 0xd075ff, 0xffc675];
    for (let b = 0; b < 3; b += 1) {
      const aurora = new THREE.Mesh(
        new THREE.PlaneGeometry(38, 4.8, 24, 1),
        new THREE.MeshBasicMaterial({
          color: auroraColors[b],
          transparent: true,
          opacity: 0.28 - b * 0.04,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      aurora.position.set(3, 10 + b * 2.4, -18 - b * 2);
      aurora.rotation.x = 0.45;
      this.menuGroup.add(aurora);
    }

    for (let r = 0; r < 2; r += 1) {
      const ray = new THREE.Mesh(
        new THREE.ConeGeometry(5.5, 36, 16, 1, true),
        new THREE.MeshBasicMaterial({
          color: 0x9ce6ff,
          transparent: true,
          opacity: 0.085,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      ray.position.set(1.5 + r * 5.2, 12, -5.5);
      ray.rotation.z = -0.48;
      this.menuGroup.add(ray);
    }

    // Heroine Lyra standing proudly on the right-center foreground
    const showcaseChar = new CharacterRig3D({ isMobile: this.isMobile });
    showcaseChar.root.position.set(2.25, 0.37, 0.42);
    showcaseChar.root.rotation.y = -0.52;
    this.menuGroup.add(showcaseChar.root);
    this.menuChar = showcaseChar;

    this.scene.add(this.menuGroup);
  }

  _spawnShockwave3D(x, y, z, colorHex = 0x927aff) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.075, 10, 32), mat);
    mesh.position.set(x, y, z);
    this.scene.add(mesh);
    this._shockwaves3D.push({ mesh, mat, life: 0.65, maxLife: 0.65 });
  }

  _updateShockwaves3D(dt) {
    for (let i = this._shockwaves3D.length - 1; i >= 0; i -= 1) {
      const sw = this._shockwaves3D[i];
      sw.life -= dt;
      if (sw.life <= 0) {
        this.scene.remove(sw.mesh);
        sw.mesh.geometry.dispose();
        sw.mat.dispose();
        this._shockwaves3D.splice(i, 1);
      } else {
        const progress = 1 - sw.life / sw.maxLife;
        const scale = 1 + progress * 14;
        sw.mesh.scale.set(scale, scale, 1);
        sw.mat.opacity = (1 - progress) * 0.85;
      }
    }
  }

  _renderFrame() {
    if (this.bloomEnabled && this.composer) {
      try {
        this.composer.render();
        return;
      } catch (err) {
        console.warn('Bloom composer fallback to standard WebGL render:', err);
        this.bloomEnabled = false;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }

  renderMenuBackdrop(dt) {
    if (!this.webglReady) return;
    this._clockTime += dt;
    this.menuGroup.visible = true;
    if (this.skySphere) this.skySphere.visible = true;
    this.scene.background.setHex(0x1b6ea6);
    this.scene.fog.color.setHex(0x287eb0);
    this.scene.fog.density = 0.012;
    if (this.activeLevelGroup) this.activeLevelGroup.visible = false;
    this.characterRig.root.visible = false;

    // Living 4.2s loop on Landing Page: Lyra periodically flashes her staff, freezes the gear, and ripples the bridge!
    const cycle = this._clockTime % 4.2;
    const isFlashing = cycle >= 2.2 && cycle <= 2.65;
    const isBridgeLocked = cycle >= 2.25 && cycle <= 3.75;

    if (isFlashing && this._clockTime - this._menuLastShockTime > 2.5) {
      this._menuLastShockTime = this._clockTime;
      this._spawnShockwave3D(2.1, 1.55, 0.45, 0x927aff);
    }
    this._updateShockwaves3D(dt);

    this.menuChar.update(dt, {
      facing: -1,
      vx: 0,
      anim: { state: isFlashing ? 'flash' : 'idle', time: this._clockTime },
    }, -32);

    if (this.menuStrobeDisc) this.menuStrobeDisc.rotation.z += dt * (isBridgeLocked ? 0.6 : 3.2);
    if (this.menuGear && !isBridgeLocked) this.menuGear.rotation.z -= dt * 0.72;
    if (this.menuPortalRing) this.menuPortalRing.rotation.z += dt * 1.1;
    if (this.menuSpotlight) this.menuSpotlight.rotation.z = Math.sin(this._clockTime * 0.85) * 0.42;

    if (this.menuBridgePlanks) {
      const waveT = (cycle - 2.2) * 1.4;
      this.menuBridgePlanks.forEach((pItem, idx) => {
        const lit = isBridgeLocked && waveT > idx / 14;
        pItem.mat.emissive.setHex(lit ? 0x29ffd4 : 0x16605c);
        pItem.mat.emissiveIntensity = lit ? 1.4 : 0.25;
      });
    }

    const parX = this._pointerNdc.x * 0.45;
    const parY = this._pointerNdc.y * 0.25;
    const isPortrait = this.camera.aspect < 1;

    this.camera.position.set(
      Math.sin(this._clockTime * 0.28) * 0.45 + (isPortrait ? 2.1 : 0.45) + parX,
      2.15 + Math.cos(this._clockTime * 0.34) * 0.12 - parY,
      isPortrait ? 7.6 : 6.2
    );
    this.camera.lookAt(isPortrait ? 2.1 : 1.55, 1.4, -0.5);

    this._updateSnow(dt, 1.5, 1.5, 0.45, -24);
    this._renderFrame();
  }

  _ensureLevelBuilt(levelScene) {
    if (this.activeLevelId === levelScene.id && this.activeLevelGroup) {
      return;
    }
    if (this.activeLevelGroup) {
      this.scene.remove(this.activeLevelGroup);
    }
    const { group, handles } = this.worldBuilder.buildLevelGroup(levelScene);
    this.activeLevelGroup = group;
    this.activeHandles = handles;
    this.activeLevelId = levelScene.id;
    this.scene.add(group);
    this.scene.add(this.characterRig.root);
    this._snapCamera = true;
  }

  renderLevel(levelScene, camera2D, _particles, dt, windForce = 0) {
    if (!this.webglReady) return;
    this._clockTime += dt;
    this.menuGroup.visible = false;
    this._ensureLevelBuilt(levelScene);
    this.activeLevelGroup.visible = true;
    this.characterRig.root.visible = true;

    const pal = LEVEL_PALETTES[levelScene.id] || LEVEL_PALETTES[1];
    this.scene.background.setHex(pal.bg);
    this.scene.fog.color.setHex(pal.fog);
    this.hemiLight.color.setHex(pal.hemiSky);
    this.hemiLight.groundColor.setHex(pal.hemiGround);
    this.dirLight.color.setHex(pal.dir);
    if (this.rimLight) this.rimLight.color.setHex(pal.rim);

    const dark = levelScene.ambientDarkness ?? 0.35;
    this.hemiLight.intensity = 1.05 - dark * 0.35;
    this.dirLight.intensity = 1.75 - dark * 0.45;
    this.scene.fog.density = 0.015 + (levelScene.stormIntensity ?? 0.25) * 0.014;
    if (this.skySphere) {
      // Keep the bright gradient sky visible on the Main Menu, and deep rich dark palettes during levels
      this.skySphere.visible = false;
      this.skySphere.position.x = levelScene.player ? to3DX(levelScene.player.x) : 0;
    }

    const p = levelScene.player;
    if (p) {
      const px = to3DX(p.x + p.w * 0.5);
      const py = to3DY(p.y + p.h) + 0.04;
      // Smoothly walk straight into the warm Home Sanctuary doorway (z: 0.25 -> -0.5) on victory!
      const enterProgress = levelScene.enterHomeProgress ?? 0;
      const pz = 0.25 - enterProgress * 0.75;
      this.characterRig.root.position.set(px, py, pz);
      this.characterRig.root.scale.setScalar(1 - enterProgress * 0.12);
      this.characterRig.update(dt, p, windForce);

      this.dirLight.position.set(px - 12, py + 20, 14);
      this.dirLight.target.position.set(px, py, 0);
    }

    const curFlash = levelScene.flashPulse ?? 0;
    if (curFlash > this._lastFlashPulse + 0.2 && p) {
      this._spawnShockwave3D(
        to3DX(p.x + p.w * 0.5),
        to3DY(p.y + p.h * 0.5),
        0.35,
        curFlash > 0.8 ? 0x927aff : 0x29c9b5
      );
    }
    this._lastFlashPulse = curFlash;
    this._updateShockwaves3D(dt);

    for (const g of levelScene.gears) {
      const h = this.activeHandles.gears.get(g.id);
      if (!h) continue;
      h.wheel.rotation.z = -g.angle;
      h.freezeHalo.visible = g.frozen;
      if (g.frozen) {
        h.rimMat.emissive.setHex(0x168077);
        h.rimMat.emissiveIntensity = 1.1;
        h.pointerMat.color.setHex(0x29ffca);
        h.goodMat.color.setHex(0x29ffca);
      } else {
        h.rimMat.emissive.setHex(0x112a3d);
        h.rimMat.emissiveIntensity = 0.35;
        const near = g.isNearSafeWindow();
        h.pointerMat.color.setHex(near ? 0xffffff : 0xff9a2e);
        h.goodMat.color.setHex(near ? 0x29ffca : 0x4ef2ff);
      }
    }

    for (const s of levelScene.stroboscopes) {
      const h = this.activeHandles.stroboscopes.get(s.id);
      if (!h) continue;
      h.disc.rotation.z = -s.shutterAngle;
      const colorHex = s.flashTimer > 0 ? 0xffffff : s.activeGlow ? 0x29c9b5 : 0x927aff;
      h.ringMat.emissive.setHex(colorHex);
      h.coreMat.emissive.setHex(colorHex);
      if (h.light) {
        h.light.color.setHex(colorHex);
        h.light.intensity = s.flashTimer > 0 ? 7.5 : 1.8;
      }
    }

    for (const b of levelScene.bridges) {
      const h = this.activeHandles.bridges.get(b.id);
      if (!h) continue;
      const count = h.segs.length;
      const jitter = b.state === 'WARNING' ? Math.sin(this._clockTime * 35) * 0.08 : 0;
      for (let i = 0; i < count; i += 1) {
        const seg = h.segs[i];
        const segProg = Math.max(0, Math.min(1, b.extension * count - i));
        seg.group.visible = segProg > 0.02;
        if (seg.group.visible) {
          seg.group.scale.x = Math.max(0.05, segProg);
          seg.group.position.y = -0.22 + (1 - segProg) * -0.5 + jitter;
          if (b.state === 'WARNING') {
            seg.mat.emissive.setHex(0xffb45c);
            seg.mat.emissiveIntensity = 1.5;
          } else {
            seg.mat.emissive.setHex(0x168a84);
            seg.mat.emissiveIntensity = 0.75;
          }
        }
      }
    }

    for (const sp of levelScene.spotlights) {
      const h = this.activeHandles.spotlights.get(sp.id);
      if (!h) continue;
      h.rig.rotation.z = -sp.angle;
    }

    for (const c of levelScene.cornices) {
      const h = this.activeHandles.cornices.get(c.id);
      if (!h) continue;
      h.mesh.visible = c.state !== 'COLLAPSED' || c.mode === 'avalanche';
      h.warnDiamond.visible = c.state === 'WARNING';
      if (c.state === 'WARNING') {
        h.mesh.position.x = h.baseX + (Math.random() - 0.5) * 0.14;
        h.mat.emissive.setHex(0x8a4808);
        h.mat.emissiveIntensity = 0.9;
      } else {
        h.mesh.position.x = h.baseX;
        h.mat.emissive.setHex(0x000000);
        h.mat.emissiveIntensity = 0;
      }
    }

    for (const fi of levelScene.fallingIce) {
      const h = this.activeHandles.fallingIce.get(fi.id);
      if (!h) continue;
      h.mesh.visible = fi.state !== 'SHATTERED';
      const jitter = fi.state === 'SHAKING' ? (Math.random() - 0.5) * 0.12 : 0;
      h.mesh.position.set(to3DX(fi.x + fi.w * 0.5) + jitter, to3DY(fi.y + fi.h * 0.5), 0);
      h.mat.emissive.setHex(fi.state === 'SHAKING' ? 0xffb45c : 0x0b3a52);
    }

    for (const cp of levelScene.checkpoints) {
      const h = this.activeHandles.checkpoints.get(cp.id);
      if (!h) continue;
      h.orb.rotation.y += dt * 2.4;
      if (cp.activated) {
        h.orbMat.emissive.setHex(0x29c9b5);
        if (h.light) {
          h.light.color.setHex(0x29c9b5);
          h.light.intensity = 2.6;
        }
      }
    }

    if (this.activeHandles.exitPortal) {
      this.activeHandles.exitPortal.ringOuter.rotation.z += dt * 1.1;
      this.activeHandles.exitPortal.ringInner.rotation.z -= dt * 1.7;
      this.activeHandles.exitPortal.beaconLight.intensity = 4.0 + Math.sin(this._clockTime * 3.5) * 0.8;
    }

    // Dynamic Step-by-Step 3D Guide Arrow on Level 01
    if (this.activeHandles.guideArrow && p) {
      const arrow = this.activeHandles.guideArrow;
      const b1 = levelScene.bridges[0];
      const bob = Math.sin(this._clockTime * 5) * 0.25;
      if (b1 && b1.isSolid() && p.x < 1100) {
        // Step 3: Cross locked bridge ->
        arrow.position.set(to3DX(920), to3DY(395) + bob, 0.35);
        arrow.rotation.z = Math.PI / 2;
      } else if (p.x >= 1100) {
        // Step 4: Enter Home Sanctuary ↓
        arrow.position.set(to3DX(1822), to3DY(240) + bob, 0.35);
        arrow.rotation.z = 0;
      } else if (p.x >= 470) {
        // Step 2: Stand at Stroboscope Pedestal & Flash ↓
        arrow.position.set(to3DX(720), to3DY(355) + bob, 0.35);
        arrow.rotation.z = 0;
      } else {
        // Step 1: Jump across first gap ->
        arrow.position.set(to3DX(465), to3DY(420) + bob, 0.35);
        arrow.rotation.z = Math.PI / 2;
      }
    }

    for (let i = 0; i < this.activeHandles.brazierFlames.length; i += 1) {
      const f = this.activeHandles.brazierFlames[i];
      f.rotation.y += dt * 2.5;
      const pulse = 1 + Math.sin(this._clockTime * 8 + i) * 0.15;
      f.scale.set(pulse, 1.3 * pulse, pulse);
    }

    if (curFlash > 0.01 && p) {
      this.flashLight.position.set(to3DX(p.x), to3DY(p.y) + 2, 3);
      this.flashLight.intensity = curFlash * 26;
    } else {
      this.flashLight.intensity = 0;
    }

    for (let i = 0; i < this.activeHandles.auroraMeshes.length; i += 1) {
      this.activeHandles.auroraMeshes[i].position.y =
        22 + i * 2.8 + Math.sin(this._clockTime * 0.75 + i) * 0.65;
    }

    const px = p ? to3DX(p.x + p.w * 0.5) : to3DX(camera2D.x + 640);
    const py = p ? to3DY(p.y + p.h) : to3DY(camera2D.y + 480);
    const isPortrait = this.camera.aspect < 1;
    const lookAheadX = p ? (p.facing >= 0 ? (isPortrait ? 1.8 : 2.5) : (isPortrait ? -1.8 : -2.5)) : 0;
    const distZ = (isPortrait ? 22.5 : 17.5) / Math.max(0.85, camera2D.zoom);

    const targetLookX = px + lookAheadX + to3DX(camera2D.shakeOffsetX);
    const targetLookY = py + 2.35 + to3DX(camera2D.shakeOffsetY);
    const targetCamX = targetLookX;
    const targetCamY = targetLookY + 1.45;

    if (this._snapCamera) {
      this._camLook.set(targetLookX, targetLookY, -0.35);
      this._camPos.set(targetCamX, targetCamY, distZ);
      this._snapCamera = false;
    } else {
      const follow = 1 - Math.exp(-8.5 * Math.max(0.001, dt));
      this._camLook.x += (targetLookX - this._camLook.x) * follow;
      this._camLook.y += (targetLookY - this._camLook.y) * follow;
      this._camPos.x += (targetCamX - this._camPos.x) * follow;
      this._camPos.y += (targetCamY - this._camPos.y) * follow;
      this._camPos.z += (distZ - this._camPos.z) * follow;
    }

    this.camera.position.copy(this._camPos);
    this.camera.lookAt(this._camLook);

    this._updateSnow(dt, this._camLook.x, this._camLook.y, levelScene.stormIntensity ?? 0.3, windForce);
    this._renderFrame();
  }

  _updateSnow(dt, centerX, centerY, stormIntensity, windForce) {
    const pos = this.snowPoints.geometry.attributes.position.array;
    const speedY = 2.8 + stormIntensity * 4.5;
    const driftX = windForce * 0.045 - 0.65;
    for (let i = 0; i < this.snowCount; i += 1) {
      const idx = i * 3;
      pos[idx] += driftX * dt;
      pos[idx + 1] -= speedY * dt;

      if (pos[idx + 1] < centerY - 13) {
        pos[idx + 1] = centerY + 15;
        pos[idx] = centerX + (Math.random() - 0.5) * 48;
      }
      if (pos[idx] < centerX - 25) pos[idx] += 50;
      if (pos[idx] > centerX + 25) pos[idx] -= 50;
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;
  }

  invalidateLevelCache() {
    this.activeLevelId = null;
    this._snapCamera = true;
  }
}
