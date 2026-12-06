import * as THREE from '../vendor/three.module.js';
import { TextureFactory } from './TextureFactory.js';
import { CharacterRig3D } from './CharacterRig3D.js';
import { WorldBuilder3D, to3DX, to3DY } from './WorldBuilder3D.js';

const SNOW_COUNT = 1800;

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.webglReady = false;

    try {
      this.renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        powerPreference: 'high-performance',
      });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.setSize(1280, 720, false);
      this.renderer.shadowMap.enabled = true;
      this.renderer.shadowMap.type = THREE.PCFShadowMap;
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.18;
      this.webglReady = true;
    } catch (err) {
      console.warn('WebGL initialization failed; falling back gracefully:', err);
      return;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x061626);
    this.scene.fog = new THREE.FogExp2(0x0b253b, 0.019);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 180);
    this.camera.position.set(6, 9.5, 15);
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));

    this.textures = new TextureFactory().getAll();
    this.worldBuilder = new WorldBuilder3D(this.textures);
    this.characterRig = new CharacterRig3D();

    this._setupEnvironmentReflections();
    this._setupGlobalLights();
    this._setupStarfieldAndSky();
    this._setupSnowField();
    this._setupMenuShowcase();

    this.activeLevelGroup = null;
    this.activeHandles = null;
    this.activeLevelId = null;
    this._clockTime = 0;
    this._camPos = new THREE.Vector3(4, 8, 15);
    this._camLook = new THREE.Vector3(4, 7, 0);
    this._snapCamera = true;
    this._shockwaves3D = [];
    this._lastFlashPulse = 0;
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
  }

  _setupEnvironmentReflections() {
    // Procedural alpine aurora PMREM so ice, brass gears, and armor reflect sky light naturally
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0b253c);

    const skyLight = new THREE.Mesh(
      new THREE.SphereGeometry(20, 16, 12),
      new THREE.MeshBasicMaterial({ color: 0x1c597a, side: THREE.BackSide })
    );
    const auroraStrip = new THREE.Mesh(
      new THREE.PlaneGeometry(30, 8),
      new THREE.MeshBasicMaterial({ color: 0x39dbc5, side: THREE.DoubleSide })
    );
    auroraStrip.position.set(0, 10, -8);
    const sunSpot = new THREE.Mesh(
      new THREE.SphereGeometry(3, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xdff6ff })
    );
    sunSpot.position.set(-10, 12, 8);
    envScene.add(skyLight, auroraStrip, sunSpot);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    pmrem.dispose();
  }

  _setupStarfieldAndSky() {
    const starGeom = new THREE.BufferGeometry();
    const starCount = 450;
    const pos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i += 1) {
      pos[i * 3] = (Math.random() - 0.2) * 180;
      pos[i * 3 + 1] = 14 + Math.random() * 48;
      pos[i * 3 + 2] = -42 - Math.random() * 35;
    }
    starGeom.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xe6f8ff,
      size: 0.24,
      transparent: true,
      opacity: 0.78,
      fog: false,
    });
    this.scene.add(new THREE.Points(starGeom, starMat));
  }

  _setupGlobalLights() {
    const hemi = new THREE.HemisphereLight(0x9be2ff, 0x0a1c2e, 1.05);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    const dir = new THREE.DirectionalLight(0xd9f4ff, 2.35);
    dir.position.set(-14, 24, 14);
    dir.castShadow = true;
    dir.shadow.mapSize.width = 1024;
    dir.shadow.mapSize.height = 1024;
    dir.shadow.camera.near = 2;
    dir.shadow.camera.far = 70;
    const d = 18;
    dir.shadow.camera.left = -d;
    dir.shadow.camera.right = d;
    dir.shadow.camera.top = d;
    dir.shadow.camera.bottom = -d;
    this.scene.add(dir);
    this.dirLight = dir;
    this.scene.add(dir.target);

    const rim = new THREE.DirectionalLight(0x927aff, 0.8);
    rim.position.set(12, 14, -12);
    this.scene.add(rim);

    this.flashLight = new THREE.PointLight(0x927aff, 0, 24, 1.15);
    this.scene.add(this.flashLight);
  }

  _setupSnowField() {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 48;
      positions[i * 3 + 1] = Math.random() * 26 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 22;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.24,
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

    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(11, 4.5, 4.2),
      this.worldBuilder.mats.rock
    );
    ridge.position.set(0, -2.05, 0);
    ridge.receiveShadow = true;
    this.menuGroup.add(ridge);

    const snowTop = new THREE.Mesh(
      new THREE.BoxGeometry(11.2, 0.3, 4.4),
      this.worldBuilder.mats.snow
    );
    snowTop.position.set(0, 0.2, 0);
    snowTop.receiveShadow = true;
    this.menuGroup.add(snowTop);

    // Stone bridge parapet tower + suspension cables behind Lyra on the menu
    const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 2.2, 0.65), this.worldBuilder.mats.rock);
    tower.position.set(3.8, 1.3, -1.2);
    tower.castShadow = true;
    this.menuGroup.add(tower);

    const towerLantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), this.worldBuilder.mats.cyanGlow);
    towerLantern.position.set(3.8, 2.55, -1.2);
    this.menuGroup.add(towerLantern);

    const menuCliff = new THREE.Mesh(
      new THREE.ConeGeometry(16, 34, 6),
      this.worldBuilder.mats.cliffFace
    );
    menuCliff.position.set(5.5, 7, -14);
    this.menuGroup.add(menuCliff);

    const menuRay = new THREE.Mesh(
      new THREE.ConeGeometry(5.5, 34, 16, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x9ce6ff,
        transparent: true,
        opacity: 0.08,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      })
    );
    menuRay.position.set(2.5, 11, -5);
    menuRay.rotation.z = -0.45;
    this.menuGroup.add(menuRay);

    const showcaseChar = new CharacterRig3D();
    showcaseChar.root.position.set(2.05, 0.36, 0.35);
    showcaseChar.root.rotation.y = -0.42;
    this.menuGroup.add(showcaseChar.root);
    this.menuChar = showcaseChar;

    this.scene.add(this.menuGroup);
  }

  _spawnShockwave3D(x, y, z, colorHex = 0x927aff) {
    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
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

  renderMenuBackdrop(dt) {
    if (!this.webglReady) return;
    this._clockTime += dt;
    this.menuGroup.visible = true;
    if (this.activeLevelGroup) this.activeLevelGroup.visible = false;
    this.characterRig.root.visible = false;

    this.menuChar.update(dt, {
      facing: -1,
      vx: 0,
      anim: { state: 'idle', time: this._clockTime },
    }, -28);

    this.camera.position.set(
      Math.sin(this._clockTime * 0.28) * 0.65 + 0.75,
      2.1 + Math.cos(this._clockTime * 0.34) * 0.14,
      6.1
    );
    this.camera.lookAt(1.35, 1.38, 0);

    this._updateSnow(dt, 0, 0, 0.45, -22);
    this.renderer.render(this.scene, this.camera);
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

    const dark = levelScene.ambientDarkness ?? 0.35;
    this.hemiLight.intensity = 1.2 - dark * 0.55;
    this.dirLight.intensity = 2.5 - dark * 0.9;
    this.scene.fog.density = 0.014 + (levelScene.stormIntensity ?? 0.25) * 0.016;

    // Sync Player 3D Rig
    const p = levelScene.player;
    if (p) {
      const px = to3DX(p.x + p.w * 0.5);
      const py = to3DY(p.y + p.h) + 0.04;
      this.characterRig.root.position.set(px, py, 0.25);
      this.characterRig.update(dt, p, windForce);

      this.dirLight.position.set(px - 12, py + 20, 14);
      this.dirLight.target.position.set(px, py, 0);
    }

    // Detect fresh stroboscope flash trigger to spawn a 3D shockwave torus
    const curFlash = levelScene.flashPulse ?? 0;
    if (curFlash > this._lastFlashPulse + 0.2 && p) {
      this._spawnShockwave3D(to3DX(p.x + p.w * 0.5), to3DY(p.y + p.h * 0.5), 0.35, curFlash > 0.8 ? 0x927aff : 0x29c9b5);
    }
    this._lastFlashPulse = curFlash;
    this._updateShockwaves3D(dt);

    // Sync Gears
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

    // Sync Stroboscopes
    for (const s of levelScene.stroboscopes) {
      const h = this.activeHandles.stroboscopes.get(s.id);
      if (!h) continue;
      h.disc.rotation.z = -s.shutterAngle;
      const colorHex = s.flashTimer > 0 ? 0xffffff : s.activeGlow ? 0x29c9b5 : 0x927aff;
      h.ringMat.emissive.setHex(colorHex);
      h.coreMat.emissive.setHex(colorHex);
      h.light.color.setHex(colorHex);
      h.light.intensity = s.flashTimer > 0 ? 7.5 : 1.8;
    }

    // Sync Bridges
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

    // Sync Spotlights
    for (const sp of levelScene.spotlights) {
      const h = this.activeHandles.spotlights.get(sp.id);
      if (!h) continue;
      h.rig.rotation.z = -sp.angle;
    }

    // Sync Cornices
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

    // Sync Falling Ice
    for (const fi of levelScene.fallingIce) {
      const h = this.activeHandles.fallingIce.get(fi.id);
      if (!h) continue;
      h.mesh.visible = fi.state !== 'SHATTERED';
      const jitter = fi.state === 'SHAKING' ? (Math.random() - 0.5) * 0.12 : 0;
      h.mesh.position.set(to3DX(fi.x + fi.w * 0.5) + jitter, to3DY(fi.y + fi.h * 0.5), 0);
      h.mat.emissive.setHex(fi.state === 'SHAKING' ? 0xffb45c : 0x0b3a52);
    }

    // Sync Checkpoints & Sanctuary Portal & Braziers
    for (const cp of levelScene.checkpoints) {
      const h = this.activeHandles.checkpoints.get(cp.id);
      if (!h) continue;
      h.orb.rotation.y += dt * 2.4;
      if (cp.activated) {
        h.orbMat.emissive.setHex(0x29c9b5);
        h.light.color.setHex(0x29c9b5);
        h.light.intensity = 2.6;
      }
    }

    if (this.activeHandles.exitPortal) {
      this.activeHandles.exitPortal.ringOuter.rotation.z += dt * 1.1;
      this.activeHandles.exitPortal.ringInner.rotation.z -= dt * 1.7;
      this.activeHandles.exitPortal.beaconLight.intensity = 4.0 + Math.sin(this._clockTime * 3.5) * 0.8;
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

    // Cinematic 2.5D Perspective Camera centered directly on the player + lookahead & comfortable vertical headroom
    const px = p ? to3DX(p.x + p.w * 0.5) : to3DX(camera2D.x + 640);
    const py = p ? to3DY(p.y + p.h) : to3DY(camera2D.y + 480);
    const lookAheadX = p ? (p.facing >= 0 ? 2.6 : -2.6) : 0;
    const isPortrait = this.camera.aspect < 1;
    const distZ = (isPortrait ? 20.5 : 17.5) / Math.max(0.85, camera2D.zoom);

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
    this.renderer.render(this.scene, this.camera);
  }

  _updateSnow(dt, centerX, centerY, stormIntensity, windForce) {
    const pos = this.snowPoints.geometry.attributes.position.array;
    const speedY = 2.8 + stormIntensity * 4.5;
    const driftX = windForce * 0.045 - 0.65;
    for (let i = 0; i < SNOW_COUNT; i += 1) {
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
