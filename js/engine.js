import {
  TOWER_DEFS,
  ENEMY_DEFS,
  ABILITY_DEFS,
  CAMPAIGN_MAX_WAVE,
  buildWaveDefinition,
} from './config.js';
import { getMapById } from './maps.js';
import {
  GRID_COLS,
  GRID_ROWS,
  CELL_SIZE,
  inBounds,
  cellToWorld,
  worldToCell,
  computeDistanceField,
  extractGridPath,
  validateMazePlacement,
} from './pathfinding.js';
import { sound } from './audio.js';

let nextEntityId = 1;

function dist(x1, y1, x2, y2) {
  return Math.hypot(x2 - x1, y2 - y1);
}

function distToSegment(px, py, x1, y1, x2, y2) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const lenSq = dx * dx + dy * dy;
  if (lenSq === 0) return dist(px, py, x1, y1);
  let t = ((px - x1) * dx + (py - y1) * dy) / lenSq;
  t = Math.max(0, Math.min(1, t));
  return dist(px, py, x1 + t * dx, y1 + t * dy);
}

export class GameEngine {
  constructor({ onStateChange, onToast, onGameEnd }) {
    this.onStateChange = onStateChange;
    this.onToast = onToast;
    this.onGameEnd = onGameEnd;

    this.map = null;
    this.credits = 0;
    this.lives = 20;
    this.score = 0;
    this.wave = 0;
    this.waveActive = false;
    this.spawningComplete = true;
    this.autoWave = false;
    this.autoWaveDelay = 0;

    this.speed = 1;
    this.paused = false;
    this.gameOver = false;
    this.victoryAchieved = false;
    this.endlessMode = false;

    // Selection & interaction state
    this.selectedBuildType = null;
    this.selectedTowerId = null;
    this.targetingAbility = null; // 'orbital' | null
    this.hoverCell = null;
    this.hoverWorld = null;
    this.hoverPlacement = null; // { valid, reason, previewPaths }

    // Map geometry & pathing
    this.padSet = new Set();
    this.pathCellSet = new Set();
    this.obstacleSet = new Set();
    this.blockedSet = new Set();
    this.distField = null;
    this.worldPaths = [];
    this.spawns = [];
    this.goal = { c: 19, r: 6 };

    // Entities
    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.arcs = [];
    this.pulses = [];
    this.particles = [];
    this.floatingTexts = [];
    this.orbitalStrikes = [];
    this.spawnQueue = [];

    // Ability timers & buffs
    this.abilityCooldowns = {
      orbital: 0,
      emp: 0,
    };
    this.empBoostTimer = 0;
    this.screenShake = 0;
    this.gameTime = 0;

    this.records = this.loadRecords();
  }

