import * as THREE from '../vendor/three.module.js';

/**
 * Builds an attractive, sculpted 3D alpine expedition protagonist ("Lyra")
 * with expressive facial features, flowing auburn ponytail, fur-lined hood,
 * tailored expedition parka, climbing harness, articulated limbs, glowing
 * stroboscope staff, and multi-segment billowing expedition cloak.
 */
export class CharacterRig3D {
  constructor() {
    this.root = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.root.add(this.bodyPivot);

    this.cloakSegments = [];
    this._buildRig();
  }

  _buildRig() {
    const skinMat = new THREE.MeshStandardMaterial({
      color: 0xf4cab3,
      roughness: 0.48,
      metalness: 0.02,
    });
    const hairMat = new THREE.MeshStandardMaterial({
      color: 0x3b1f1a,
      roughness: 0.42,
      metalness: 0.08,
    });
    const parkaMainMat = new THREE.MeshStandardMaterial({
      color: 0xeaf6fb,
      roughness: 0.55,
      metalness: 0.05,
    });
    const parkaTealMat = new THREE.MeshStandardMaterial({
      color: 0x1a7f8e,
      roughness: 0.45,
      metalness: 0.12,
    });
    const pantsMat = new THREE.MeshStandardMaterial({
      color: 0x142638,
      roughness: 0.65,
      metalness: 0.05,
    });
    const bootMat = new THREE.MeshStandardMaterial({
      color: 0x1e1819,
      roughness: 0.48,
      metalness: 0.18,
    });
    const furMat = new THREE.MeshStandardMaterial({
      color: 0xd9e8ef,
      roughness: 0.92,
      metalness: 0,
    });
    const goldMat = new THREE.MeshStandardMaterial({
      color: 0xffb45c,
      roughness: 0.25,
      metalness: 0.85,
      emissive: 0x3b2204,
      emissiveIntensity: 0.35,
    });
    const cloakMat = new THREE.MeshStandardMaterial({
      color: 0x5c3e9e,
      roughness: 0.68,
      metalness: 0.05,
      side: THREE.DoubleSide,
    });
    const cyanGlowMat = new THREE.MeshStandardMaterial({
      color: 0x68e1f2,
      emissive: 0x29c9b5,
      emissiveIntensity: 1.4,
      roughness: 0.15,
      metalness: 0.2,
    });

    // === HIPS & LEGS ===
    this.hips = new THREE.Group();
    this.hips.position.y = 0.78;
    this.bodyPivot.add(this.hips);

    this.leftLeg = this._createLeg(pantsMat, bootMat, furMat, goldMat);
    this.leftLeg.hip.position.set(0, 0, 0.11);
    this.hips.add(this.leftLeg.hip);

    this.rightLeg = this._createLeg(pantsMat, bootMat, furMat, goldMat);
    this.rightLeg.hip.position.set(0, 0, -0.11);
    this.hips.add(this.rightLeg.hip);

    // === TORSO / TAILORED EXPEDITION JACKET ===
    this.torso = new THREE.Group();
    this.torso.position.y = 0.04;
    this.hips.add(this.torso);

    // Waist & ribcage silhouette (tapered athletic feminine proportions)
    const waist = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.17, 0.22, 14), parkaTealMat);
    waist.position.y = 0.12;
    waist.scale.set(0.88, 1, 1.12);
    waist.castShadow = true;
    this.torso.add(waist);

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.145, 0.28, 14), parkaMainMat);
    chest.position.y = 0.35;
    chest.scale.set(0.92, 1, 1.18);
    chest.castShadow = true;
    this.torso.add(chest);

    // Gold expedition belt + buckle
    const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.165, 0.055, 14), bootMat);
    belt.position.y = 0.06;
    belt.scale.set(0.92, 1, 1.14);
    this.torso.add(belt);

    const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 0.08), goldMat);
    buckle.position.set(0.14, 0.06, 0);
    this.torso.add(buckle);

    // Fur collar framing neck & shoulders
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.052, 10, 18), furMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(-0.01, 0.51, 0);
    collar.castShadow = true;
    this.torso.add(collar);

    // Compact expedition backpack + coiled climbing rope
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.32, 0.24), parkaTealMat);
    pack.position.set(-0.18, 0.31, 0);
    pack.castShadow = true;
    this.torso.add(pack);

    const ropeCoil = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 8, 16), goldMat);
    ropeCoil.rotation.y = Math.PI / 2;
    ropeCoil.position.set(-0.275, 0.26, 0);
    this.torso.add(ropeCoil);

    // === MULTI-SEGMENT FLOWING EXPEDITION CLOAK & SCARF ===
    let parentLink = this.torso;
    let offsetY = 0.47;
    let offsetX = -0.14;
    for (let i = 0; i < 4; i += 1) {
      const segPivot = new THREE.Group();
      segPivot.position.set(offsetX, offsetY, 0);
      const segMesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.03, 0.22, 0.28 + i * 0.03),
        cloakMat
      );
      segMesh.position.y = -0.11;
      segMesh.castShadow = true;
      segPivot.add(segMesh);
      parentLink.add(segPivot);
      this.cloakSegments.push(segPivot);
      parentLink = segPivot;
      offsetY = -0.2;
      offsetX = 0;
    }

    // === HEAD & EXPRESSIVE FACE ===
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0.02, 0.56, 0);
    this.torso.add(this.headGroup);

    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.09, 10), skinMat);
    neck.position.y = 0.02;
    this.headGroup.add(neck);

    const head = new THREE.Mesh(new THREE.SphereGeometry(0.135, 18, 16), skinMat);
    head.position.y = 0.14;
    head.scale.set(0.96, 1.08, 0.92);
    head.castShadow = true;
    this.headGroup.add(head);

    // Subtle rosy cheek blush accents & sculpted nose
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.045, 6), skinMat);
    nose.rotation.z = -Math.PI / 2;
    nose.position.set(0.13, 0.135, 0);
    this.headGroup.add(nose);

    // Expressive eyes
    const eyeWhiteMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const irisMat = new THREE.MeshBasicMaterial({ color: 0x3bd8ec });
    const pupilMat = new THREE.MeshBasicMaterial({ color: 0x091a28 });

    for (const side of [-1, 1]) {
      const eyeGroup = new THREE.Group();
      eyeGroup.position.set(0.112, 0.155, side * 0.048);

      const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.022, 10, 10), eyeWhiteMat);
      sclera.scale.set(0.55, 1, 1);
      eyeGroup.add(sclera);

      const iris = new THREE.Mesh(new THREE.SphereGeometry(0.014, 10, 10), irisMat);
      iris.position.x = 0.01;
      eyeGroup.add(iris);

      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), pupilMat);
      pupil.position.x = 0.016;
      eyeGroup.add(pupil);

      const brow = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.036), hairMat);
      brow.position.set(0.006, 0.03, 0);
      brow.rotation.x = side * -0.14;
      eyeGroup.add(brow);

      this.headGroup.add(eyeGroup);
    }

    // Swept Hair & Forehead Goggles + Fur-Lined Hood
    const hairCrown = new THREE.Mesh(
      new THREE.SphereGeometry(0.142, 16, 14, 0, Math.PI * 2, 0, Math.PI * 0.62),
      hairMat
    );
    hairCrown.position.set(-0.015, 0.155, 0);
    hairCrown.rotation.z = 0.25;
    this.headGroup.add(hairCrown);

    // Swept side bangs framing the face
    for (const side of [-1, 1]) {
      const bang = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.09, 4, 8), hairMat);
      bang.position.set(0.075, 0.165, side * 0.088);
      bang.rotation.z = -0.35;
      bang.rotation.x = side * 0.22;
      this.headGroup.add(bang);
    }

    // Dynamic Ponytail
    this.ponytail = new THREE.Group();
    this.ponytail.position.set(-0.13, 0.18, 0);
    const tailMesh = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.26, 10), hairMat);
    tailMesh.rotation.z = Math.PI * 0.72;
    tailMesh.position.set(-0.1, -0.06, 0);
    this.ponytail.add(tailMesh);
    this.headGroup.add(this.ponytail);

    // Glowing Alpine Visor Goggles resting on forehead
    const goggleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.138, 0.014, 8, 18), bootMat);
    goggleStrap.rotation.y = Math.PI / 2;
    goggleStrap.rotation.x = Math.PI / 2;
    goggleStrap.position.set(0, 0.22, 0);
    this.headGroup.add(goggleStrap);

    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.042, 0.14), cyanGlowMat);
    visor.position.set(0.115, 0.22, 0);
    this.headGroup.add(visor);

    // === ARMS + STROBOSCOPE BEACON STAFF ===
    this.leftArm = this._createArm(parkaMainMat, parkaTealMat, bootMat, false);
    this.leftArm.shoulder.position.set(0, 0.45, 0.2);
    this.torso.add(this.leftArm.shoulder);

    this.rightArm = this._createArm(parkaMainMat, parkaTealMat, bootMat, true, goldMat, cyanGlowMat);
    this.rightArm.shoulder.position.set(0, 0.45, -0.2);
    this.torso.add(this.rightArm.shoulder);

    // Warm character rim & lantern glow
    this.lanternLight = new THREE.PointLight(0x68e1f2, 2.6, 7.5, 1.5);
    this.lanternLight.position.set(0.35, 1.25, 0.55);
    this.root.add(this.lanternLight);
  }

  _createLeg(pantsMat, bootMat, furMat, goldMat) {
    const hip = new THREE.Group();
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.072, 0.24, 6, 10), pantsMat);
    thigh.position.y = -0.18;
    thigh.castShadow = true;
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.37;
    hip.add(knee);

    const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.06, 0.22, 6, 10), pantsMat);
    shin.position.y = -0.15;
    shin.castShadow = true;
    knee.add(shin);

    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.074, 0.07, 10), furMat);
    cuff.position.y = -0.24;
    knee.add(cuff);

    const boot = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.11, 0.13), bootMat);
    boot.position.set(0.04, -0.33, 0);
    boot.castShadow = true;
    knee.add(boot);

    const crampon = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.02, 0.135), goldMat);
    crampon.position.set(0.04, -0.385, 0);
    knee.add(crampon);

    return { hip, knee };
  }

  _createArm(parkaMat, trimMat, gloveMat, hasLantern, goldMat, glowMat) {
    const shoulder = new THREE.Group();
    const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.056, 0.19, 6, 10), parkaMat);
    upper.position.y = -0.14;
    upper.castShadow = true;
    shoulder.add(upper);

    const elbow = new THREE.Group();
    elbow.position.y = -0.27;
    shoulder.add(elbow);

    const forearm = new THREE.Mesh(new THREE.CapsuleGeometry(0.048, 0.17, 6, 10), trimMat);
    forearm.position.y = -0.12;
    forearm.castShadow = true;
    elbow.add(forearm);

    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), gloveMat);
    glove.position.y = -0.24;
    elbow.add(glove);

    if (hasLantern) {
      // Sleek Alpine Stroboscope Beacon Staff
      const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.015, 0.72, 8), goldMat);
      staff.rotation.z = Math.PI / 2.2;
      staff.position.set(0.14, -0.24, 0);
      elbow.add(staff);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), glowMat);
      crystal.position.set(0.49, -0.19, 0);
      elbow.add(crystal);
      this.staffCrystal = crystal;
    }

    return { shoulder, elbow };
  }

  update(dt, player, windForce = 0) {
    const state = player.anim.state;
    const t = player.anim.time;

    // Smooth facing rotation (+X right, -X left)
    const targetRotY = player.facing >= 0 ? 0 : Math.PI;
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
      rArm = 1.65;
      rElbow = 0.1;
      lArm = -0.35;
      torsoLean = -0.1;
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
      this.hips.position.y = 0.78 + bob;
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

    // Flowing cape & ponytail physics simulation
    const speedFactor = Math.min(1.2, Math.abs(player.vx) / 280);
    const windBias = (windForce * player.facing) * -0.004;
    this.ponytail.rotation.z = -0.18 - speedFactor * 0.45 + Math.sin(t * 7) * 0.08;

    this.cloakSegments.forEach((seg, idx) => {
      const wave = Math.sin(t * 6.5 - idx * 0.9) * (0.08 + speedFactor * 0.14);
      const lift = idx === 0 ? -0.16 - speedFactor * 0.42 + windBias : -0.06 + wave;
      seg.rotation.z = lift;
    });

    if (this.staffCrystal) {
      this.staffCrystal.rotation.y += dt * 2.5;
      this.staffCrystal.material.emissiveIntensity = state === 'flash' ? 4.0 : 1.4;
    }
  }
}
