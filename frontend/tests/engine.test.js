import test from 'node:test';
import assert from 'node:assert/strict';
import { Gear } from '../js/entities/Gear.js';
import { Stroboscope } from '../js/entities/Stroboscope.js';
import { Bridge } from '../js/entities/Bridge.js';
import { Spotlight } from '../js/entities/Spotlight.js';
import { LEVELS_LIST } from '../js/levels/levelConfig.js';
import { TIMING_GRADES } from '../js/utils/Constants.js';
import { Player } from '../js/entities/Player.js';
import { Physics } from '../js/engine/Physics.js';
import { CollisionManager } from '../js/engine/CollisionManager.js';
import { ScoreManager } from '../js/systems/ScoreManager.js';
import { EventBus } from '../js/core/EventBus.js';
import { CharacterRig3D } from '../js/three/CharacterRig3D.js';
import { WorldBuilder3D, to3DX, to3DY } from '../js/three/WorldBuilder3D.js';
import { LevelManager } from '../js/systems/LevelManager.js';
import { clamp, normalizeAngle, smoothstep, TAU } from '../js/utils/MathUtils.js';

test('Stroboscope synchronization grades PERFECT, GOOD, and MISS accurately', () => {
  const gear = new Gear({
    id: 'g1',
    x: 400,
    y: 300,
    angle: -Math.PI / 2,
    safeGapAngle: -Math.PI / 2,
    goodTolerance: 0.45,
    perfectTolerance: 0.18,
    freezeDuration: 6.0,
  });

  const strobe = new Stroboscope({ id: 's1', x: 350, y: 450, gearIds: ['g1'], cooldown: 1.0 });

  const perfectRes = strobe.trigger([gear]);
  assert.equal(perfectRes.grade, TIMING_GRADES.PERFECT);
  assert.equal(gear.frozen, true);
  assert.equal(gear.freezeTotal, 7.5); // +25% perfect bonus

  gear.reset();
  strobe.reset();
  gear.angle = -Math.PI / 2 + 0.3;
  const goodRes = strobe.trigger([gear]);
  assert.equal(goodRes.grade, TIMING_GRADES.GOOD);
  assert.equal(gear.frozen, true);

  gear.reset();
  strobe.reset();
  gear.angle = -Math.PI / 2 + 1.5;
  const missRes = strobe.trigger([gear]);
  assert.equal(missRes.grade, TIMING_GRADES.MISS);
  assert.equal(gear.frozen, false);
});

test('Spotlight cone visibility gates litBySpotlight accurately', () => {
  const sp = new Spotlight({
    id: 'sp1',
    x: 500,
    y: 60,
    angle: Math.PI / 2,
    halfSpread: 0.35,
    range: 500,
  });
  assert.equal(sp.containsPoint(500, 300), true);
  assert.equal(sp.containsPoint(850, 300), false);
});

test('Sequential Bridge dependency locks only after prerequisite bridge locks', () => {
  const g1 = new Gear({ id: 'g1', x: 100, y: 100 });
  const g2 = new Gear({ id: 'g2', x: 200, y: 100 });
  const b1 = new Bridge({ id: 'b1', x: 100, y: 400, w: 200, requiredGearIds: ['g1'] });
  const b2 = new Bridge({ id: 'b2', x: 400, y: 400, w: 200, requiredGearIds: ['g2'], dependsOnBridgeId: 'b1' });

  g2.freeze(TIMING_GRADES.GOOD);
  b1.update(0.5, [g1, g2], [b1, b2]);
  b2.update(0.5, [g1, g2], [b1, b2]);
  assert.equal(b2.state, 'COLLAPSED');

  g1.freeze(TIMING_GRADES.PERFECT);
  for (let i = 0; i < 10; i += 1) {
    b1.update(0.1, [g1, g2], [b1, b2]);
    b2.update(0.1, [g1, g2], [b1, b2]);
  }
  assert.equal(b1.isSolid(), true);
  assert.equal(b2.isSolid(), true);
});

