import { PALETTE, PHYSICS } from '../utils/Constants.js';
import { AnimationController } from '../engine/AnimationController.js';

/**
 * Playable alpine mountaineer entity with coyote-time jump, health, and animation state.
 */
export class Player {
  constructor(x, y) {
    this.spawnX = x;
    this.spawnY = y;
    this.x = x;
    this.y = y;
    this.w = 26;
    this.h = 54;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;

    this.maxHealth = 3;
    this.health = 3;
    this.invulnTimer = 0;
    this.dead = false;
    this.victoryPose = false;
    this._footstepTimer = 0;

    this.anim = new AnimationController();
  }

  reset(x = this.spawnX, y = this.spawnY) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = 1;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBufferTimer = 0;
    this.health = this.maxHealth;
    this.invulnTimer = 0;
    this.dead = false;
    this.victoryPose = false;
    this.anim = new AnimationController();
  }

  getBounds() {
    return { x: this.x, y: this.y, w: this.w, h: this.h };
  }

  respawnAtCheckpoint(cpX, cpY) {
    this.x = cpX;
    this.y = cpY - this.h;
    this.vx = 0;
    this.vy = 0;
    this.invulnTimer = 1.4;
    this.dead = false;
  }

  takeDamage(amount = 1) {
    if (this.invulnTimer > 0 || this.dead) return false;
    this.health = Math.max(0, this.health - amount);
    this.invulnTimer = 1.1;
    this.anim.playOneShot('hurt', 0.35);
    if (this.health <= 0) {
      this.dead = true;
    }
    return true;
  }

  tryJump() {
    if (this.coyoteTimer > 0 && this.jumpBufferTimer > 0) {
      this.vy = PHYSICS.jumpVelocity;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBufferTimer = 0;
      return true;
    }
    return false;
  }

  updateTimers(dt, audio, particles) {
    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }
    if (this.grounded) {
      this.coyoteTimer = PHYSICS.coyoteTime;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }
    if (this.jumpBufferTimer > 0) {
      this.jumpBufferTimer = Math.max(0, this.jumpBufferTimer - dt);
    }

    if (this.grounded && Math.abs(this.vx) > 30) {
      this._footstepTimer -= dt * (Math.abs(this.vx) > 250 ? 1.45 : 1);
      if (this._footstepTimer <= 0) {
        this._footstepTimer = 0.28;
        audio?.playFootstep();
        particles?.emitSnowPuff(this.x + this.w * 0.5, this.y + this.h, 3);
      }
    } else {
      this._footstepTimer = 0.05;
    }

    this.anim.update(dt, this);
  }

  /**
   * Articulated alpine mountaineer character with consistent proportions,
   * parka, climbing backpack, visor helmet, scarf, gloves, and boots across 11 states.
   */
  render(ctx, camX, camY) {
    const cx = this.x + this.w * 0.5 - camX;
    const bottomY = this.y + this.h - camY;

    if (this.invulnTimer > 0 && Math.floor(this.invulnTimer * 14) % 2 === 0 && !this.dead) {
      ctx.save();
      ctx.globalAlpha = 0.45;
      this._drawCharacter(ctx, cx, bottomY);
      ctx.restore();
      return;
    }
    this._drawCharacter(ctx, cx, bottomY);
  }

  _drawCharacter(ctx, cx, bottomY) {
    const state = this.anim.state;
    const t = this.anim.time;

    ctx.save();
    ctx.translate(cx, bottomY);
    ctx.scale(this.facing, 1);

    // Subtle squash/stretch for jump & land
    let scaleX = 1;
    let scaleY = 1;
    let bodyBob = 0;
    let legSwing = 0;
    let armSwing = 0;
    let torsoTilt = 0;

    if (state === 'idle') {
      bodyBob = Math.sin(t * 2.8) * 1.4;
    } else if (state === 'walk') {
      bodyBob = Math.abs(Math.sin(t * 9)) * -2.5;
      legSwing = Math.sin(t * 9) * 0.45;
      armSwing = -legSwing * 0.7;
      torsoTilt = 0.06;
    } else if (state === 'run') {
      bodyBob = Math.abs(Math.sin(t * 14)) * -3.8;
      legSwing = Math.sin(t * 14) * 0.7;
      armSwing = -legSwing * 0.85;
      torsoTilt = 0.14;
    } else if (state === 'jump') {
      scaleX = 0.92;
      scaleY = 1.08;
      legSwing = 0.35;
      armSwing = -0.6;
    } else if (state === 'fall') {
      scaleX = 0.95;
      scaleY = 1.05;
      legSwing = -0.25;
      armSwing = -0.9;
    } else if (state === 'land') {
      scaleX = 1.14;
      scaleY = 0.86;
    } else if (state === 'flash' || state === 'interact') {
      armSwing = -1.25;
      torsoTilt = 0.1;
    } else if (state === 'hurt') {
      torsoTilt = -0.28;
    } else if (state === 'victory') {
      bodyBob = Math.abs(Math.sin(t * 6)) * -4;
      armSwing = -1.5;
    } else if (state === 'death') {
      ctx.rotate(-Math.PI * 0.48);
      ctx.translate(0, 14);
    }

    ctx.scale(scaleX, scaleY);
    ctx.translate(0, bodyBob);
    ctx.rotate(torsoTilt);

    // Ground contact shadow
    if (this.grounded) {
      ctx.fillStyle = 'rgba(4, 16, 27, 0.45)';
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Back leg
    this._drawLeg(ctx, -3, -20, -legSwing, '#0A253A', '#061522');
    // Front leg
    this._drawLeg(ctx, 3, -20, legSwing, '#123A57', '#091E30');

    // Climbing Backpack
    ctx.fillStyle = '#164A68';
    ctx.strokeStyle = PALETTE.iceCyan;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.roundRect(-16, -42, 10, 20, 3);
    ctx.fill();
    ctx.stroke();

    // Rope coil on backpack
    ctx.strokeStyle = PALETTE.hazardAmber;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(-11, -26, 4.5, 0, Math.PI * 2);
    ctx.stroke();

    // Torso / Alpine Winter Parka
    ctx.fillStyle = '#EDF8FC';
    ctx.strokeStyle = PALETTE.glacierBlue;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(-9, -43, 18, 24, 5);
    ctx.fill();
    ctx.stroke();

    // Teal expedition stripe on jacket
    ctx.fillStyle = PALETTE.auroraTeal;
    ctx.fillRect(-8, -32, 16, 5);

    // Trailing Scarf
    const scarfWave = Math.sin(t * 8) * 3;
    ctx.strokeStyle = PALETTE.auroraViolet;
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-4, -42);
    ctx.quadraticCurveTo(-14, -40 + scarfWave, -22, -35 - scarfWave * 0.5);
    ctx.stroke();

    // Head + Alpine Helmet + Cyan Goggles
    ctx.fillStyle = '#F3D4C0';
    ctx.beginPath();
    ctx.arc(1, -50, 8.5, 0, Math.PI * 2);
    ctx.fill();

    // Helmet shell
    ctx.fillStyle = '#0F3650';
    ctx.strokeStyle = PALETTE.snowWhite;
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(1, -52, 9.2, Math.PI, Math.PI * 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Glowing Goggles Visor
    ctx.fillStyle = PALETTE.iceCyan;
    ctx.beginPath();
    ctx.roundRect(2, -53, 8, 4.5, 2);
    ctx.fill();

    // Front Arm + Glove (holds Stroboscope Beacon when flashing)
    ctx.save();
    ctx.translate(2, -39);
    ctx.rotate(armSwing);
    ctx.strokeStyle = PALETTE.snowWhite;
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(5, 14);
    ctx.stroke();
    ctx.fillStyle = PALETTE.hazardAmber;
    ctx.beginPath();
    ctx.arc(6, 16, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    ctx.restore();
  }

  _drawLeg(ctx, ox, oy, swing, pantColor, bootColor) {
    ctx.save();
    ctx.translate(ox, oy);
    ctx.rotate(swing);
    ctx.strokeStyle = pantColor;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 14);
    ctx.stroke();

    ctx.fillStyle = bootColor;
    ctx.beginPath();
    ctx.roundRect(-3, 13, 9, 6, 2);
    ctx.fill();
    ctx.restore();
  }
}
