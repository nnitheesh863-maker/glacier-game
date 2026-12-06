import * as THREE from '../vendor/three.module.js';

export const WORLD_SCALE = 1 / 32; // 32 px = 1.0 Three.js meter (player 54px = 1.69m)
export const BASE_Y_PX = 720;

export function to3DX(xPx) {
  return xPx * WORLD_SCALE;
}

export function to3DY(yPx) {
  return (BASE_Y_PX - yPx) * WORLD_SCALE;
}

function ridgeNoise(x, y) {
  return (
    Math.sin(x * 0.24 + y * 0.17) * 1.4 +
    Math.cos(x * 0.52 - y * 0.41) * 0.75 +
    Math.sin(x * 1.15 + y * 0.93) * 0.35
  );
}

export class WorldBuilder3D {
  constructor(textures = {}, { isMobile = false } = {}) {
    this.textures = textures || {};
    this.isMobile = isMobile;
    this._createSharedMaterials();
  }

  _createSharedMaterials() {
    const t = this.textures;
    this.mats = {
      rock: new THREE.MeshStandardMaterial({
        map: t.rockColor || null,
        bumpMap: t.rockBump || null,
        bumpScale: 0.22,
        roughnessMap: t.rockRough || null,
        roughness: 0.85,
        metalness: 0.1,
      }),
      cliffFace: new THREE.MeshStandardMaterial({
        map: t.rockColor || null,
        bumpMap: t.rockBump || null,
        bumpScale: 0.35,
        roughness: 0.88,
        metalness: 0.08,
        flatShading: true,
      }),
      ice: new THREE.MeshStandardMaterial({
        map: t.iceColor || null,
        bumpMap: t.iceBump || null,
        bumpScale: 0.12,
        roughness: 0.14,
        metalness: 0.22,
        transparent: true,
        opacity: 0.9,
      }),
      snow: new THREE.MeshStandardMaterial({
        map: t.snowColor || null,
        bumpMap: t.snowBump || null,
        bumpScale: 0.14,
        color: 0xaad4eb,
        roughness: 0.84,
        metalness: 0.04,
      }),
      timber: new THREE.MeshStandardMaterial({
        map: t.timberColor || null,
        bumpMap: t.timberBump || null,
        bumpScale: 0.12,
        roughness: 0.78,
        metalness: 0.06,
      }),
      metal: new THREE.MeshStandardMaterial({
        map: t.metalColor || null,
        bumpMap: t.metalBump || null,
        bumpScale: 0.08,
        color: 0x6296b5,
        roughness: 0.34,
        metalness: 0.52,
      }),
      brass: new THREE.MeshStandardMaterial({
        color: 0xe3a452,
        roughness: 0.24,
        metalness: 0.9,
      }),
      cyanGlow: new THREE.MeshStandardMaterial({
        color: 0x7ef0ff,
        emissive: 0x68e1f2,
        emissiveIntensity: 1.9,
        roughness: 0.15,
      }),
      tealGlow: new THREE.MeshStandardMaterial({
        color: 0x29c9b5,
        emissive: 0x29c9b5,
        emissiveIntensity: 2.0,
        roughness: 0.15,
      }),
      violetGlow: new THREE.MeshStandardMaterial({
        color: 0xa28cff,
        emissive: 0x927aff,
        emissiveIntensity: 2.0,
        roughness: 0.15,
      }),
      amberGlow: new THREE.MeshStandardMaterial({
        color: 0xffb45c,
        emissive: 0xff9d3b,
        emissiveIntensity: 2.2,
        roughness: 0.2,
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
      brazierFlames: [],
      mistPlanes: [],
      guideArrow: null,
    };

    this._buildAlpineBackdrop(group, sceneData, handles);
    this._buildPlatforms(group, sceneData, handles);
    this._buildGears(group, sceneData, handles);
    this._buildStroboscopes(group, sceneData, handles);
    this._buildBridges(group, sceneData, handles);
    this._buildSpotlights(group, sceneData, handles);
    this._buildCornices(group, sceneData, handles);
    this._buildFallingIce(group, sceneData, handles);
    this._buildCheckpoints(group, sceneData, handles);
    this._buildExitSanctuary(group, sceneData, handles);

    if (sceneData.id === 1) {
      const arrowGroup = new THREE.Group();
      const arrowMat = new THREE.MeshBasicMaterial({ color: 0x29ffca });
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.72, 8), arrowMat);
      shaft.position.y = 0.25;
      const head = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.48, 4), arrowMat);
      head.position.y = -0.28;
      head.rotation.x = Math.PI;
      arrowGroup.add(shaft, head);
      group.add(arrowGroup);
      handles.guideArrow = arrowGroup;
    }

    return { group, handles };
  }

  _buildAlpineBackdrop(group, sceneData, handles) {
    const worldW = to3DX(sceneData.worldWidth);

    // 1. Sculpted vertex-displaced granite & snow cliff face behind the playable path
    const cliffW = worldW + 46;
    const cliffH = 44;
    const cliffGeom = new THREE.PlaneGeometry(cliffW, cliffH, 34, 14);
    const pos = cliffGeom.attributes.position;
    for (let i = 0; i < pos.count; i += 1) {
      const vx = pos.getX(i);
      const vy = pos.getY(i);
      const disp = ridgeNoise(vx, vy) * 2.1 + Math.abs(Math.sin(vx * 0.15)) * 2.4;
      pos.setZ(i, disp);
    }
    cliffGeom.computeVertexNormals();
    const cliffWall = new THREE.Mesh(cliffGeom, this.mats.cliffFace);
    cliffWall.position.set(worldW * 0.5, 13, -12.5);
    cliffWall.receiveShadow = true;
    group.add(cliffWall);

    // 2. Frozen cascading glacier waterfalls & snow shelves embedded along the cliff face
    const iceRibbonCount = Math.max(4, Math.floor(worldW / 18));
    for (let i = 0; i < iceRibbonCount; i += 1) {
      const rx = 6 + i * (worldW / iceRibbonCount);
      const waterfall = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 1.35, 22, 7),
        this.mats.ice
      );
      waterfall.position.set(rx, 11, -9.2 - (i % 2) * 1.1);
      waterfall.scale.set(1.3, 1, 0.45);
      group.add(waterfall);

      // Ruined ancient stone watch-arch on alternating cliff outcrops
      if (i % 2 === 1) {
        const ruin = new THREE.Group();
        ruin.position.set(rx + 4, 9.5 + (i % 3) * 2.2, -7.2);
        const p1 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.6, 0.8), this.mats.rock);
        p1.position.x = -1.1;
        const p2 = new THREE.Mesh(new THREE.BoxGeometry(0.8, 3.6, 0.8), this.mats.rock);
        p2.position.x = 1.1;
        const cap = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.75, 1.0), this.mats.rock);
        cap.position.y = 2.0;
        const snowDust = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.25, 1.1), this.mats.snow);
        snowDust.position.y = 2.42;
        ruin.add(p1, p2, cap, snowDust);
        group.add(ruin);
      }
    }

    // 3. Distant colossal alpine mountain range silhouettes
    const peakCount = Math.ceil(worldW / 12) + 5;
    for (let i = -3; i < peakCount; i += 1) {
      const mx = i * 11.5;
      const mh = 38 + Math.cos(i * 1.45) * 11;
      const peakGeom = new THREE.ConeGeometry(14, mh, 6, 4);
      const pAttr = peakGeom.attributes.position;
      for (let v = 0; v < pAttr.count; v += 1) {
        const py = pAttr.getY(v);
        if (py < mh * 0.45) {
          pAttr.setX(v, pAttr.getX(v) + Math.sin(py + i) * 0.9);
          pAttr.setZ(v, pAttr.getZ(v) + Math.cos(py * 1.3 + i) * 0.9);
        }
      }
      peakGeom.computeVertexNormals();
      const peak = new THREE.Mesh(peakGeom, this.mats.cliffFace);
      peak.position.set(mx, mh * 0.25 - 6, -34 - (i % 3) * 6);
      peak.rotation.y = i * 0.7;
      group.add(peak);

      const peakSnow = new THREE.Mesh(new THREE.ConeGeometry(7.5, mh * 0.42, 6), this.mats.snow);
      peakSnow.position.set(mx, mh * 0.56 - 2, -33.6 - (i % 3) * 6);
      peakSnow.rotation.y = peak.rotation.y;
      group.add(peakSnow);
    }

    // 4. Subtle, high-altitude volumetric light shafts (soft & far behind gameplay so no hard foreground stripes)
    const rayMat = new THREE.MeshBasicMaterial({
      color: 0x68d4ff,
      transparent: true,
      opacity: 0.04,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    for (let i = 0; i < 4; i += 1) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(4.2, 34, 14, 1, true), rayMat);
      ray.position.set(8 + i * (worldW / 3.5), 22, -10.5);
      ray.rotation.z = -0.45;
      group.add(ray);
    }

    // 5. Multi-ribbon Aurora Borealis Curtains
    for (let band = 0; band < 3; band += 1) {
      const auroraGeom = new THREE.PlaneGeometry(worldW + 60, 6.2, 48, 2);
      const aPos = auroraGeom.attributes.position;
      for (let v = 0; v < aPos.count; v += 1) {
        const ax = aPos.getX(v);
        aPos.setZ(v, Math.sin(ax * 0.18 + band * 1.4) * 2.2);
      }
      auroraGeom.computeVertexNormals();
      const auroraMat = new THREE.MeshBasicMaterial({
        color: band === 0 ? 0x38ffd8 : band === 1 ? 0xc875ff : 0xffc675,
        transparent: true,
        opacity: (0.28 - band * 0.04) * Math.max(0.65, sceneData.auroraIntensity ?? 0.8),
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const ribbon = new THREE.Mesh(auroraGeom, auroraMat);
      ribbon.position.set(worldW * 0.5, 22 + band * 2.8, -24 - band * 4);
      ribbon.rotation.x = 0.45;
      group.add(ribbon);
      handles.auroraMeshes.push(ribbon);
    }

    // 6. Rich Dark Abyss Mist Planes (deep midnight-navy depth contrast)
    for (let m = 0; m < 2; m += 1) {
      const mistMat = new THREE.MeshBasicMaterial({
        color: m === 0 ? 0x05101d : 0x0c243b,
        transparent: true,
        opacity: m === 0 ? 0.88 : 0.42,
        depthWrite: false,
      });
      const mist = new THREE.Mesh(new THREE.PlaneGeometry(worldW + 70, 56), mistMat);
      mist.rotation.x = -Math.PI / 2;
      mist.position.set(worldW * 0.5, -2.5 + m * 2.8, -5);
      group.add(mist);
      handles.mistPlanes.push(mist);
    }
  }

  _buildPlatforms(group, sceneData, handles) {
    for (const p of sceneData.platforms) {
      const w = to3DX(p.w);
      const h = to3DX(p.h);
      const topY = to3DY(p.y);
      const leftX = to3DX(p.x);
      const centerX = leftX + w * 0.5;
      const depth = 3.4;

      const platGroup = new THREE.Group();

      // Craggy granite & masonry cliff bastion
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, depth),
        p.icicles === false ? this.mats.ice : this.mats.rock
      );
      body.position.set(centerX, topY - h * 0.5, 0);
      body.receiveShadow = true;
      body.castShadow = true;
      platGroup.add(body);

      // Stepped stone retaining ribs along tall bastions
      if (h > 4) {
        const ribCount = Math.max(2, Math.floor(w / 3.2));
        for (let r = 0; r < ribCount; r += 1) {
          const rx = leftX + 0.8 + (r * (w - 1.6)) / Math.max(1, ribCount - 1);
          const buttress = new THREE.Mesh(
            new THREE.BoxGeometry(0.62, h * 0.92, depth + 0.35),
            this.mats.rock
          );
          buttress.position.set(rx, topY - h * 0.48, 0);
          buttress.castShadow = true;
          buttress.receiveShadow = true;
          platGroup.add(buttress);
        }
      }

      // Translucent glacier strata rim
      const iceTrim = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.14, 0.32, depth + 0.14),
        this.mats.ice
      );
      iceTrim.position.set(centerX, topY - 0.18, 0);
      iceTrim.receiveShadow = true;
      platGroup.add(iceTrim);

      // Sculpted sastrugi snow surface cap
      const snowCap = new THREE.Mesh(
        new THREE.BoxGeometry(w + 0.22, 0.24, depth + 0.22),
        this.mats.snow
      );
      snowCap.position.set(centerX, topY - 0.06, 0);
      snowCap.receiveShadow = true;
      platGroup.add(snowCap);

      // Stone bastion parapet & glowing amber expedition brazier at major platform edges
      if (h > 4) {
        for (const endX of [leftX + 0.45, leftX + w - 0.45]) {
          const pier = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.85, 0.55), this.mats.rock);
          pier.position.set(endX, topY + 0.42, -depth * 0.44);
          pier.castShadow = true;
          platGroup.add(pier);
        }

        // Warm amber expedition lantern post on platform back edge
        const postX = centerX;
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 1.45, 8), this.mats.metal);
        post.position.set(postX, topY + 0.72, -1.32);
        platGroup.add(post);

        const flameMat = this.mats.amberGlow.clone();
        const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flameMat);
        flame.position.set(postX, topY + 1.52, -1.32);
        platGroup.add(flame);
        handles.brazierFlames.push(flame);

        // Use zero-cost additive halo sprite instead of heavy per-platform PointLight on mobile
        if (this.textures.glowSprite) {
          const halo = new THREE.Sprite(
            new THREE.SpriteMaterial({
              map: this.textures.glowSprite,
              color: 0xffa448,
              transparent: true,
              opacity: 0.72,
              blending: THREE.AdditiveBlending,
              depthWrite: false,
            })
          );
          halo.position.set(postX, topY + 1.52, -1.25);
          halo.scale.set(1.9, 1.9, 1);
          platGroup.add(halo);
        }
      }

      // Crystalline hanging icicle chandeliers underneath ledges
      if (p.icicles !== false && p.h < 220) {
        const count = Math.max(3, Math.floor(w / 0.85));
        for (let i = 0; i < count; i += 1) {
          const icicleLen = 0.45 + ((i * 19) % 7) * 0.14;
          const icicle = new THREE.Mesh(
            new THREE.ConeGeometry(0.13, icicleLen, 6),
            this.mats.ice
          );
          icicle.rotation.x = Math.PI;
          icicle.position.set(
            leftX + 0.4 + (i * (w - 0.8)) / Math.max(1, count - 1),
            topY - h - icicleLen * 0.5,
            0.85 - (i % 2) * 0.4
          );
          platGroup.add(icicle);
        }
      }

      group.add(platGroup);
    }
  }

  _buildGears(group, sceneData, handles) {
    for (const g of sceneData.gears) {
      const gx = to3DX(g.x);
      // Lower 3D gear slightly from 2D sky height so the full 12-o'clock arc sits well below the top HUD
      const gy = to3DY(g.y) - 1.35;
      const r = to3DX(g.radius);
      const gz = -1.9;

      const container = new THREE.Group();
      container.position.set(gx, gy, gz);

      const safe3DAngle = -g.safeGapAngle;
      const trackR = r + 0.38;

      // Full circular reference track in front of the gear so the arc path is unmistakable
      const trackMat = new THREE.MeshBasicMaterial({
        color: 0x1e4f6e,
        transparent: true,
        opacity: 0.55,
      });
      const trackRing = new THREE.Mesh(new THREE.TorusGeometry(trackR, 0.045, 8, 48), trackMat);
      trackRing.position.z = 0.28;
      container.add(trackRing);

      // Bright Cyan Good Window Arc (in front of wheel, zero occlusion)
      const goodMat = new THREE.MeshBasicMaterial({ color: 0x4ef2ff });
      const goodArc = new THREE.Mesh(
        new THREE.TorusGeometry(trackR, 0.11, 10, 32, g.goodTolerance * 2),
        goodMat
      );
      goodArc.position.z = 0.33;
      goodArc.rotation.z = safe3DAngle - g.goodTolerance;
      container.add(goodArc);

      // Vibrant Violet Perfect Center Arc
      const perfectMat = new THREE.MeshBasicMaterial({ color: 0xc08cff });
      const perfectArc = new THREE.Mesh(
        new THREE.TorusGeometry(trackR, 0.15, 10, 18, g.perfectTolerance * 2),
        perfectMat
      );
      perfectArc.position.z = 0.37;
      perfectArc.rotation.z = safe3DAngle - g.perfectTolerance;
      container.add(perfectArc);

      // Decorative stone mounting ring behind gear
      const stoneBacking = new THREE.Mesh(
        new THREE.TorusGeometry(r * 1.04, 0.18, 8, 24),
        this.mats.rock
      );
      stoneBacking.position.z = -0.28;
      container.add(stoneBacking);

      // Main Rotating Clockwork Gear Wheel
      const wheel = new THREE.Group();
      const rimMat = this.mats.metal.clone();
      const rim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.85, r * 0.14, 12, 32), rimMat);
      rim.castShadow = true;
      wheel.add(rim);

      const brassRing = new THREE.Mesh(new THREE.TorusGeometry(r * 0.54, r * 0.055, 8, 24), this.mats.brass);
      brassRing.position.z = 0.08;
      wheel.add(brassRing);

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.24, r * 0.27, 0.42, 18), this.mats.brass);
      hub.rotation.x = Math.PI / 2;
      wheel.add(hub);

      for (let s = 0; s < 6; s += 1) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(r * 1.62, r * 0.11, 0.15), rimMat);
        spoke.rotation.z = (s * Math.PI) / 6;
        wheel.add(spoke);
      }

      for (let t = 0; t < g.teeth; t += 1) {
        const a = (t / g.teeth) * Math.PI * 2;
        const tooth = new THREE.Mesh(new THREE.BoxGeometry(r * 0.24, r * 0.19, 0.26), rimMat);
        tooth.position.set(Math.cos(a) * (r * 0.99), Math.sin(a) * (r * 0.99), 0);
        tooth.rotation.z = a;
        wheel.add(tooth);
      }

      // Crisp Glowing Amber Pointer Arrow rotating on the front plane (z = +0.36), tip touching trackR
      const pointerMat = new THREE.MeshBasicMaterial({ color: 0xff9a2e });
      const pointer = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.5, 4), pointerMat);
      pointer.rotation.z = -Math.PI / 2;
      pointer.position.set(r + 0.14, 0, 0.36);
      wheel.add(pointer);

      container.add(wheel);

      const freezeHalo = new THREE.Mesh(
        new THREE.TorusGeometry(r * 0.46, 0.08, 10, 28),
        this.mats.tealGlow.clone()
      );
      freezeHalo.position.z = 0.26;
      freezeHalo.visible = false;
      container.add(freezeHalo);

      if (!this.isMobile) {
        const gearLight = new THREE.PointLight(0x9be2ff, 2.0, 7.5, 1.5);
        gearLight.position.set(0, 0.4, 2.2);
        container.add(gearLight);
      }

      group.add(container);
      handles.gears.set(g.id, { wheel, rimMat, pointerMat, goodMat, goodArc, freezeHalo });
    }
  }

  _buildStroboscopes(group, sceneData, handles) {
    for (const s of sceneData.stroboscopes) {
      const sx = to3DX(s.x);
      const sy = to3DY(s.y);

      const pedestal = new THREE.Group();
      pedestal.position.set(sx, sy, -0.58);

      // Ornate octagonal stone & brass pedestal
      const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 0.35, 8), this.mats.rock);
      plinth.position.y = -0.62;
      pedestal.add(plinth);

      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.4, 1.1, 8), this.mats.metal);
      base.position.y = -0.05;
      base.castShadow = true;
      pedestal.add(base);

      const collar = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.045, 8, 16), this.mats.brass);
      collar.rotation.x = Math.PI / 2;
      collar.position.y = 0.48;
      pedestal.add(collar);

      // Rotating shutter disc head
      const shutterHead = new THREE.Group();
      shutterHead.position.y = 0.96;

      const ringMat = this.mats.violetGlow.clone();
      const outerRing = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.065, 10, 28), ringMat);
      shutterHead.add(outerRing);

      const disc = new THREE.Group();
      for (let i = 0; i < 4; i += 1) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.15, 0.09), this.mats.brass);
        const a = (i * Math.PI) / 2;
        blade.position.set(Math.cos(a) * 0.26, Math.sin(a) * 0.26, 0);
        blade.rotation.z = a;
        disc.add(blade);
      }
      const coreMat = this.mats.violetGlow.clone();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.2, 0), coreMat);
      disc.add(core);

      shutterHead.add(disc);
      pedestal.add(shutterHead);

      const light = !this.isMobile ? new THREE.PointLight(0x927aff, 1.6, 7.5, 1.5) : null;
      if (light) {
        light.position.y = 0.96;
        pedestal.add(light);
      }

      // Energy conduit linkage rods to gears
      for (const gid of s.gearIds) {
        const g = sceneData.gears.find((item) => item.id === gid);
        if (!g) continue;
        const start = new THREE.Vector3(0, 0.96, 0);
        const end = new THREE.Vector3(to3DX(g.x) - sx, (to3DY(g.y) - 1.35) - sy, -1.9 + 0.58);
        const curve = new THREE.LineCurve3(start, end);
        const rod = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 6, 0.048, 8, false),
          this.mats.brass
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

      // Carved stone-masonry bridge towers flanking the chasm (echoing reference image!)
      for (const px of [-0.32, bw + 0.32]) {
        for (const pz of [-1.15, 1.15]) {
          const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.8, 0.55), this.mats.rock);
          pylon.position.set(px, 0.65, pz);
          pylon.castShadow = true;
          bridgeGroup.add(pylon);

          const cap = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.45, 4), this.mats.snow);
          cap.position.set(px, 1.78, pz);
          cap.rotation.y = Math.PI / 4;
          bridgeGroup.add(cap);

          const lantern = new THREE.Mesh(new THREE.OctahedronGeometry(0.13, 0), this.mats.cyanGlow);
          lantern.position.set(px, 2.08, pz);
          bridgeGroup.add(lantern);
        }
      }

      // Twin parabolic suspension cables + vertical suspender ropes
      for (const pz of [-1.15, 1.15]) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-0.2, 1.45, pz),
          new THREE.Vector3(bw * 0.25, 0.84, pz),
          new THREE.Vector3(bw * 0.5, 0.62, pz),
          new THREE.Vector3(bw * 0.75, 0.84, pz),
          new THREE.Vector3(bw + 0.2, 1.45, pz),
        ]);
        const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 22, 0.042, 6, false), this.mats.metal);
        bridgeGroup.add(cable);

        for (let r = 1; r <= 5; r += 1) {
          const u = r / 6;
          const pt = curve.getPoint(u);
          const hangerH = Math.max(0.2, pt.y);
          const hanger = new THREE.Mesh(
            new THREE.CylinderGeometry(0.018, 0.018, hangerH, 6),
            this.mats.brass
          );
          hanger.position.set(pt.x, hangerH * 0.5, pz);
          bridgeGroup.add(hanger);
        }
      }

      // Extending & locking timber-and-steel bridge planks
      const segs = [];
      const segW = bw / b.segments;
      for (let i = 0; i < b.segments; i += 1) {
        const plankGroup = new THREE.Group();
        const plankMat = this.mats.timber.clone();
        plankMat.emissive.setHex(0x13605c);
        plankMat.emissiveIntensity = 0.55;

        const plank = new THREE.Mesh(
          new THREE.BoxGeometry(segW - 0.1, Math.max(0.26, bh * 0.65), 2.25),
          plankMat
        );
        plank.castShadow = true;
        plank.receiveShadow = true;
        plankGroup.add(plank);

        const trim = new THREE.Mesh(
          new THREE.BoxGeometry(segW - 0.08, 0.08, 2.32),
          this.mats.cyanGlow
        );
        trim.position.y = 0.12;
        plankGroup.add(trim);

        plankGroup.position.set(i * segW + segW * 0.5, -0.22, 0);
        plankGroup.visible = false;
        bridgeGroup.add(plankGroup);
        segs.push({ group: plankGroup, mat: plankMat });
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

      const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.38, 0.72, 12), this.mats.brass);
      housing.rotation.z = Math.PI / 2;
      rig.add(housing);

      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), this.mats.cyanGlow);
      lens.rotation.y = Math.PI / 2;
      lens.position.x = 0.36;
      rig.add(lens);

      // Never cast extra full-scene shadow maps per spotlight (kills mobile GPU FPS); volumetric cone renders cleanly
      if (!this.isMobile) {
        const spotLight = new THREE.SpotLight(0x88ebff, 42, range * 1.35, sp.halfSpread * 1.15, 0.45, 1.15);
        spotLight.position.set(0, 0, 0);
        spotLight.castShadow = false;
        const target = new THREE.Object3D();
        target.position.set(1, 0, 0);
        rig.add(target);
        spotLight.target = target;
        rig.add(spotLight);
      }

      const coneRadius = Math.tan(sp.halfSpread) * range;
      const coneGeom = new THREE.ConeGeometry(coneRadius, range, 28, 1, true);
      coneGeom.translate(0, -range * 0.5, 0);
      coneGeom.rotateZ(Math.PI / 2);
      const coneMat = new THREE.MeshBasicMaterial({
        color: 0x68e1f2,
        transparent: true,
        opacity: 0.16,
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
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(cw, ch, 2.4), mat);
      mesh.position.set(cx + cw * 0.5, cy - ch * 0.5, 0);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);

      const warnMat = this.mats.amberGlow.clone();
      const warnDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), warnMat);
      warnDiamond.position.set(cx + cw * 0.5, cy + 0.72, 0.4);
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
      const mesh = new THREE.Mesh(new THREE.ConeGeometry(to3DX(fi.w) * 0.65, to3DX(fi.h), 6), mat);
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
      cairn.position.set(cx, cy, -0.95);

      const stoneBase = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.35, 7), this.mats.rock);
      stoneBase.position.y = 0.17;
      cairn.add(stoneBase);

      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.75, 8), this.mats.brass);
      pole.position.y = 0.95;
      cairn.add(pole);

      const orbMat = this.mats.amberGlow.clone();
      const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), orbMat);
      orb.position.y = 1.9;
      cairn.add(orb);

      const light = !this.isMobile ? new THREE.PointLight(0xffb45c, 1.4, 5.5) : null;
      if (light) {
        light.position.y = 1.9;
        cairn.add(light);
      }

      group.add(cairn);
      handles.checkpoints.set(cp.id, { orb, orbMat, light });
    }
  }

  _buildExitSanctuary(group, sceneData, handles) {
    const eg = sceneData.exitGate;
    const ex = to3DX(eg.x + eg.w * 0.5);
    const ey = to3DY(eg.y + eg.h);

    const arch = new THREE.Group();
    arch.position.set(ex, ey, -0.25);

    // Carved Stone Alpine Home / Mountain Sanctuary Entrance
    const step1 = new THREE.Mesh(new THREE.BoxGeometry(3.9, 0.24, 2.1), this.mats.rock);
    step1.position.set(0, 0.12, 0.3);
    arch.add(step1);

    const leftPillar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 3.4, 1.35), this.mats.rock);
    leftPillar.position.set(-1.18, 1.7, 0);
    leftPillar.castShadow = true;
    arch.add(leftPillar);

    const rightPillar = new THREE.Mesh(new THREE.BoxGeometry(0.78, 3.4, 1.35), this.mats.rock);
    rightPillar.position.set(1.18, 1.7, 0);
    rightPillar.castShadow = true;
    arch.add(rightPillar);

    // Warm Timber Sanctuary Gable & Snow Roof (looks like a cozy alpine refuge/home!)
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.72, 1.5), this.mats.timber);
    lintel.position.set(0, 3.45, 0);
    lintel.castShadow = true;
    arch.add(lintel);

    const roofPitch = new THREE.Mesh(new THREE.ConeGeometry(2.55, 1.35, 4), this.mats.snow);
    roofPitch.rotation.y = Math.PI / 4;
    roofPitch.position.set(0, 4.45, 0);
    arch.add(roofPitch);

    // Cozy glowing interior recess behind the stone threshold so Lyra visibly walks INSIDE the home
    const interiorBack = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 3.2, 1.4),
      this.mats.rock
    );
    interiorBack.position.set(0, 1.6, -1.25);
    arch.add(interiorBack);

    // Warm Golden Hearth Glow inside the Sanctuary Home Doorway
    const hearthMat = new THREE.MeshBasicMaterial({
      color: 0xffbe6b,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });
    const portal = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 2.9), hearthMat);
    portal.position.set(0, 1.55, -0.52);
    arch.add(portal);

    // Flanking warm wall sconces beside the home door
    for (const sx of [-1.2, 1.2]) {
      const sconce = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), this.mats.amberGlow);
      sconce.position.set(sx, 2.15, 0.78);
      arch.add(sconce);
    }

    // Swirling Aurora & Gold Welcome Rings
    const ringOuter = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.048, 8, 28), this.mats.tealGlow);
    ringOuter.position.set(0, 1.6, 0.14);
    arch.add(ringOuter);

    const ringInner = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.036, 8, 24), this.mats.amberGlow);
    ringInner.position.set(0, 1.6, 0.2);
    arch.add(ringInner);

    // Warm + Teal Dual Home Beacon Lights
    const beaconLight = new THREE.PointLight(0xffb55c, 4.5, 12);
    beaconLight.position.set(0, 1.85, 1.1);
    arch.add(beaconLight);

    group.add(arch);
    handles.exitPortal = { portal, ringOuter, ringInner, beaconLight, hearthMat };
  }
}
