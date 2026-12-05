import * as THREE from '../vendor/three.module.js';

export const WORLD_SCALE = 1 / 32; // 32 px = 1.0 Three.js meter (player 54px = 1.69m)
export const BASE_Y_PX = 720;

export function to3DX(xPx) {
  return xPx * WORLD_SCALE;
}

export function to3DY(yPx) {
  return (BASE_Y_PX - yPx) * WORLD_SCALE;
}

export class WorldBuilder3D {
  constructor(textures = {}) {
    this.textures = textures || {};
    this._createSharedMaterials();
  }

  _createSharedMaterials() {
    const t = this.textures;
    this.mats = {
      rock: new THREE.MeshStandardMaterial({
        map: t.rockColor || null,
        bumpMap: t.rockBump || null,
        bumpScale: 0.14,
        roughness: 0.88,
        metalness: 0.08,
      }),
      ice: new THREE.MeshStandardMaterial({
        map: t.iceColor || null,
        bumpMap: t.iceBump || null,
        bumpScale: 0.08,
        roughness: 0.22,
        metalness: 0.12,
        transparent: true,
        opacity: 0.92,
      }),
      snow: new THREE.MeshStandardMaterial({
        map: t.snowColor || null,
        bumpMap: t.snowBump || null,
        bumpScale: 0.06,
        roughness: 0.72,
        metalness: 0.02,
      }),
      metal: new THREE.MeshStandardMaterial({
        map: t.metalColor || null,
        color: 0x3b637d,
        roughness: 0.36,
        metalness: 0.78,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: 0xd99b4e,
        roughness: 0.28,
        metalness: 0.85,
      }),
      cyanGlow: new THREE.MeshStandardMaterial({
        color: 0x68e1f2,
        emissive: 0x68e1f2,
        emissiveIntensity: 1.6,
        roughness: 0.2,
      }),
      tealGlow: new THREE.MeshStandardMaterial({
        color: 0x29c9b5,
        emissive: 0x29c9b5,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
      violetGlow: new THREE.MeshStandardMaterial({
        color: 0x927aff,
        emissive: 0x927aff,
        emissiveIntensity: 1.8,
        roughness: 0.2,
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xffb45c,
        emissive: 0xffb45c,
        emissiveIntensity: 1.5,
        roughness: 0.25,
      }),
    };
  }

  buildLevelGroup(sceneData) {
    const group = new THREE.Group();
    const handles = {
      gears: new Map(),
      stroboscopes: new Map(),
      bridges: new Map(),
      spotlights: new Map(),
      cornices: new Map(),
      fallingIce: new Map(),
      checkpoints: new Map(),
      exitPortal: null,
      auroraMeshes: [],
    };

    this._buildAlpineBackdrop(group, sceneData, handles);
    this._buildPlatforms(group, sceneData);
    this._buildGears(group, sceneData, handles);
    this._buildStroboscopes(group, sceneData, handles);
    this._buildBridges(group, sceneData, handles);
    this._buildSpotlights(group, sceneData, handles);
    this._buildCornices(group, sceneData, handles);
    this._buildFallingIce(group, sceneData, handles);
    this._buildCheckpoints(group, sceneData, handles);
    this._buildExitSanctuary(group, sceneData, handles);

    return { group, handles };
  }

  _buildAlpineBackdrop(group, sceneData, handles) {
    const worldW = to3DX(sceneData.worldWidth);

    // Towering craggy snow-dusted cliff wall behind the chasm (echoing the reference image)
    const cliffCols = Math.ceil(worldW / 7) + 4;
    for (let i = -2; i < cliffCols; i += 1) {
      const cx = i * 7.2;
      const h = 28 + Math.sin(i * 1.7) * 6;
      const cliff = new THREE.Mesh(
        new THREE.ConeGeometry(7.6, h, 5),
        i % 2 === 0 ? this.mats.rock : this.mats.ice
      );
      cliff.position.set(cx, h * 0.35 - 5, -9.5 - (i % 3) * 3.5);
      cliff.rotation.y = (i * 0.9) % Math.PI;
      cliff.receiveShadow = true;
      group.add(cliff);

      // Snow ridge cap on upper slopes
      const snowCap = new THREE.Mesh(
        new THREE.ConeGeometry(4.4, h * 0.45, 5),
        this.mats.snow
      );
      snowCap.position.set(cx - 0.3, h * 0.56 - 2, -9.1 - (i % 3) * 3.5);
      snowCap.rotation.y = cliff.rotation.y;
      group.add(snowCap);
    }

    // Distant mountain range silhouettes
    for (let i = -3; i < cliffCols + 2; i += 1) {
      const mx = i * 11;
      const mh = 36 + Math.cos(i * 1.3) * 10;
      const peak = new THREE.Mesh(
        new THREE.ConeGeometry(13, mh, 4),
        this.mats.rock
      );
      peak.position.set(mx, mh * 0.25 - 6, -32 - (i % 2) * 8);
      peak.rotation.y = 0.6 + i * 0.4;
      group.add(peak);
    }

    // Diagonal volumetric alpine light shafts slicing down the cliffside
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0x8ad8f0,
      transparent: true,
      opacity: 0.065,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 5; i += 1) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(6.5, 42, 16, 1, true), rayMat);
      ray.position.set(8 + i * (worldW / 4.5), 18, -6);
      ray.rotation.z = -0.48;
      group.add(ray);
    }

