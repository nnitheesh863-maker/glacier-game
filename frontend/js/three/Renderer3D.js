import * as THREE from '../vendor/three.module.js';
import { TextureFactory } from './TextureFactory.js';
import { CharacterRig3D } from './CharacterRig3D.js';
import { WorldBuilder3D, to3DX, to3DY } from './WorldBuilder3D.js';

const SNOW_COUNT = 1400;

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
      this.renderer.toneMappingExposure = 1.12;
      this.webglReady = true;
    } catch (err) {
      console.warn('WebGL initialization failed; falling back gracefully:', err);
      return;
    }

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x071a2b);
    this.scene.fog = new THREE.FogExp2(0x0c273d, 0.022);

    this.camera = new THREE.PerspectiveCamera(44, 16 / 9, 0.2, 160);
    this.camera.position.set(6, 9.5, 16.5);
    this.handleResize();
    window.addEventListener('resize', () => this.handleResize());
    window.addEventListener('orientationchange', () => setTimeout(() => this.handleResize(), 120));

    this.textures = new TextureFactory().getAll();
    this.worldBuilder = new WorldBuilder3D(this.textures);
    this.characterRig = new CharacterRig3D();

    this._setupGlobalLights();
    this._setupSnowField();
    this._setupMenuShowcase();

    this.activeLevelGroup = null;
    this.activeHandles = null;
    this.activeLevelId = null;
    this._clockTime = 0;
    this._camPos = new THREE.Vector3(4, 8, 15);
    this._camLook = new THREE.Vector3(4, 7, 0);
    this._snapCamera = true;
  }

  handleResize() {
    if (!this.webglReady) return;
    const parent = this.canvas.parentElement;
    const w = Math.max(320, parent?.clientWidth || window.innerWidth);
    const h = Math.max(240, parent?.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    // Widen FOV slightly on portrait phones so surrounding chasm & gear remain visible
    this.camera.fov = w < h ? 58 : 44;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _setupGlobalLights() {
    const hemi = new THREE.HemisphereLight(0x88d4f0, 0x0a1c2e, 0.95);
    this.scene.add(hemi);
    this.hemiLight = hemi;

    // Dramatic alpine sunlight / moonlight angled from top-left like the reference image
    const dir = new THREE.DirectionalLight(0xcbeeff, 2.1);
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

    // Subtle rim fill from aurora sky
    const rim = new THREE.DirectionalLight(0x927aff, 0.65);
    rim.position.set(10, 12, -12);
    this.scene.add(rim);

    // Flash illumination light
    this.flashLight = new THREE.PointLight(0x927aff, 0, 22, 1.2);
    this.scene.add(this.flashLight);
  }

  _setupSnowField() {
    const geom = new THREE.BufferGeometry();
    const positions = new Float32Array(SNOW_COUNT * 3);
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      positions[i * 3] = (Math.random() - 0.5) * 44;
      positions[i * 3 + 1] = Math.random() * 24 - 2;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 20;
    }
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      size: 0.22,
      map: this.textures.snowParticle,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.snowPoints = new THREE.Points(geom, mat);
    this.scene.add(this.snowPoints);
  }

  _setupMenuShowcase() {
    this.menuGroup = new THREE.Group();
    const ridge = new THREE.Mesh(
      new THREE.BoxGeometry(10, 4, 4),
      this.worldBuilder.mats.rock
    );
    ridge.position.set(0, -1.8, 0);
    ridge.receiveShadow = true;
    this.menuGroup.add(ridge);

    const snowTop = new THREE.Mesh(
      new THREE.BoxGeometry(10.2, 0.28, 4.2),
      this.worldBuilder.mats.snow
    );
    snowTop.position.set(0, 0.2, 0);
    snowTop.receiveShadow = true;
    this.menuGroup.add(snowTop);

    const cliff = new THREE.Mesh(
      new THREE.ConeGeometry(16, 30, 6),
      this.worldBuilder.mats.rock
    );
    cliff.position.set(5, 6, -13);
    this.menuGroup.add(cliff);

    const showcaseChar = new CharacterRig3D();
    showcaseChar.root.position.set(2.0, 0.34, 0.3);
    showcaseChar.root.rotation.y = -0.35;
    this.menuGroup.add(showcaseChar.root);
    this.menuChar = showcaseChar;

    this.scene.add(this.menuGroup);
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
    }, -25);

    this.camera.position.set(
      Math.sin(this._clockTime * 0.25) * 0.8 + 0.6,
      2.2 + Math.cos(this._clockTime * 0.3) * 0.15,
      6.4
    );
    this.camera.lookAt(1.2, 1.4, 0);

    this._updateSnow(dt, 0, 0, 0.4, -20);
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

    // Adjust fog & ambient darkness per level
    const dark = levelScene.ambientDarkness ?? 0.35;
    this.hemiLight.intensity = 1.15 - dark * 0.55;
    this.dirLight.intensity = 2.4 - dark * 0.9;
    this.scene.fog.density = 0.015 + (levelScene.stormIntensity ?? 0.25) * 0.018;

    // Sync Player 3D Rig
    const p = levelScene.player;
    if (p) {
      const px = to3DX(p.x + p.w * 0.5);
      const py = to3DY(p.y + p.h) + 0.04;
      this.characterRig.root.position.set(px, py, 0.25);
      this.characterRig.update(dt, p, windForce);

      // Update directional shadow box to follow player
      this.dirLight.position.set(px - 12, py + 20, 14);
      this.dirLight.target.position.set(px, py, 0);
    }

    // Sync Gears
    for (const g of levelScene.gears) {
      const h = this.activeHandles.gears.get(g.id);
      if (!h) continue;
      h.wheel.rotation.z = -g.angle;
      h.freezeHalo.visible = g.frozen;
      if (g.frozen) {
        h.rimMat.emissive.setHex(0x168077);
        h.rimMat.emissiveIntensity = 0.9;
        h.pointerMat.emissive.setHex(0x29c9b5);
      } else {
        h.rimMat.emissive.setHex(0x000000);
        h.rimMat.emissiveIntensity = 0;
        h.pointerMat.emissive.setHex(g.isNearSafeWindow() ? 0x68e1f2 : 0xffb45c);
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
      h.light.intensity = s.flashTimer > 0 ? 6 : 1.4;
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
        seg.visible = segProg > 0.02;
        if (seg.visible) {
          seg.scale.x = Math.max(0.05, segProg);
          seg.position.y = -0.25 + (1 - segProg) * -0.5 + jitter;
          if (b.state === 'WARNING') {
            seg.material.emissive.setHex(0xffb45c);
            seg.material.emissiveIntensity = 1.4;
          } else {
            seg.material.emissive.setHex(0x1e8f88);
            seg.material.emissiveIntensity = 0.75;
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
        h.mat.emissive.setHex(0x7a4208);
        h.mat.emissiveIntensity = 0.85;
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

    // Sync Checkpoints
    for (const cp of levelScene.checkpoints) {
      const h = this.activeHandles.checkpoints.get(cp.id);
      if (!h) continue;
      h.orb.rotation.y += dt * 2.2;
      if (cp.activated) {
        h.orbMat.emissive.setHex(0x29c9b5);
        h.light.color.setHex(0x29c9b5);
        h.light.intensity = 2.2;
      }
    }

    // Flash pulse illumination
    if (levelScene.flashPulse > 0.01 && p) {
      this.flashLight.position.set(to3DX(p.x), to3DY(p.y) + 2, 3);
      this.flashLight.intensity = levelScene.flashPulse * 24;
    } else {
      this.flashLight.intensity = 0;
    }

    // Subtle aurora wave
    for (let i = 0; i < this.activeHandles.auroraMeshes.length; i += 1) {
      this.activeHandles.auroraMeshes[i].position.y = 21 + i * 2.5 + Math.sin(this._clockTime * 0.7 + i) * 0.6;
    }

    // Cinematic 2.5D Perspective Camera centered directly on the player + lookahead
    const px = p ? to3DX(p.x + p.w * 0.5) : to3DX(camera2D.x + 640);
    const py = p ? to3DY(p.y + p.h) : to3DY(camera2D.y + 480);
    const lookAheadX = p ? (p.facing >= 0 ? 2.4 : -2.4) : 0;
    const isPortrait = this.camera.aspect < 1;
    const distZ = (isPortrait ? 16.0 : 14.5) / Math.max(0.85, camera2D.zoom);

    const targetLookX = px + lookAheadX + to3DX(camera2D.shakeOffsetX);
    const targetLookY = py + 1.15 + to3DX(camera2D.shakeOffsetY);
    const targetCamX = targetLookX;
    const targetCamY = targetLookY + 1.5;

    if (this._snapCamera) {
      this._camLook.set(targetLookX, targetLookY, -0.3);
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
    const speedY = 2.6 + stormIntensity * 4.2;
    const driftX = (windForce * 0.04) - 0.6;
    for (let i = 0; i < SNOW_COUNT; i += 1) {
      const idx = i * 3;
      pos[idx] += driftX * dt;
      pos[idx + 1] -= speedY * dt;

      if (pos[idx + 1] < centerY - 12) {
        pos[idx + 1] = centerY + 14;
        pos[idx] = centerX + (Math.random() - 0.5) * 44;
      }
      if (pos[idx] < centerX - 24) pos[idx] += 48;
      if (pos[idx] > centerX + 24) pos[idx] -= 48;
    }
    this.snowPoints.geometry.attributes.position.needsUpdate = true;
  }

  invalidateLevelCache() {
    this.activeLevelId = null;
    this._snapCamera = true;
  }
}