  loadRecords() {
    try {
      const raw = localStorage.getItem('lunar_bastion_records_v1');
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  }

  saveRecord() {
    if (!this.map) return;
    const prev = this.records[this.map.id] || { bestWave: 0, highScore: 0 };
    const clearedWave = this.waveActive ? Math.max(0, this.wave - 1) : this.wave;
    const bestWave = Math.max(prev.bestWave, clearedWave);
    const highScore = Math.max(prev.highScore, Math.floor(this.score));
    this.records[this.map.id] = { bestWave, highScore };
    try {
      localStorage.setItem('lunar_bastion_records_v1', JSON.stringify(this.records));
    } catch {
      // Ignore storage quota errors
    }
  }

  loadMap(mapId) {
    this.map = getMapById(mapId);
    this.credits = this.map.startingCredits;
    this.lives = this.map.startingLives;
    this.score = 0;
    this.wave = 0;
    this.waveActive = false;
    this.spawningComplete = true;
    this.autoWaveDelay = 0;

    this.paused = false;
    this.gameOver = false;
    this.victoryAchieved = false;
    this.endlessMode = false;

    this.selectedBuildType = 'vulcan';
    this.selectedTowerId = null;
    this.targetingAbility = null;
    this.hoverPlacement = null;

    this.towers = [];
    this.enemies = [];
    this.projectiles = [];
    this.arcs = [];
    this.pulses = [];
    this.particles = [];
    this.floatingTexts = [];
    this.orbitalStrikes = [];
    this.spawnQueue = [];

    this.abilityCooldowns = { orbital: 0, emp: 0 };
    this.empBoostTimer = 0;
    this.screenShake = 0;

    this.padSet.clear();
    this.pathCellSet.clear();
    this.obstacleSet.clear();
    this.blockedSet.clear();

    if (this.map.mode === 'path') {
      for (const pad of this.map.pads) {
        this.padSet.add(`${pad.c},${pad.r}`);
      }
      this.spawns = this.map.paths.map((p) => ({ ...p[0] }));
      const lastWaypoints = this.map.paths[0];
      this.goal = { ...lastWaypoints[lastWaypoints.length - 1] };

      this.worldPaths = this.map.paths.map((waypoints) => {
        // Rasterize segments into pathCellSet
        for (let i = 0; i < waypoints.length - 1; i++) {
          const a = waypoints[i];
          const b = waypoints[i + 1];
          const steps = Math.max(Math.abs(b.c - a.c), Math.abs(b.r - a.r));
          for (let s = 0; s <= steps; s++) {
            const c = Math.round(a.c + ((b.c - a.c) * s) / Math.max(1, steps));
            const r = Math.round(a.r + ((b.r - a.r) * s) / Math.max(1, steps));
            this.pathCellSet.add(`${c},${r}`);
          }
        }
        return waypoints.map((wp) => cellToWorld(wp.c, wp.r));
      });
    } else {
      this.spawns = this.map.spawns.map((s) => ({ ...s }));
      this.goal = { ...this.map.goal };
      for (const obs of this.map.obstacles) {
        this.obstacleSet.add(`${obs.c},${obs.r}`);
      }
      this.recalculateMazePaths();
    }

    this.updateHoverPreview();
    this.notifyUI();
  }

  recalculateMazePaths() {
    this.blockedSet = new Set(this.obstacleSet);
    for (const t of this.towers) {
      this.blockedSet.add(`${t.c},${t.r}`);
    }
    this.distField = computeDistanceField(this.goal, this.blockedSet);
    this.worldPaths = this.spawns.map(
      (sp) => extractGridPath(sp.c, sp.r, this.goal, this.distField) || [cellToWorld(sp.c, sp.r), cellToWorld(this.goal.c, this.goal.r)]
    );

    // Reroute active ground enemies smoothly
    for (const enemy of this.enemies) {
      if (enemy.flying) continue;
      const cell = worldToCell(enemy.x, enemy.y);
      const newPath = extractGridPath(cell.c, cell.r, this.goal, this.distField);
      if (newPath && newPath.length > 0) {
        // If newPath has a second node and enemy is already closer to node 1 than a full cell, advance cleanly
        if (newPath.length > 1) {
          const dNext = dist(enemy.x, enemy.y, newPath[1].x, newPath[1].y);
          enemy.waypoints = newPath;
          enemy.wpIndex = dNext < CELL_SIZE * 0.95 ? 1 : 0;
        } else {
          enemy.waypoints = newPath;
          enemy.wpIndex = 0;
        }
      }
    }
  }

  getSelectedTower() {
    if (!this.selectedTowerId) return null;
    return this.towers.find((t) => t.id === this.selectedTowerId) || null;
  }

  selectBuildType(typeId) {
    this.targetingAbility = null;
    if (this.selectedBuildType === typeId) {
      this.selectedBuildType = null;
    } else {
      this.selectedBuildType = typeId;
      this.selectedTowerId = null;
    }
    sound.playUiClick();
    this.updateHoverPreview();
    this.notifyUI();
  }

  cancelSelection() {
    this.selectedBuildType = null;
    this.selectedTowerId = null;
    this.targetingAbility = null;
    this.hoverPlacement = null;
    this.notifyUI();
  }

  setHover(worldX, worldY) {
    if (worldX === null || worldY === null) {
      this.hoverWorld = null;
      this.hoverCell = null;
      this.hoverPlacement = null;
      return;
    }
    this.hoverWorld = { x: worldX, y: worldY };
    const cell = worldToCell(worldX, worldY);
    const changed = !this.hoverCell || this.hoverCell.c !== cell.c || this.hoverCell.r !== cell.r;
    this.hoverCell = inBounds(cell.c, cell.r) ? cell : null;
    if (changed) {
      this.updateHoverPreview();
    }
  }

  updateHoverPreview() {
    if (!this.map || !this.hoverCell || !this.selectedBuildType || this.targetingAbility) {
      this.hoverPlacement = null;
      return;
    }
    const { c, r } = this.hoverCell;
    const key = `${c},${r}`;
    const existing = this.towers.find((t) => t.c === c && t.r === r);
    if (existing) {
      this.hoverPlacement = { valid: false, reason: 'Turret installed' };
      return;
    }

    if (this.map.mode === 'path') {
      const onPad = this.padSet.has(key);
      this.hoverPlacement = onPad
        ? { valid: true, reason: '' }
        : { valid: false, reason: 'Deploy on tactical pad' };
    } else {
      const groundCells = this.enemies
        .filter((e) => !e.flying)
        .map((e) => worldToCell(e.x, e.y));
      const check = validateMazePlacement({
        candC: c,
        candR: r,
        spawns: this.spawns,
        goal: this.goal,
        baseBlockedSet: this.blockedSet,
        groundEnemyCells: groundCells,
      });
      if (check.valid) {
        const previewPaths = this.spawns.map(
          (sp) => extractGridPath(sp.c, sp.r, this.goal, check.distField) || []
        );
        this.hoverPlacement = { valid: true, previewPaths };
      } else {
        this.hoverPlacement = { valid: false, reason: check.reason };
      }
    }
  }

  handleCanvasClick(worldX, worldY) {
    if (this.gameOver) return;
    sound.init();

    // 1. Orbital Strike targeting
    if (this.targetingAbility === 'orbital') {
      this.triggerOrbitalStrike(worldX, worldY);
      return;
    }

    const cell = worldToCell(worldX, worldY);
    if (!inBounds(cell.c, cell.r)) return;

    // 2. Clicking an existing tower selects it
    const clickedTower = this.towers.find((t) => t.c === cell.c && t.r === cell.r);
    if (clickedTower) {
      this.selectedTowerId = clickedTower.id;
      this.selectedBuildType = null;
      this.hoverPlacement = null;
      sound.playUiClick();
      this.notifyUI();
      return;
    }

    // 3. Attempting to build selected tower
    if (this.selectedBuildType) {
      this.tryBuildTower(cell.c, cell.r, this.selectedBuildType);
      return;
    }

    // 4. Deselect
    if (this.selectedTowerId) {
      this.selectedTowerId = null;
      this.notifyUI();
    }
  }

  tryBuildTower(c, r, typeId) {
    const def = TOWER_DEFS[typeId];
    if (!def) return false;

    this.hoverCell = { c, r };
    this.updateHoverPreview();

    if (!this.hoverPlacement || !this.hoverPlacement.valid) {
      sound.playError();
      if (this.hoverPlacement && this.hoverPlacement.reason) {
        this.onToast?.(this.hoverPlacement.reason, 'warn');
      }
      return false;
    }

    if (this.credits < def.cost) {
      sound.playError();
      this.onToast?.(`Insufficient energy (${def.cost} ⚡ required)`, 'warn');
      return false;
    }

    this.credits -= def.cost;
    const pos = cellToWorld(c, r);
    const tower = {
      id: nextEntityId++,
      type: typeId,
      c,
      r,
      x: pos.x,
      y: pos.y,
      tierIndex: 0,
      invested: def.cost,
      angle: 0,
      cooldown: 0,
      recoil: 0,
      barrelSide: 1,
      targetMode: 'first',
      lockedTargetId: null,
      lockTime: 0,
      totalDamage: 0,
      kills: 0,
    };

    this.towers.push(tower);
    if (this.map.mode === 'maze') {
      this.recalculateMazePaths();
    }

    this.spawnParticles(pos.x, pos.y, def.color, 10, 80);
    sound.playBuild();
    this.updateHoverPreview();
    this.notifyUI();
    return true;
  }

  upgradeSelectedTower() {
    const tower = this.getSelectedTower();
    if (!tower) return false;
    const def = TOWER_DEFS[tower.type];
    const nextTier = def.tiers[tower.tierIndex + 1];
    if (!nextTier) return false;

    if (this.credits < nextTier.upgradeCost) {
      sound.playError();
      this.onToast?.('Insufficient energy for upgrade', 'warn');
      return false;
    }

    this.credits -= nextTier.upgradeCost;
    tower.tierIndex += 1;
    tower.invested += nextTier.upgradeCost;
    this.spawnParticles(tower.x, tower.y, '#10b981', 14, 110);
    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 16,
      text: `TIER ${tower.tierIndex + 1}`,
      color: '#6ee7b7',
      ttl: 0.9,
      maxTtl: 0.9,
    });
    sound.playUpgrade();
    this.notifyUI();
    return true;
  }

  sellSelectedTower() {
    const tower = this.getSelectedTower();
    if (!tower) return false;
    const refund = Math.round(tower.invested * 0.75);
    this.credits += refund;
    this.towers = this.towers.filter((t) => t.id !== tower.id);
    this.selectedTowerId = null;

    if (this.map.mode === 'maze') {
      this.recalculateMazePaths();
    }

    this.floatingTexts.push({
      x: tower.x,
      y: tower.y - 10,
      text: `+${refund} ⚡`,
      color: '#fbbf24',
      ttl: 0.9,
      maxTtl: 0.9,
    });
    this.spawnParticles(tower.x, tower.y, '#94a3b8', 10, 70);
    sound.playSell();
    this.updateHoverPreview();
    this.notifyUI();
    return true;
  }

  setTowerTargetMode(mode) {
    const tower = this.getSelectedTower();
    if (!tower) return;
    tower.targetMode = mode;
    sound.playUiClick();
    this.notifyUI();
  }

  activateAbility(abilityId) {
    if (this.gameOver) return;
    if (this.abilityCooldowns[abilityId] > 0) {
      sound.playError();
      return;
    }

    if (abilityId === 'orbital') {
      this.targetingAbility = this.targetingAbility === 'orbital' ? null : 'orbital';
      if (this.targetingAbility) {
        this.selectedBuildType = null;
        this.onToast?.('Select target coordinates for Kinetic Strike', 'warn');
      }
      sound.playUiClick();
      this.notifyUI();
      return;
    }

    if (abilityId === 'emp') {
      const def = ABILITY_DEFS.emp;
      this.abilityCooldowns.emp = def.cooldown;
      this.empBoostTimer = def.turretBoostDur;
      this.targetingAbility = null;

      const corePos = cellToWorld(this.goal.c, this.goal.r);
      this.pulses.push({
        x: corePos.x,
        y: corePos.y,
        maxRadius: 1150,
        color: '#22d3ee',
        ttl: 0.65,
        maxTtl: 0.65,
        lineWidth: 4,
      });

      for (const enemy of this.enemies) {
        const stunDur = enemy.type === 'boss' ? def.stunDuration * 0.5 : def.stunDuration;
        enemy.stunTimer = Math.max(enemy.stunTimer, stunDur);
        if (enemy.shield > 0) {
          enemy.shield = Math.max(0, enemy.shield - def.shieldDamage);
        }
        this.spawnParticles(enemy.x, enemy.y, '#22d3ee', 6, 85);
      }

      sound.playEmp();
      this.onToast?.('EMP Overcharge deployed — Hostiles stunned & turrets boosted!', 'info');
      this.notifyUI();
    }
  }

  triggerOrbitalStrike(x, y) {
    if (this.abilityCooldowns.orbital > 0) return;
    const def = ABILITY_DEFS.orbital;
    this.abilityCooldowns.orbital = def.cooldown;
    this.targetingAbility = null;

    this.orbitalStrikes.push({
      x,
      y,
      radius: def.radius,
      damage: def.damage,
      timer: 0.55,
      maxTimer: 0.55,
    });

    sound.playUiClick();
    this.notifyUI();
  }

  canLaunchWave() {
    if (this.gameOver) return false;
    if (!this.waveActive) return true;
    // Allow early wave call once current wave finishes spawning
    return this.spawningComplete && this.enemies.length > 0;
  }

  launchNextWave() {
    if (!this.canLaunchWave()) return;
    if (this.paused) this.paused = false;

    // Early wave bonus if enemies are still on field
    if (this.waveActive && this.enemies.length > 0) {
      const earlyBonus = 18 + Math.min(40, this.wave * 2);
      this.credits += earlyBonus;
      this.score += earlyBonus * 5;
      this.onToast?.(`Early Wave Dispatch Bonus: +${earlyBonus} ⚡`, 'info');
    }

    this.wave += 1;
    this.waveActive = true;
    this.spawningComplete = false;
    this.autoWaveDelay = 0;

    const waveDef = buildWaveDefinition(this.wave);
    let delayCursor = 0.25;
    let laneCounter = 0;

    for (const group of waveDef.groups) {
      for (let i = 0; i < group.count; i++) {
        const laneIndex = laneCounter % this.spawns.length;
        laneCounter++;
        this.spawnQueue.push({
          delay: delayCursor,
          type: group.type,
          hpMult: group.hpMult,
          laneIndex,
        });
        delayCursor += group.interval;
      }
      delayCursor += 0.55;
    }

    // Sort ascending so index 0 is next to spawn
    this.spawnQueue.sort((a, b) => a.delay - b.delay);
    // Convert absolute delays into relative deltas from current wave start
    this.waveElapsed = 0;

    sound.playWaveStart();
    this.notifyUI();
  }

  spawnEnemy({ type, hpMult, laneIndex }) {
    const def = ENEMY_DEFS[type];
    if (!def) return;

    const spawnCell = this.spawns[laneIndex % this.spawns.length];
    const startWorld = cellToWorld(spawnCell.c, spawnCell.r);
    const goalWorld = cellToWorld(this.goal.c, this.goal.r);

    let waypoints;
    if (def.flying) {
      const offset = (Math.random() - 0.5) * 20;
      waypoints = [
        { x: startWorld.x, y: startWorld.y + offset },
        { x: goalWorld.x, y: goalWorld.y },
      ];
    } else {
      const lanePath = this.worldPaths[laneIndex % this.worldPaths.length];
      waypoints = lanePath ? lanePath.map((p) => ({ ...p })) : [startWorld, goalWorld];
    }

    const maxHp = Math.round(def.hp * hpMult);
    const maxShield = Math.round(def.shield * (1 + (hpMult - 1) * 0.75));

    this.enemies.push({
      id: nextEntityId++,
      type,
      name: def.name,
      x: waypoints[0].x,
      y: waypoints[0].y,
      angle: 0,
      hp: maxHp,
      maxHp,
      shield: maxShield,
      maxShield,
      baseSpeed: def.speed,
      armor: def.armor,
      flying: def.flying,
      reward: def.reward,
      coreDamage: def.coreDamage,
      radius: def.radius,
      color: def.color,
      waypoints,
      wpIndex: Math.min(1, waypoints.length - 1),
      remainingDist: 9999,
      slowTimer: 0,
      slowPct: 0,
      brittleTimer: 0,
      brittleBonus: 0,
      burnTimer: 0,
      burnDps: 0,
      stunTimer: 0,
      hitFlash: 0,
    });
  }

  togglePause() {
    if (this.gameOver) return;
    this.paused = !this.paused;
    sound.playUiClick();
    this.notifyUI();
  }

  cycleSpeed() {
    this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1;
    sound.playUiClick();
    this.notifyUI();
  }

  toggleAutoWave() {
    this.autoWave = !this.autoWave;
    sound.playUiClick();
    this.notifyUI();
  }

  continueEndless() {
    this.endlessMode = true;
    this.paused = false;
    sound.playUiClick();
    this.notifyUI();
  }

  update(rawDt) {
    if (!this.map || this.paused || this.gameOver) return;

    const dt = Math.min(0.05, rawDt) * this.speed;
    this.gameTime += dt;

    if (this.screenShake > 0) {
      this.screenShake = Math.max(0, this.screenShake - rawDt * 18);
    }

    // Cooldowns & buffs
    for (const key of Object.keys(this.abilityCooldowns)) {
      if (this.abilityCooldowns[key] > 0) {
        this.abilityCooldowns[key] = Math.max(0, this.abilityCooldowns[key] - dt);
      }
    }
    if (this.empBoostTimer > 0) {
      this.empBoostTimer = Math.max(0, this.empBoostTimer - dt);
    }

    // Process wave spawning
    if (this.waveActive && !this.spawningComplete) {
      this.waveElapsed += dt;
      while (this.spawnQueue.length > 0 && this.spawnQueue[0].delay <= this.waveElapsed) {
        const item = this.spawnQueue.shift();
        this.spawnEnemy(item);
      }
      if (this.spawnQueue.length === 0) {
        this.spawningComplete = true;
        this.notifyUI();
      }
    }

    // Update orbital strikes
    for (let i = this.orbitalStrikes.length - 1; i >= 0; i--) {
      const strike = this.orbitalStrikes[i];
      strike.timer -= dt;
      if (strike.timer <= 0) {
        this.detonateOrbitalStrike(strike);
        this.orbitalStrikes.splice(i, 1);
      }
    }

    // Update enemies
    this.updateEnemies(dt);

    // Update towers
    this.updateTowers(dt);

    // Update projectiles
    this.updateProjectiles(dt);

    // Update visual VFX
    this.updateEffects(dt);

    // Check wave completion
    if (this.waveActive && this.spawningComplete && this.enemies.length === 0) {
      this.handleWaveCleared();
    } else if (!this.waveActive && this.autoWave && this.wave > 0 && !this.gameOver) {
      this.autoWaveDelay -= dt;
      if (this.autoWaveDelay <= 0) {
        this.launchNextWave();
      }
    }
  }

  detonateOrbitalStrike(strike) {
    sound.playOrbitalStrike();
    this.screenShake = 8;
    this.pulses.push({
      x: strike.x,
      y: strike.y,
      maxRadius: strike.radius,
      color: '#fbbf24',
      ttl: 0.45,
      maxTtl: 0.45,
      lineWidth: 4,
      filled: true,
    });
    this.spawnParticles(strike.x, strike.y, '#f59e0b', 28, 190);
    this.spawnParticles(strike.x, strike.y, '#f8fafc', 12, 130);

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const enemy = this.enemies[i];
      const d = dist(strike.x, strike.y, enemy.x, enemy.y);
      if (d <= strike.radius + enemy.radius) {
        const falloff = 1 - 0.3 * (d / (strike.radius + enemy.radius));
        this.applyDamage(enemy, strike.damage * falloff, {
          armorPierce: 1.0,
          shieldMult: 1.5,
          isTrueDamage: true,
        });
      }
    }
  }

  updateEnemies(dt) {
    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) {
        this.enemies.splice(i, 1);
        continue;
      }

      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - dt * 6);
      if (e.slowTimer > 0) {
        e.slowTimer -= dt;
        if (e.slowTimer <= 0) e.slowPct = 0;
      }
      if (e.brittleTimer > 0) {
        e.brittleTimer -= dt;
        if (e.brittleTimer <= 0) e.brittleBonus = 0;
      }
      if (e.burnTimer > 0) {
        e.burnTimer -= dt;
        this.applyDamage(e, e.burnDps * dt, {
          armorPierce: 0.65,
          silentFlash: true,
        });
        if (e.hp <= 0) {
          this.enemies.splice(i, 1);
          continue;
        }
      }

      if (e.stunTimer > 0) {
        e.stunTimer -= dt;
      } else {
        const speedMult = 1 - e.slowPct;
        let moveLeft = e.baseSpeed * speedMult * dt;

        while (moveLeft > 0 && e.wpIndex < e.waypoints.length) {
          const target = e.waypoints[e.wpIndex];
          const dx = target.x - e.x;
          const dy = target.y - e.y;
          const segDist = Math.hypot(dx, dy);
          if (segDist > 0.001) {
            e.angle = Math.atan2(dy, dx);
          }

          if (segDist <= moveLeft) {
            e.x = target.x;
            e.y = target.y;
            moveLeft -= segDist;
            e.wpIndex += 1;
          } else {
            e.x += (dx / segDist) * moveLeft;
            e.y += (dy / segDist) * moveLeft;
            moveLeft = 0;
          }
        }
      }

      // Reached Bastion Core?
      if (e.wpIndex >= e.waypoints.length) {
        this.lives = Math.max(0, this.lives - e.coreDamage);
        this.screenShake = 5;
        this.spawnParticles(e.x, e.y, '#ef4444', 16, 120);
        this.floatingTexts.push({
          x: e.x,
          y: e.y - 14,
          text: `-${e.coreDamage} CORE`,
          color: '#ef4444',
          ttl: 1.0,
          maxTtl: 1.0,
        });
        sound.playCoreHit();
        this.enemies.splice(i, 1);
        this.notifyUI();

        if (this.lives <= 0) {
          this.triggerDefeat();
          return;
        }
        continue;
      }

      // Compute remaining distance to goal for accurate targeting
      let rem = dist(e.x, e.y, e.waypoints[e.wpIndex].x, e.waypoints[e.wpIndex].y);
      for (let w = e.wpIndex; w < e.waypoints.length - 1; w++) {
        rem += dist(
          e.waypoints[w].x,
          e.waypoints[w].y,
          e.waypoints[w + 1].x,
          e.waypoints[w + 1].y
        );
      }
      e.remainingDist = rem;
    }
  }

  selectTargetForTower(tower, def, tier) {
    let best = null;
    let bestMetric = 0;

    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      if (e.flying && !def.hitsAir) continue;
      const d = dist(tower.x, tower.y, e.x, e.y);
      if (d > tier.range + e.radius * 0.5) continue;

      let metric;
      switch (tower.targetMode) {
        case 'strong':
          metric = e.hp + e.shield;
          if (!best || metric > bestMetric) {
            best = e;
            bestMetric = metric;
          }
          break;
        case 'weak':
          metric = e.hp + e.shield;
          if (!best || metric < bestMetric) {
            best = e;
            bestMetric = metric;
          }
          break;
        case 'close':
          metric = d;
          if (!best || metric < bestMetric) {
            best = e;
            bestMetric = metric;
          }
          break;
        case 'first':
        default:
          metric = e.remainingDist;
          if (!best || metric < bestMetric) {
            best = e;
            bestMetric = metric;
          }
          break;
      }
    }

    return best;
  }

  updateTowers(dt) {
    const rateBoost = this.empBoostTimer > 0 ? 1 + ABILITY_DEFS.emp.turretBoostPct : 1;

    for (const tower of this.towers) {
      const def = TOWER_DEFS[tower.type];
      const tier = def.tiers[tower.tierIndex];

      if (tower.recoil > 0) {
        tower.recoil = Math.max(0, tower.recoil - dt * 5.5);
      }

      // Continuous Thermal Lock Beam
      if (def.isContinuousBeam) {
        let target = null;
        if (tower.lockedTargetId) {
          const prev = this.enemies.find((e) => e.id === tower.lockedTargetId);
          if (
            prev &&
            prev.hp > 0 &&
            dist(tower.x, tower.y, prev.x, prev.y) <= tier.range + prev.radius * 0.6
          ) {
            target = prev;
          }
        }
        if (!target) {
          target = this.selectTargetForTower(tower, def, tier);
          if (target?.id !== tower.lockedTargetId) {
            tower.lockTime = 0;
            tower.lockedTargetId = target ? target.id : null;
          }
        }

        if (target) {
          tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
          tower.lockTime += dt * rateBoost;
          const rampProgress = Math.min(1, tower.lockTime / tier.rampTime);
          const rampMult = 1 + (tier.maxRamp - 1) * rampProgress;
          tower.activeBeam = {
            targetX: target.x,
            targetY: target.y,
            rampProgress,
            rampMult,
          };

          const frameDmg = tier.dps * rampMult * rateBoost * dt;
          this.applyDamage(target, frameDmg, {
            armorPierce: tier.armorPierce,
            sourceTower: tower,
            silentFlash: true,
          });

          if (Math.random() < dt * 18) {
            this.spawnParticles(target.x, target.y, '#ef4444', 1, 55);
          }
          sound.playShot('beam');
        } else {
          tower.activeBeam = null;
          tower.lockedTargetId = null;
          tower.lockTime = Math.max(0, tower.lockTime - dt * 2);
        }
        continue;
      }

      // Discrete cooldown turrets
      if (tower.cooldown > 0) {
        tower.cooldown -= dt * rateBoost;
      }
      if (tower.cooldown > 0) continue;

      const target = this.selectTargetForTower(tower, def, tier);
      if (!target) continue;

      tower.angle = Math.atan2(target.y - tower.y, target.x - tower.x);
      tower.cooldown = 1 / tier.fireRate;
      tower.recoil = 1;

      if (def.isCryoPulse) {
        this.fireCryoPulse(tower, def, tier);
      } else if (def.isChainArc) {
        this.fireTeslaArc(tower, def, tier, target);
      } else if (def.isRailgun) {
        this.fireRailgun(tower, def, tier, target);
      } else {
        this.fireProjectile(tower, def, tier, target);
      }
    }
  }

  fireCryoPulse(tower, def, tier) {
    this.pulses.push({
      x: tower.x,
      y: tower.y,
      maxRadius: tier.range,
      color: def.color,
      ttl: 0.34,
      maxTtl: 0.34,
      lineWidth: 2.5,
    });

    for (let i = this.enemies.length - 1; i >= 0; i--) {
      const e = this.enemies[i];
      if (e.hp <= 0) continue;
      if (dist(tower.x, tower.y, e.x, e.y) <= tier.range + e.radius * 0.5) {
        e.slowPct = Math.max(e.slowPct, e.type === 'boss' ? tier.slowPct * 0.6 : tier.slowPct);
        e.slowTimer = Math.max(e.slowTimer, tier.slowDur);
        e.brittleBonus = Math.max(e.brittleBonus, tier.brittle);
        e.brittleTimer = Math.max(e.brittleTimer, tier.slowDur);
        this.applyDamage(e, tier.damage, {
          armorPierce: 0.25,
          sourceTower: tower,
        });
      }
    }
    sound.playShot('cryo');
  }

  fireTeslaArc(tower, def, tier, primaryTarget) {
    const hitSet = new Set([primaryTarget.id]);
    const chainTargets = [primaryTarget];
    let curr = primaryTarget;

    while (chainTargets.length < tier.chainCount) {
      let nearest = null;
      let nearestDist = tier.chainRange;
      for (const cand of this.enemies) {
        if (cand.hp <= 0 || hitSet.has(cand.id)) continue;
        const d = dist(curr.x, curr.y, cand.x, cand.y);
        if (d <= nearestDist) {
          nearest = cand;
          nearestDist = d;
        }
      }
      if (!nearest) break;
      hitSet.add(nearest.id);
      chainTargets.push(nearest);
      curr = nearest;
    }

    const points = [{ x: tower.x, y: tower.y }];
    let falloff = 1.0;
    for (const tgt of chainTargets) {
      points.push({ x: tgt.x, y: tgt.y });
      this.applyDamage(tgt, tier.damage * falloff, {
        armorPierce: tier.armorPierce,
        shieldMult: tier.shieldMult,
        sourceTower: tower,
      });
      this.spawnParticles(tgt.x, tgt.y, '#38bdf8', 4, 70);
      falloff *= 0.84;
    }

    this.arcs.push({
      type: 'lightning',
      points,
      color: def.color,
      ttl: 0.16,
      maxTtl: 0.16,
    });
    sound.playShot('tesla');
  }

  fireRailgun(tower, def, tier, target) {
    const angle = Math.atan2(target.y - tower.y, target.x - tower.x);
    const endX = tower.x + Math.cos(angle) * tier.range;
    const endY = tower.y + Math.sin(angle) * tier.range;

    // Collect candidates intersected by rail vector sorted by distance from turret
    const candidates = [];
    for (const e of this.enemies) {
      if (e.hp <= 0) continue;
      const lineDist = distToSegment(e.x, e.y, tower.x, tower.y, endX, endY);
      if (lineDist <= e.radius + 9) {
        candidates.push({ enemy: e, d: dist(tower.x, tower.y, e.x, e.y) });
      }
    }
    candidates.sort((a, b) => a.d - b.d);

    const hits = candidates.slice(0, tier.pierceCount);
    let mult = 1.0;
    for (const h of hits) {
      this.applyDamage(h.enemy, tier.damage * mult, {
        armorPierce: 1.0,
        sourceTower: tower,
      });
      this.spawnParticles(h.enemy.x, h.enemy.y, '#10b981', 7, 110);
      mult *= 0.85;
    }

    this.arcs.push({
      type: 'rail',
      x1: tower.x + Math.cos(angle) * 18,
      y1: tower.y + Math.sin(angle) * 18,
      x2: endX,
      y2: endY,
      color: def.color,
      ttl: 0.22,
      maxTtl: 0.22,
    });
    sound.playShot('railgun');
  }

  fireProjectile(tower, def, tier, target) {
    const cos = Math.cos(tower.angle);
    const sin = Math.sin(tower.angle);
    let muzzleX = tower.x + cos * 16;
    let muzzleY = tower.y + sin * 16;

    if (tower.type === 'vulcan') {
      tower.barrelSide *= -1;
      muzzleX += -sin * 5 * tower.barrelSide;
      muzzleY += cos * 5 * tower.barrelSide;
    }

    if (tower.type === 'mortar') {
      const travelTime = Math.max(
        0.22,
        dist(muzzleX, muzzleY, target.x, target.y) / tier.projectileSpeed
      );
      this.projectiles.push({
        type: 'mortar',
        x: muzzleX,
        y: muzzleY,
        startX: muzzleX,
        startY: muzzleY,
        targetX: target.x,
        targetY: target.y,
        elapsed: 0,
        duration: travelTime,
        damage: tier.damage,
        splashRadius: tier.splashRadius,
        burnDps: tier.burnDps,
        burnDur: tier.burnDur,
        armorPierce: tier.armorPierce,
        color: def.color,
        sourceTower: tower,
      });
    } else {
      this.projectiles.push({
        type: 'bullet',
        x: muzzleX,
        y: muzzleY,
        targetId: target.id,
        lastTargetX: target.x,
        lastTargetY: target.y,
        speed: tier.projectileSpeed,
        damage: tier.damage,
        armorPierce: tier.armorPierce || 0,
        color: def.color,
        sourceTower: tower,
      });
    }

    sound.playShot(tower.type);
  }

  updateProjectiles(dt) {
    for (let i = this.projectiles.length - 1; i >= 0; i--) {
      const p = this.projectiles[i];

      if (p.type === 'mortar') {
        p.elapsed += dt;
        const t = Math.min(1, p.elapsed / p.duration);
        p.x = p.startX + (p.targetX - p.startX) * t;
        p.y = p.startY + (p.targetY - p.startY) * t;
        p.arcOffset = Math.sin(t * Math.PI) * 34;

        if (t >= 1) {
          this.pulses.push({
            x: p.targetX,
            y: p.targetY,
            maxRadius: p.splashRadius,
            color: p.color,
            ttl: 0.28,
            maxTtl: 0.28,
            lineWidth: 2.5,
            filled: true,
          });
          this.spawnParticles(p.targetX, p.targetY, '#f97316', 14, 120);
          sound.playExplosion(false);

          for (let j = this.enemies.length - 1; j >= 0; j--) {
            const e = this.enemies[j];
            if (e.hp <= 0 || e.flying) continue;
            const d = dist(p.targetX, p.targetY, e.x, e.y);
            if (d <= p.splashRadius + e.radius) {
              const falloff = 1 - 0.35 * (d / (p.splashRadius + e.radius));
              this.applyDamage(e, p.damage * falloff, {
                armorPierce: p.armorPierce,
                sourceTower: p.sourceTower,
              });
              e.burnDps = Math.max(e.burnDps, p.burnDps);
              e.burnTimer = Math.max(e.burnTimer, p.burnDur);
            }
          }
          this.projectiles.splice(i, 1);
        }
        continue;
      }

      // Guided kinetic round
      const target = this.enemies.find((e) => e.id === p.targetId && e.hp > 0);
      if (target) {
        p.lastTargetX = target.x;
        p.lastTargetY = target.y;
      }

      const dx = p.lastTargetX - p.x;
      const dy = p.lastTargetY - p.y;
      const d = Math.hypot(dx, dy);
      const step = p.speed * dt;

      if (d <= step + 8) {
        if (target) {
          this.applyDamage(target, p.damage, {
            armorPierce: p.armorPierce,
            sourceTower: p.sourceTower,
          });
        }
        this.spawnParticles(p.lastTargetX, p.lastTargetY, p.color, 3, 55);
        this.projectiles.splice(i, 1);
      } else {
        p.angle = Math.atan2(dy, dx);
        p.x += (dx / d) * step;
        p.y += (dy / d) * step;
      }
    }
  }

  applyDamage(
    enemy,
    rawAmount,
    {
      armorPierce = 0,
      shieldMult = 1,
      sourceTower = null,
      isTrueDamage = false,
      silentFlash = false,
    } = {}
  ) {
    if (enemy.hp <= 0) return;

    const brittleMult = enemy.brittleTimer > 0 ? 1 + enemy.brittleBonus : 1;
    let amount = rawAmount * brittleMult;
    let totalDealt = 0;

    if (enemy.shield > 0) {
      const shieldHit = amount * shieldMult;
      if (enemy.shield >= shieldHit) {
        enemy.shield -= shieldHit;
        totalDealt += shieldHit;
        amount = 0;
      } else {
        const usedRatio = enemy.shield / shieldHit;
        totalDealt += enemy.shield;
        enemy.shield = 0;
        amount *= 1 - usedRatio;
      }
    }

    if (amount > 0) {
      const effArmor = isTrueDamage ? 0 : enemy.armor * (1 - Math.min(1, armorPierce));
      const hullDmg = amount * (1 - effArmor);
      const actualHull = Math.min(enemy.hp, hullDmg);
      enemy.hp -= hullDmg;
      totalDealt += actualHull;
    }

    if (!silentFlash) {
      enemy.hitFlash = 1;
    }

    if (sourceTower) {
      sourceTower.totalDamage += totalDealt;
      if (this.selectedTowerId === sourceTower.id && !silentFlash) {
        this.throttledUIUpdate();
      }
    }

    if (enemy.hp <= 0) {
      enemy.hp = 0;
      if (sourceTower) {
        sourceTower.kills += 1;
      }
      this.credits += enemy.reward;
      this.score += enemy.reward * 10;

      const isBoss = enemy.type === 'boss';
      this.spawnParticles(enemy.x, enemy.y, enemy.color, isBoss ? 28 : 11, isBoss ? 160 : 95);
      this.floatingTexts.push({
        x: enemy.x,
        y: enemy.y - 10,
        text: `+${enemy.reward} ⚡`,
        color: '#fbbf24',
        ttl: 0.75,
        maxTtl: 0.75,
      });
      sound.playExplosion(isBoss);
      this.notifyUI();
    }
  }

  handleWaveCleared() {
    this.waveActive = false;
    const waveDef = buildWaveDefinition(this.wave);
    this.credits += waveDef.clearBonus;
    this.score += this.wave * 100 + this.lives * 5;
    this.saveRecord();

    this.onToast?.(`Wave ${this.wave} cleared! Sector bonus +${waveDef.clearBonus} ⚡`, 'info');

    if (this.wave === CAMPAIGN_MAX_WAVE && !this.victoryAchieved && !this.endlessMode) {
      this.victoryAchieved = true;
      this.paused = true;
      this.notifyUI();
      this.onGameEnd?.({
        victory: true,
        wave: this.wave,
        score: Math.floor(this.score),
        lives: this.lives,
      });
      return;
    }

    if (this.autoWave) {
      this.autoWaveDelay = 1.6;
    }
    this.notifyUI();
  }

  triggerDefeat() {
    this.gameOver = true;
    this.waveActive = false;
    this.saveRecord();
    this.notifyUI();
    this.onGameEnd?.({
      victory: false,
      wave: this.wave,
      score: Math.floor(this.score),
      lives: 0,
    });
  }

  spawnParticles(x, y, color, count = 8, maxSpeed = 90) {
    if (this.particles.length > 260) return;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.25 + Math.random() * 0.75) * maxSpeed;
      const ttl = 0.25 + Math.random() * 0.35;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        color,
        size: 1.8 + Math.random() * 2.4,
        ttl,
        maxTtl: ttl,
      });
    }
  }

  updateEffects(dt) {
    for (let i = this.arcs.length - 1; i >= 0; i--) {
      this.arcs[i].ttl -= dt;
      if (this.arcs[i].ttl <= 0) this.arcs.splice(i, 1);
    }
    for (let i = this.pulses.length - 1; i >= 0; i--) {
      this.pulses[i].ttl -= dt;
      if (this.pulses[i].ttl <= 0) this.pulses.splice(i, 1);
    }
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const pt = this.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vx *= 0.92;
      pt.vy *= 0.92;
      pt.ttl -= dt;
      if (pt.ttl <= 0) this.particles.splice(i, 1);
    }
    for (let i = this.floatingTexts.length - 1; i >= 0; i--) {
      const ft = this.floatingTexts[i];
      ft.y -= 22 * dt;
      ft.ttl -= dt;
      if (ft.ttl <= 0) this.floatingTexts.splice(i, 1);
    }
  }

  throttledUIUpdate() {
    const now = performance.now();
    if (!this._lastUiSync || now - this._lastUiSync > 160) {
      this._lastUiSync = now;
      this.notifyUI();
    }
  }

  notifyUI() {
    this._lastUiSync = performance.now();
    this.onStateChange?.();
  }
}