    // Overhead Aurora Ribbons
    for (let band = 0; band < 2; band += 1) {
      const auroraMat = new THREE.MeshBasicMaterial({
        color: band === 0 ? 0x29c9b5 : 0x927aff,
        transparent: true,
        opacity: 0.16 * (sceneData.auroraIntensity ?? 0.6),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ribbon = new THREE.Mesh(new THREE.PlaneGeometry(worldW + 40, 5.5, 24, 1), auroraMat);
      ribbon.position.set(worldW * 0.5, 21 + band * 2.5, -24 - band * 4);
      ribbon.rotation.x = 0.45;
      group.add(ribbon);
      handles.auroraMeshes.push(ribbon);
    }

    // Deep abyss mist plane below chasm
    const mist = new THREE.Mesh(
      new THREE.PlaneGeometry(worldW + 60, 50),
      new THREE.MeshBasicMaterial({
        color: 0x092033,
        transparent: true,
        opacity: 0.78,
        depthWrite: false,
      })
    );
    mist.rotation.x = -Math.PI / 2;
    mist.position.set(worldW * 0.5, -2.5, -5);
    group.add(mist);
  }

  _buildPlatforms(group, sceneData) {
    for (const p of sceneData.platforms) {
      const w = to3DX(p.w);
      const h = to3DX(p.h);
      const topY = to3DY(p.y);
      const leftX = to3DX(p.x);
      const centerX = leftX + w * 0.5;
      const depth = 3.1;

      const platGroup = new THREE.Group();

      // Main cliff/glacier bastion
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, depth),
        p.icicles === false ? this.mats.ice : this.mats.rock
      );
      body.position.set(centerX, topY - h * 0.5, 0);
      body.receiveShadow = true;
      body.castShadow = true;
      platGroup.add(body);

      // Translucent ice strata rim
      const iceTrim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.08, 0.28, depth + 0.08),
        this.mats.ice
      );
      iceTrim.position.set(centerX, topY - 0.16, 0);
      iceTrim.receiveShadow = true;
      platGroup.add(iceTrim);

      // Sculpted snow cap surface
      const snowCap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, 0.22, depth + 0.14),
        this.mats.snow
      );
      snowCap.position.set(centerX, topY - 0.07, 0);
      snowCap.receiveShadow = true;
      platGroup.add(snowCap);

      // Stone bastion parapet buttresses at platform ends (matching reference image)
      if (h > 4) {
        for (const endX of [leftX + 0.35, leftX + w - 0.35]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.7, 0.5), this.mats.rock);
          pier.position.set(endX, topY + 0.35, -depth * 0.42);
          pier.castShadow = true;
          platGroup.add(pier);
        }
      }

      // Hanging 3D icicles underneath overhangs
      if (p.icicles !== false && p.h < 220) {
        const count = Math.max(2, Math.floor(w / 1.1));
        for (let i = 0; i < count; i += 1) {
          const icicleLen = 0.4 + ((i * 17) % 5) * 0.12;
          const icicle = new THREE.Mesh(
            new THREE.ConeGeometry(0.11, icicleLen, 5),
            this.mats.ice
          );
          icicle.rotation.x = Math.PI;
          icicle.position.set(leftX + 0.5 + i * (w - 1) / Math.max(1, count - 1), topY - h - icicleLen * 0.5, 0.7);
          platGroup.add(icicle);
        }
      }

      group.add(platGroup);
    }
  }

  _buildGears(group, sceneData, handles) {
    for (const g of sceneData.gears) {
      const gx = to3DX(g.x);
      const gy = to3DY(g.y);
      const r = to3DX(g.radius);
      const gz = -1.75; // Seated right against the cliff face behind the bridge

      const container = new THREE.Group();
      container.position.set(gx, gy, gz);

      // Static target synchronization ring (cyan safe arc + violet perfect arc)
      // Note: In 2D angle, safeGapAngle = -PI/2 is UP; in 3D XY plane, angle theta in 2D canvas maps to -theta in 3D!
      const safe3DAngle = -g.safeGapAngle;

      const goodArc = new THREE.Mesh(
        new THREE.TorusGeometry(r + 0.38, 0.075, 8, 28, g.goodTolerance * 2),
        this.mats.cyanGlow.clone()
      );
      goodArc.rotation.z = safe3DAngle - g.goodTolerance;
      container.add(goodArc);

      const perfectArc = new THREE.Mesh(
        new THREE.TorusGeometry(r + 0.38, 0.11, 8, 16, g.perfectTolerance * 2),
        this.mats.violetGlow.clone()
      );
      perfectArc.position.z = 0.04;
      perfectArc.rotation.z = safe3DAngle - g.perfectTolerance;
      container.add(perfectArc);

      // Rotating gear wheel
      const wheel = new THREE.Group();
      const rimMat = this.mats.metal.clone();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, r * 0.14, 10, 28), rimMat);
      rim.castShadow = true;
      wheel.add(rim);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.25, r * 0.25, 0.35, 16), this.mats.brass);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);

      // 4 spokes
      for (let s = 0; s < 4; s += 1) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.65, r * 0.13, 0.16), rimMat);
        spoke.rotation.z = (s * Math.PI) / 4;
        wheel.add(spoke);
      }

      // Extruded gear teeth
      for (let t = 0; t < g.teeth; t += 1) {
        const a = (t / g.teeth) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.22, r * 0.18, 0.24), rimMat);
        tooth.position.set(Math.cos(a) * (r * 0.99), Math.sin(a) * (r * 0.99), 0);
        tooth.rotation.z = a;
        wheel.add(tooth);
      }

      // Glowing amber pointer notch at local +X (angle 0)
      const pointerMat = this.mats.amberGlow.clone();
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(r * 0.18, r * 0.42, 4), pointerMat);
      pointer.rotation.z = -Math.PI / 2;
      pointer.position.set(r + 0.12, 0, 0.12);
      wheel.add(pointer);

      container.add(wheel);

      // Freeze progress halo
      const freezeHalo = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.48, 0.06, 8, 24),
        this.mats.tealGlow.clone()
      );
      freezeHalo.position.z = 0.22;
      freezeHalo.visible = false;
      container.add(freezeHalo);

      group.add(container);
      handles.gears.set(g.id, { wheel, rimMat, pointerMat, goodArc, freezeHalo });
    }
  }

  _buildStroboscopes(group, sceneData, handles) {
    for (const s of sceneData.stroboscopes) {
      const sx = to3DX(s.x);
      const sy = to3DY(s.y);

      const pedestal = new THREE.Group();
      pedestal.position.set(sx, sy, -0.55);

      // Pedestal column
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.46, 1.35, 8), this.mats.rock);
      base.position.y = -0.15;
      base.castShadow = true;
      pedestal.add(base);

      // Rotating shutter disc head
      const shutterHead = new THREE.Group();
      shutterHead.position.y = 0.92;

      const ringMat = this.mats.violetGlow.clone();
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.06, 10, 24), ringMat);
      shutterHead.add(outerRing);

      const disc = new THREE.Group();
      for (let i = 0; i < 4; i += 1) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.08), this.mats.brass);
        const a = (i * Math.PI) / 2;
        blade.position.set(Math.cos(a) * 0.25, Math.sin(a) * 0.25, 0);
        blade.rotation.z = a;
        disc.add(blade);
      }
      const coreMat = this.mats.violetGlow.clone();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), coreMat);
      disc.add(core);

      shutterHead.add(disc);
      pedestal.add(shutterHead);

      const light = new THREE.PointLight(0x927aff, 1.2, 6, 1.6);
      light.position.y = 0.92;
      pedestal.add(light);

      // Linkage rods to linked gears
      for (const gid of s.gearIds) {
        const g = sceneData.gears.find((item) => item.id === gid);
        if (!g) continue;
        const start = new THREE.Vector3(0, 0.92, 0);
        const end = new THREE.Vector3(to3DX(g.x) - sx, to3DY(g.y) - sy, -1.75 + 0.55);
        const curve = new THREE.LineCurve3(start, end);
        const rod = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 4, 0.04, 6, false),
          this.mats.metal
        );
        pedestal.add(rod);
      }

      group.add(pedestal);
      handles.stroboscopes.set(s.id, { disc, ringMat, coreMat, light });
    }
  }

  _buildBridges(group, sceneData, handles) {
    for (const b of sceneData.bridges) {
      const bx = to3DX(b.x);
      const by = to3DY(b.y);
      const bw = to3DX(b.w);
      const bh = to3DX(b.h);

      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(bx, by, 0);

      // Stone anchor pylons flanking the chasm (matching reference image!)
      for (const px of [-0.25, bw + 0.25]) {
        for (const pz of [-1.05, 1.05]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 1.55, 0.45), this.mats.rock);
          pylon.position.set(px, 0.55, pz);
          pylon.castShadow = true;
          bridgeGroup.add(pylon);

          const lantern = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), this.mats.cyanGlow);
          lantern.position.set(px, 1.4, pz);
          bridgeGroup.add(lantern);
        }
      }

      // Twin suspension rope/steel cables spanning the chasm
      for (const pz of [-1.05, 1.05]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.1, 1.2, pz),
          new THREE.Vector3(bw * 0.25, 0.72, pz),
          new THREE.Vector3(bw * 0.5, 0.55, pz),
          new THREE.Vector3(bw * 0.75, 0.72, pz),
          new THREE.Vector3(bw + 0.1, 1.2, pz),
        ]);
        const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.035, 6, false), this.mats.metal);
        bridgeGroup.add(cable);
      }

      // Individual extending & locking planks/plates
      const segs = [];
      const segW = bw / b.segments;
      const plankMat = this.mats.tealGlow.clone();
      plankMat.color.setHex(0x215d78);
      plankMat.emissive.setHex(0x166e75);
      plankMat.emissiveIntensity = 0.6;

      for (let i = 0; i < b.segments; i += 1) {
        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(segW - 0.12, Math.max(0.28, bh * 0.7), 2.15),
          plankMat.clone()
        );
        plank.position.set(i * segW + segW * 0.5, -Math.max(0.28, bh * 0.7) * 0.5, 0);
        plank.castShadow = true;
        plank.receiveShadow = true;
        plank.visible = false;
        bridgeGroup.add(plank);
        segs.push(plank);
      }

      group.add(bridgeGroup);
      handles.bridges.set(b.id, { segs, bw });
    }
  }

  _buildSpotlights(group, sceneData, handles) {
    for (const sp of sceneData.spotlights) {
      const sx = to3DX(sp.x);
      const sy = to3DY(sp.y);
      const range = to3DX(sp.range);

      const rig = new THREE.Group();
      rig.position.set(sx, sy, -0.4);

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.35, 0.65, 10), this.mats.metal);
      housing.rotation.z = Math.PI / 2;
      rig.add(housing);

      const spotLight = new THREE.SpotLight(0x88ebff, 48, range * 1.35, sp.halfSpread * 1.15, 0.5, 1.2);
      spotLight.position.set(0, 0, 0);
      spotLight.castShadow = true;
      const target = new THREE.Object3D();
      target.position.set(1, 0, 0);
      rig.add(target);
      spotLight.target = target;
      rig.add(spotLight);

      // Visible volumetric cone mesh
      const coneRadius = Math.tan(sp.halfSpread) * range;
      const coneGeom = new THREE.ConeGeometry(coneRadius, range, 24, 1, true);
      coneGeom.translate(0, -range * 0.5, 0);
      coneGeom.rotateZ(Math.PI / 2); // Now points along +X when rotation.z = 0
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0x68e1f2,
        transparent: true,
        opacity: 0.14,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const coneMesh = new THREE.Mesh(coneGeom, coneMat);
      rig.add(coneMesh);

      group.add(rig);
      handles.spotlights.set(sp.id, { rig });
    }
  }

  _buildCornices(group, sceneData, handles) {
    for (const c of sceneData.cornices) {
      const cx = to3DX(c.x);
      const cy = to3DY(c.y);
      const cw = to3DX(c.w);
      const ch = to3DX(c.h);

      const mat = this.mats.snow.clone();
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 2.3), mat);
      mesh.position.set(cx + cw * 0.5, cy - ch * 0.5, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      // Warning beacon crystal above avalanche zones
      const warnMat = this.mats.amberGlow.clone();
      const warnDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), warnMat);
      warnDiamond.position.set(cx + cw * 0.5, cy + 0.65, 0.4);
      warnDiamond.visible = false;
      group.add(warnDiamond);

      handles.cornices.set(c.id, {
        mesh,
        mat,
        warnDiamond,
        baseX: cx + cw * 0.5,
        baseY: cy - ch * 0.5,
      });
    }
  }

  _buildFallingIce(group, sceneData, handles) {
    for (const fi of sceneData.fallingIce) {
      const mat = this.mats.ice.clone();
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(to3DX(fi.w) * 0.6, to3DX(fi.h), 6), mat);
      mesh.rotation.x = Math.PI;
      mesh.castShadow = true;
      group.add(mesh);
      handles.fallingIce.set(fi.id, { mesh, mat });
    }
  }

  _buildCheckpoints(group, sceneData, handles) {
    for (const cp of sceneData.checkpoints) {
      const cx = to3DX(cp.x) + 0.3;
      const cy = to3DY(cp.y + cp.h);

      const cairn = new THREE.Group();
      cairn.position.set(cx, cy, -0.8);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 8), this.mats.metal);
      pole.position.y = 0.85;
      cairn.add(pole);

      const orbMat = this.mats.amberGlow.clone();
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), orbMat);
      orb.position.y = 1.75;
      cairn.add(orb);

      const light = new THREE.PointLight(0xffb45c, 1.0, 4.5);
      light.position.y = 1.75;
      cairn.add(light);

      group.add(cairn);
      handles.checkpoints.set(cp.id, { orb, orbMat, light });
    }
  }

  _buildExitSanctuary(group, sceneData, handles) {
    const eg = sceneData.exitGate;
    const ex = to3DX(eg.x + eg.w * 0.5);
    const ey = to3DY(eg.y + eg.h);

    const arch = new THREE.Group();
    arch.position.set(ex, ey, -0.35);

    // Carved mountain stone portal (directly echoing the uploaded reference image!)
    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.1, 1.1), this.mats.rock);
    leftPillar.position.set(-1.0, 1.55, 0);
    leftPillar.castShadow = true;
    arch.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.65, 3.1, 1.1), this.mats.rock);
    rightPillar.position.set(1.0, 1.55, 0);
    rightPillar.castShadow = true;
    arch.add(rightPillar);

    const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.9, 0.75, 1.25), this.mats.rock);
    lintel.position.set(0, 3.15, 0);
    lintel.castShadow = true;
    arch.add(lintel);

    const portalMat = new THREE.MeshBasicMaterial({
      color: 0x68e1f2,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 2.7), portalMat);
    portal.position.set(0, 1.4, -0.1);
    arch.add(portal);

    const beaconLight = new THREE.PointLight(0x29c9b5, 3.5, 9);
    beaconLight.position.set(0, 1.8, 0.6);
    arch.add(beaconLight);

    group.add(arch);
    handles.exitPortal = { portal, beaconLight };
  }
}