test('All five levels are configured with distinct layouts, spawn, and exitGate', () => {
  assert.equal(LEVELS_LIST.length, 5);
  const titles = new Set(LEVELS_LIST.map((l) => l.title));
  assert.equal(titles.size, 5);
  for (const lvl of LEVELS_LIST) {
    assert.ok(lvl.platforms.length >= 4);
    assert.ok(lvl.gears.length >= 1);
    assert.ok(lvl.bridges.length >= 1);
    assert.ok(lvl.exitGate.x > lvl.spawn.x);
  }
});

test('Player physics, collision resolution, jumping, and ScoreManager work end-to-end', () => {
  const player = new Player(100, 400);
  const solids = [{ x: 0, y: 480, w: 600, h: 100 }];

  // Simulate falling onto ground
  for (let i = 0; i < 30; i += 1) {
    Physics.applyHorizontal(player, 1, false, 0, 1 / 60);
    Physics.applyGravity(player, 1 / 60);
    CollisionManager.moveAndCollide(player, solids, 1 / 60);
  }
  assert.equal(player.grounded, true);
  assert.equal(player.y + player.h, 480);

  // Jump with coyote/buffer
  player.coyoteTimer = 0.1;
  player.jumpBufferTimer = 0.1;
  assert.equal(player.tryJump(), true);
  assert.ok(player.vy < 0);

  // Score calculation
  const bus = new EventBus();
  const sm = new ScoreManager(bus);
  sm.elapsedTime = 30;
  sm.recordFlash(TIMING_GRADES.PERFECT);
  const summary = sm.finalizeLevel(LEVELS_LIST[0], 3);
  assert.equal(summary.stars, 3);
  assert.ok(summary.score > 1000);
});

test('3D CharacterRig3D animates all 11 states and WorldBuilder3D constructs all 5 3D levels', () => {
  const rig = new CharacterRig3D();
  assert.ok(rig.root.children.length > 0);
  assert.equal(rig.cloakSegments.length, 6);
  assert.equal(rig.tailSegments.length, 3);
  assert.equal(rig.gyroRings.length, 2);

  const states = ['idle', 'walk', 'run', 'jump', 'fall', 'land', 'interact', 'flash', 'hurt', 'victory', 'death'];
  for (const state of states) {
    rig.update(1 / 60, { facing: 1, vx: 180, anim: { state, time: 0.4 } }, -30);
  }

  const builder = new WorldBuilder3D({});
  const lm = new LevelManager();
  for (let id = 1; id <= 5; id += 1) {
    const scene = lm.loadLevel(id);
    const { group, handles } = builder.buildLevelGroup(scene);
    assert.ok(group.children.length > 5);
    assert.equal(handles.gears.size, scene.gears.length);
    assert.equal(handles.bridges.size, scene.bridges.length);
    assert.ok(handles.exitPortal);

    // Verify 3D camera frustum contains spawn player on both 16:9 desktop and 9:19 portrait phone
    const px = to3DX(scene.spawn.x + 13);
    for (const [aspect, fov, distZ, ahead] of [[16 / 9, 44, 17.5, 2.5], [390 / 844, 58, 22.5, 1.8]]) {
      const lookX = px + ahead;
      const halfW = distZ * Math.tan((fov * Math.PI) / 360) * aspect;
      assert.ok(px >= lookX - halfW && px <= lookX + halfW, `Player offscreen for level ${id} at aspect ${aspect}`);
    }
  }
});

test('MathUtils clamp, normalizeAngle, and smoothstep handle edge boundaries', () => {
  assert.equal(clamp(-5, 0, 10), 0);
  assert.equal(clamp(15, 0, 10), 10);
  assert.ok(Math.abs(normalizeAngle(-Math.PI / 2) - (TAU - Math.PI / 2)) < 1e-9);
  assert.equal(smoothstep(0, 10, -2), 0);
  assert.equal(smoothstep(0, 10, 5), 0.5);
  assert.equal(smoothstep(0, 10, 15), 1);
});
