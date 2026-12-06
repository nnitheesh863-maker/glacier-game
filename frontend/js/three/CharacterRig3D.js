import * as THREE from '../vendor/three.module.js';

/**
 * High-detail 3D Alpine Vanguard ("Lyra") featuring sculpted facial proportions,
 * layered hair & 3-segment animated ponytail, plush fur-trimmed collar, tailored
 * quilted expedition coat with flared hem, brass harness & chronometer, gyroscopic
 * stroboscope crystal staff, and 6-segment aurora cloak.
 */
export class CharacterRig3D {
  constructor({ isMobile = false } = {}) {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.isMobile = isMobile;
    this.cloakSegments = [];
    this.tailSegments = [];
    this.gyroRings = [];
    this._buildRig();
  }

  _buildRig() {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xfad2be,
      roughness: 0.4,
      metalness: 0.02,
    });
    const blushMat = new THREE.MeshStandardMaterial({
      color: 0xf27d7d,
      roughness: 0.5,
      transparent: true,
      opacity: 0.52,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x8f2d1e,
      roughness: 0.32,
      metalness: 0.16,
      emissive: 0x240704,
      emissiveIntensity: 0.25,
    });
    // Vivid Crimson-Coral & Gold Expedition Parka so Lyra pops brilliantly against snow & glacier blue
    const parkaMainMat = new THREE.MeshStandardMaterial({
      color: 0xe63956,
      roughness: 0.42,
      metalness: 0.08,
      emissive: 0x3b0711,
      emissiveIntensity: 0.28,
    });
    const parkaTealMat = new THREE.MeshStandardMaterial({
      color: 0x19a89d,
      roughness: 0.34,
      metalness: 0.22,
      emissive: 0x063834,
      emissiveIntensity: 0.25,
    });
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0xb82442,
      roughness: 0.45,
      metalness: 0.12,
      emissive: 0x2b050d,
      emissiveIntensity: 0.22,
      side: THREE.DoubleSide,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x1c4566,
      roughness: 0.52,
      metalness: 0.1,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x5e3023,
      roughness: 0.38,
      metalness: 0.24,
    });
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xdccfc4,
      roughness: 0.94,
      metalness: 0,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffca63,
      roughness: 0.2,
      metalness: 0.92,
      emissive: 0x5c3404,
      emissiveIntensity: 0.45,
    });
    const cloakOuterMat = new THREE.MeshStandardMaterial({
      color: 0x8a4fff,
      roughness: 0.48,
      metalness: 0.12,
      emissive: 0x2f1266,
      emissiveIntensity: 0.45,
      side: THREE.DoubleSide,
    });
    const cloakTrimMat = new THREE.MeshStandardMaterial({
      color: 0x38f2d7,
      emissive: 0x18a38f,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      side: THREE.DoubleSide,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x7ef5ff,
      emissive: 0x32f0d4,
      emissiveIntensity: 2.4,
      roughness: 0.12,
      metalness: 0.25,
    });

    // === HIPS & LEGS ===
    this.hips = new THREE.Group();
    this.hips.position.y = 0.8;
    this.bodyPivot.add(this.hips);

    this.leftLeg = this._createLeg(pantsMat, bootMat, furMat, goldMat);
    this.leftLeg.hip.position.set(0, 0, 0.105);
    this.hips.add(this.leftLeg.hip);

    this.rightLeg = this._createLeg(pantsMat, bootMat, furMat, goldMat);
    this.rightLeg.hip.position.set(0, 0, -0.105);
    this.hips.add(this.rightLeg.hip);

    // === TORSO & TAILORED EXPEDITION COAT ===
    this.torso = new THREE.Group();
    this.torso.position.y = 0.04;
    this.hips.add(this.torso);

    // Flared expedition coat hem / skirt around hips
    const coatHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.26, 0.28, 18, 1, true),
      skirtMat
    );
    coatHem.position.y = -0.04;
    coatHem.scale.set(0.88, 1, 1.12);
    coatHem.castShadow = true;
    this.torso.add(coatHem);

    const coatGoldBorder = new THREE.Mesh(
      new THREE.TorusGeometry(0.24, 0.012, 8, 22),
      goldMat
    );
    coatGoldBorder.rotation.x = Math.PI / 2;
    coatGoldBorder.position.y = -0.175;
    coatGoldBorder.scale.set(0.88, 1.12, 1);
    this.torso.add(coatGoldBorder);

    // Tapered waist & sculpted upper bodice
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.165, 0.22, 16), parkaTealMat);
    waist.position.y = 0.13;
    waist.scale.set(0.86, 1, 1.12);
    waist.castShadow = true;
    this.torso.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.178, 0.14, 0.28, 16), parkaMainMat);
    chest.position.y = 0.36;
    chest.scale.set(0.92, 1, 1.18);
    chest.castShadow = true;
    this.torso.add(chest);

    // Sculpted teal shoulder pauldrons & lapel trim
    for (const side of [-1, 1]) {
      const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 10), parkaTealMat);
      pauldron.position.set(0.01, 0.45, side * 0.2);
      pauldron.scale.set(1.1, 0.78, 0.9);
      pauldron.castShadow = true;
      this.torso.add(pauldron);
    }

    // Belt + Gold Filigree Buckle + Pocket Chronometer
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.158, 0.162, 0.055, 16), bootMat);
    belt.position.y = 0.08;
    belt.scale.set(0.9, 1, 1.14);
    this.torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), goldMat);
    buckle.position.set(0.145, 0.08, 0);
    buckle.scale.set(0.5, 1, 1.2);
    this.torso.add(buckle);

    const chrono = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.02, 12), cyanGlowMat);
    chrono.rotation.x = Math.PI / 2;
    chrono.position.set(0.1, 0.06, 0.15);
    this.torso.add(chrono);

    // Plush Multi-Cluster Fur Collar
    for (let i = 0; i < 10; i += 1) {
      const a = (i / 10) * Math.PI * 2;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), furMat);
      puff.position.set(Math.cos(a) * 0.14, 0.51 + (i % 2) * 0.012, Math.sin(a) * 0.16);
      puff.castShadow = true;
      this.torso.add(puff);
    }

    // Compact Sleek Expedition Backpack + Coiled Gold Rope + Glowing Core
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.31, 0.23), parkaTealMat);
    pack.position.set(-0.18, 0.31, 0);
    pack.castShadow = true;
    this.torso.add(pack);

    const packCore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 12), cyanGlowMat);
    packCore.rotation.z = Math.PI / 2;
    packCore.position.set(-0.27, 0.35, 0);
    this.torso.add(packCore);

    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.018, 8, 16), goldMat);
    ropeCoil.rotation.y = Math.PI / 2;
    ropeCoil.position.set(-0.275, 0.22, 0);
    this.torso.add(ropeCoil);

    // === 6-SEGMENT FLOWING AURORA CLOAK ===
    let parentLink = this.torso;
    let offsetY = 0.48;
    let offsetX = -0.14;
    for (let i = 0; i < 6; i += 1) {
      const segPivot = new THREE.Group();
      segPivot.position.set(offsetX, offsetY, 0);
      const widthZ = 0.28 + i * 0.032;
      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.025, 0.165, widthZ),
        i === 5 ? cloakTrimMat : cloakOuterMat
      );
      segMesh.position.y = -0.082;
      segMesh.castShadow = true;
      segPivot.add(segMesh);
      parentLink.add(segPivot);
      this.cloakSegments.push(segPivot);
      parentLink = segPivot;
      offsetY = -0.15;
      offsetX = 0;
    }

    // === HEAD & SCULPTED EXPRESSIVE FACE ===
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0.02, 0.56, 0);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.058, 0.1, 12), skinMat);
    neck.position.y = 0.02;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.136, 22, 18), skinMat);
    head.position.y = 0.145;
    head.scale.set(0.96, 1.09, 0.91);
    head.castShadow = true;
    this.headGroup.add(head);

    // Soft sculpted cheeks & nose & warm lips
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.042, 8), skinMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(0.13, 0.138, 0);
    this.headGroup.add(nose);

    const lips = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.042), blushMat);
    lips.position.set(0.122, 0.098, 0);
    this.headGroup.add(lips);

    for (const side of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), blushMat);
      cheek.position.set(0.105, 0.122, side * 0.062);
      cheek.scale.set(0.5, 0.7, 1);
      this.headGroup.add(cheek);
    }

    // Luminous Expressive Eyes + Lashes + Brows
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const irisMat = new THREE.MeshBasicMaterial({ color: 0x3de8ff });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x071a2b });
    const lashMat = new THREE.MeshBasicMaterial({ color: 0x24100d });

    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(0.112, 0.16, side * 0.048);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.024, 12, 12), eyeWhiteMat);
      sclera.scale.set(0.55, 1, 1);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 12), irisMat);
      iris.position.x = 0.01;
      eyeGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.009, 10, 10), pupilMat);
      pupil.position.x = 0.017;
      eyeGroup.add(pupil);

      const glint = new THREE.Mesh(new THREE.SphereGeometry(0.004, 6, 6), eyeWhiteMat);
      glint.position.set(0.021, 0.007, side * 0.005);
      eyeGroup.add(glint);

      const lash = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.007, 0.042), lashMat);
      lash.position.set(0.011, 0.019, 0);
      eyeGroup.add(lash);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.04), hairMat);
      brow.position.set(0.008, 0.033, 0);
      brow.rotation.x = side * -0.15;
      eyeGroup.add(brow);

      this.headGroup.add(eyeGroup);
    }

    // Layered Hair Crown + Swept Side Locks
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.64),
      hairMat
    );
    hairCrown.position.set(-0.016, 0.16, 0);
    hairCrown.rotation.z = 0.28;
    this.headGroup.add(hairCrown);

    for (const side of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.03, 0.11, 6, 10), hairMat);
      bang.position.set(0.078, 0.16, side * 0.09);
      bang.rotation.z = -0.32;
      bang.rotation.x = side * 0.24;
      this.headGroup.add(bang);

      const sideCurl = new THREE.Mesh(new THREE.CapsuleGeometry(0.022, 0.09, 6, 8), hairMat);
      sideCurl.position.set(0.04, 0.09, side * 0.11);
      sideCurl.rotation.z = -0.15;
      this.headGroup.add(sideCurl);
    }

    // 3-Segment Flowing Ponytail with Gold Hair Clasp
    const hairClasp = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.012, 8, 14), goldMat);
    hairClasp.position.set(-0.13, 0.19, 0);
    hairClasp.rotation.y = Math.PI / 2;
    this.headGroup.add(hairClasp);

    let hairParent = this.headGroup;
    let hOffX = -0.14;
    let hOffY = 0.19;
    for (let i = 0; i < 3; i += 1) {
      const pSeg = new THREE.Group();
      pSeg.position.set(hOffX, hOffY, 0);
      const lock = new THREE.Mesh(
        new THREE.ConeGeometry(0.048 - i * 0.012, 0.16, 10),
        hairMat
      );
      lock.rotation.z = Math.PI * 0.88;
      lock.position.set(-0.07, -0.05, 0);
      pSeg.add(lock);
      hairParent.add(pSeg);
      this.tailSegments.push(pSeg);
      hairParent = pSeg;
      hOffX = -0.11;
      hOffY = -0.09;
    }

    // Glowing Alpine Visor Goggles + Brass Side Mounts
    const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.014, 8, 22), bootMat);
    goggleStrap.rotation.y = Math.PI / 2;
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, 0.225, 0);
    this.headGroup.add(goggleStrap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.046, 0.155), cyanGlowMat);
    visor.position.set(0.116, 0.225, 0);
    this.headGroup.add(visor);

    // === ARMS + GYROSCOPIC STROBOSCOPE STAFF ===
    this.leftArm = this._createArm(parkaMainMat, parkaTealMat, bootMat, false);
    this.leftArm.shoulder.position.set(0, 0.45, 0.205);
    this.torso.add(this.leftArm.shoulder);

    this.rightArm = this._createArm(parkaMainMat, parkaTealMat, bootMat, true, goldMat, cyanGlowMat);
    this.rightArm.shoulder.position.set(0, 0.45, -0.205);
    this.torso.add(this.rightArm.shoulder);

    // On desktop: 2 hero lights; on mobile: 1 light so fragment shader stays fast at 60 FPS
    if (!this.isMobile) {
      this.faceFill = new THREE.PointLight(0xffdfc4, 0.72, 3.6, 1.7);
      this.faceFill.position.set(0.55, 1.55, 0.75);
      this.root.add(this.faceFill);
    }

    this.lanternLight = new THREE.PointLight(0x68e1f2, 1.8, 7.5, 1.5);
    this.lanternLight.position.set(0.45, 1.25, 0.55);
    this.root.add(this.lanternLight);
  }

  _createLeg(pantsMat, bootMat, furMat, goldMat) {
    const hip = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.25, 8, 12), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.37;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.22, 8, 12), pantsMat);
    shin.position.y = -0.15;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.072, 0.08, 12), furMat);
    cuff.position.y = -0.24;
    knee.add(cuff);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.115, 0.13), bootMat);
    boot.position.set(0.04, -0.33, 0);
    boot.castShadow = true;
    knee.add(boot);

    const crampon = new THREE.Mesh(new THREE.BoxGeometry(0.235, 0.022, 0.135), goldMat);
    crampon.position.set(0.04, -0.39, 0);
    knee.add(crampon);

    return { hip, knee };
  }

  _createArm(parkaMat, trimMat, gloveMat, hasLantern, goldMat, glowMat) {
    const shoulder = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.052, 0.19, 8, 12), parkaMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.17, 8, 12), trimMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), gloveMat);
    glove.position.y = -0.24;
    elbow.add(glove);

    if (hasLantern) {
      // Ornate Gyroscopic Stroboscope Crystal Staff
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.019, 0.015, 0.85, 10), goldMat);
      staff.rotation.z = Math.PI / 2.15;
      staff.position.set(0.18, -0.24, 0);
      elbow.add(staff);

      const crystalHead = new THREE.Group();
      crystalHead.position.set(0.6, -0.18, 0);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.078, 0), glowMat);
      crystalHead.add(crystal);
      this.staffCrystal = crystal;

      const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.01, 8, 20), goldMat);
      const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.008, 8, 20), glowMat);
      ring2.rotation.x = Math.PI / 2;
      crystalHead.add(ring1, ring2);
      this.gyroRings.push(ring1, ring2);

      elbow.add(crystalHead);
    }

    return { shoulder, elbow };
  }

  update(dt, player, windForce = 0) {
    const state = player.anim.state;
    const t = player.anim.time;

    const targetRotY = player.enterDoorFacing
      ? Math.PI / 2
      : player.facing >= 0
        ? 0
        : Math.PI;
    let diff = targetRotY - this.bodyPivot.rotation.y;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.bodyPivot.rotation.y += diff * Math.min(1, dt * 16);

    let lHip = 0;
    let rHip = 0;
    let lKnee = 0;
    let rKnee = 0;
    let lArm = 0;
    let rArm = 0;
    let rElbow = 0.25;
    let lElbow = 0.25;
    let torsoLean = 0;
    let bob = 0;

    if (state === 'idle') {
      bob = Math.sin(t * 2.6) * 0.025;
      lArm = 0.08 + Math.sin(t * 2.6) * 0.04;
      rArm = -0.08 - Math.sin(t * 2.6) * 0.04;
    } else if (state === 'walk') {
      const s = Math.sin(t * 9.5);
      bob = Math.abs(s) * 0.045;
      lHip = s * 0.55;
      rHip = -s * 0.55;
      lKnee = Math.max(0, -s) * 0.55;
      rKnee = Math.max(0, s) * 0.55;
      lArm = -s * 0.45;
      rArm = s * 0.4;
      torsoLean = -0.08;
    } else if (state === 'run') {
      const s = Math.sin(t * 14.5);
      bob = Math.abs(s) * 0.075;
      lHip = s * 0.85;
      rHip = -s * 0.85;
      lKnee = Math.max(0, -s) * 0.85;
      rKnee = Math.max(0, s) * 0.85;
      lArm = -s * 0.72;
      rArm = s * 0.65;
      torsoLean = -0.18;
    } else if (state === 'jump') {
      lHip = 0.45;
      rHip = -0.35;
      lKnee = 0.7;
      rKnee = 0.25;
      lArm = 0.8;
      rArm = 1.1;
      torsoLean = -0.08;
    } else if (state === 'fall') {
      lHip = 0.2;
      rHip = -0.25;
      lKnee = 0.35;
      rKnee = 0.45;
      lArm = 1.15;
      rArm = 0.95;
    } else if (state === 'land') {
      bob = -0.1;
      lKnee = 0.6;
      rKnee = 0.6;
      torsoLean = -0.2;
    } else if (state === 'flash' || state === 'interact') {
      rArm = 1.7;
      rElbow = 0.1;
      lArm = -0.35;
      torsoLean = -0.12;
    } else if (state === 'hurt') {
      torsoLean = 0.32;
      lArm = -0.6;
      rArm = -0.6;
    } else if (state === 'victory') {
      bob = Math.abs(Math.sin(t * 5.5)) * 0.06;
      rArm = 2.35;
      lArm = 1.85;
    } else if (state === 'death') {
      this.hips.rotation.z = Math.PI * 0.46;
      this.hips.position.y = 0.22;
    }

    if (state !== 'death') {
      this.hips.rotation.z = 0;
      this.hips.position.y = 0.8 + bob;
    }

    this.torso.rotation.z = torsoLean;
    this.leftLeg.hip.rotation.z = lHip;
    this.rightLeg.hip.rotation.z = rHip;
    this.leftLeg.knee.rotation.z = -lKnee;
    this.rightLeg.knee.rotation.z = -rKnee;
    this.leftArm.shoulder.rotation.z = lArm;
    this.rightArm.shoulder.rotation.z = rArm;
    this.leftArm.elbow.rotation.z = lElbow;
    this.rightArm.elbow.rotation.z = rElbow;

    const speedFactor = Math.min(1.25, Math.abs(player.vx) / 260);
    const windBias = (windForce * player.facing) * -0.004;

    this.tailSegments.forEach((seg, idx) => {
      seg.rotation.z = (idx === 0 ? -0.12 - speedFactor * 0.35 : 0.08) + Math.sin(t * 7.5 - idx) * 0.1;
    });

    this.cloakSegments.forEach((seg, idx) => {
      const wave = Math.sin(t * 7.0 - idx * 0.85) * (0.07 + speedFactor * 0.14);
      const lift = idx === 0 ? -0.18 - speedFactor * 0.44 + windBias : -0.05 + wave;
      seg.rotation.z = lift;
    });

    if (this.staffCrystal) {
      this.staffCrystal.rotation.y += dt * 3.0;
      this.staffCrystal.material.emissiveIntensity = state === 'flash' ? 5.0 : 2.1;
    }
    if (this.gyroRings.length === 2) {
      this.gyroRings[0].rotation.x += dt * 3.4;
      this.gyroRings[0].rotation.y += dt * 1.8;
      this.gyroRings[1].rotation.z -= dt * 4.2;
      this.gyroRings[1].rotation.y += dt * 2.2;
    }
  }
}
