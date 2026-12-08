import { TOWER_DEFS, ABILITY_DEFS } from './config.js';
import { GRID_COLS, GRID_ROWS, CELL_SIZE, cellToWorld } from './pathfinding.js';

export const LOGICAL_WIDTH = GRID_COLS * CELL_SIZE;  // 1040
export const LOGICAL_HEIGHT = GRID_ROWS * CELL_SIZE; // 624

function seededRandom(seedStr) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function drawPolygon(ctx, x, y, radius, sides, rotation = 0) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rotation + (i * Math.PI * 2) / sides;
    const px = x + Math.cos(a) * radius;
    const py = y + Math.sin(a) * radius;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export class GameRenderer {
  constructor(canvas, engine) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.engine = engine;

    this.terrainCanvas = document.createElement('canvas');
    this.terrainCanvas.width = LOGICAL_WIDTH;
    this.terrainCanvas.height = LOGICAL_HEIGHT;
    this.cachedMapId = null;

    this.resize();
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = LOGICAL_WIDTH * dpr;
    this.canvas.height = LOGICAL_HEIGHT * dpr;
    this.dpr = dpr;
  }

  clientToWorld(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    if (rect.width === 0 || rect.height === 0) return null;
    const x = ((clientX - rect.left) / rect.width) * LOGICAL_WIDTH;
    const y = ((clientY - rect.top) / rect.height) * LOGICAL_HEIGHT;
    return { x, y };
  }

  buildTerrainCache(map) {
    this.cachedMapId = map.id;
    const tctx = this.terrainCanvas.getContext('2d');
    const rng = seededRandom(map.id);

    // 1. Lunar Regolith Base Gradient
    const bgGrad = tctx.createRadialGradient(
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.45,
      60,
      LOGICAL_WIDTH * 0.5,
      LOGICAL_HEIGHT * 0.5,
      LOGICAL_WIDTH * 0.75
    );
    bgGrad.addColorStop(0, '#131c27');
    bgGrad.addColorStop(0.6, '#0e151e');
    bgGrad.addColorStop(1, '#0a0f16');
    tctx.fillStyle = bgGrad;
    tctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    // 2. Subtle Lunar Dust & Regolith Pebbles
    for (let i = 0; i < 380; i++) {
      const px = rng() * LOGICAL_WIDTH;
      const py = rng() * LOGICAL_HEIGHT;
      const r = 0.6 + rng() * 1.8;
      tctx.fillStyle = rng() > 0.5 ? 'rgba(255,255,255,0.025)' : 'rgba(0,0,0,0.22)';
      tctx.beginPath();
      tctx.arc(px, py, r, 0, Math.PI * 2);
      tctx.fill();
    }

    // 3. Impact Craters
    if (map.craters) {
      for (const cr of map.craters) {
        const cx = (cr.c + 0.5) * CELL_SIZE;
        const cy = (cr.r + 0.5) * CELL_SIZE;
        const rad = cr.radius;

        const cGrad = tctx.createRadialGradient(
          cx - rad * 0.25,
          cy - rad * 0.25,
          rad * 0.2,
          cx,
          cy,
          rad
        );
        cGrad.addColorStop(0, 'rgba(6, 9, 14, 0.55)');
        cGrad.addColorStop(0.82, 'rgba(12, 18, 26, 0.35)');
        cGrad.addColorStop(1, 'rgba(148, 163, 184, 0.08)');

        tctx.fillStyle = cGrad;
        tctx.beginPath();
        tctx.arc(cx, cy, rad, 0, Math.PI * 2);
        tctx.fill();

        tctx.strokeStyle = 'rgba(226, 232, 240, 0.05)';
        tctx.lineWidth = 1.5;
        tctx.stroke();
      }
    }

    if (map.mode === 'path') {
      // 4A. Handcrafted Armored Canyon Roadway
      tctx.lineCap = 'round';
      tctx.lineJoin = 'round';

      for (const waypoints of map.paths) {
        const pts = waypoints.map((wp) => cellToWorld(wp.c, wp.r));

        // Outer curb trench
        tctx.strokeStyle = '#070b10';
        tctx.lineWidth = 40;
        tctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? tctx.moveTo(p.x, p.y) : tctx.lineTo(p.x, p.y)));
        tctx.stroke();

        // Road alloy surface
        tctx.strokeStyle = '#1a2533';
        tctx.lineWidth = 32;
        tctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? tctx.moveTo(p.x, p.y) : tctx.lineTo(p.x, p.y)));
        tctx.stroke();

        // Center tactical guide track
        tctx.strokeStyle = 'rgba(245, 158, 11, 0.14)';
        tctx.lineWidth = 2;
        tctx.setLineDash([8, 10]);
        tctx.beginPath();
        pts.forEach((p, idx) => (idx === 0 ? tctx.moveTo(p.x, p.y) : tctx.lineTo(p.x, p.y)));
        tctx.stroke();
        tctx.setLineDash([]);
      }

      // Tactical Hex Build Pads
      for (const pad of map.pads) {
        const pos = cellToWorld(pad.c, pad.r);
        drawPolygon(tctx, pos.x, pos.y, 20, 6, Math.PI / 6);
        tctx.fillStyle = '#151f2b';
        tctx.fill();
        tctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
        tctx.lineWidth = 1.5;
        tctx.stroke();

        // Inner mounting ring
        tctx.beginPath();
        tctx.arc(pos.x, pos.y, 8, 0, Math.PI * 2);
        tctx.strokeStyle = 'rgba(245, 158, 11, 0.2)';
        tctx.lineWidth = 1;
        tctx.stroke();
      }
    } else {
      // 4B. Open-Grid Mazing Alloy Deck Tiles
      for (let r = 0; r < GRID_ROWS; r++) {
        for (let c = 0; c < GRID_COLS; c++) {
          const x = c * CELL_SIZE;
          const y = r * CELL_SIZE;
          tctx.strokeStyle = 'rgba(226, 232, 240, 0.035)';
          tctx.lineWidth = 1;
          tctx.strokeRect(x + 1.5, y + 1.5, CELL_SIZE - 3, CELL_SIZE - 3);

          // Corner rivet micro-dot
          tctx.fillStyle = 'rgba(226, 232, 240, 0.06)';
          tctx.fillRect(x + 4, y + 4, 1.5, 1.5);
        }
      }

      // Basalt / Alloy Monolith Obstacles
      for (const obs of map.obstacles) {
        const x = obs.c * CELL_SIZE;
        const y = obs.r * CELL_SIZE;
        const cx = x + CELL_SIZE * 0.5;
        const cy = y + CELL_SIZE * 0.5;

        tctx.fillStyle = '#080c11';
        tctx.fillRect(x + 3, y + 3, CELL_SIZE - 6, CELL_SIZE - 6);

        const grad = tctx.createLinearGradient(x, y, x + CELL_SIZE, y + CELL_SIZE);
        grad.addColorStop(0, '#253344');
        grad.addColorStop(1, '#121a24');
        drawPolygon(tctx, cx, cy, 21, 8, Math.PI / 8);
        tctx.fillStyle = grad;
        tctx.fill();
        tctx.strokeStyle = 'rgba(226, 232, 240, 0.14)';
        tctx.lineWidth = 1.5;
        tctx.stroke();

        // Hazard diagonal hatch center
        drawPolygon(tctx, cx, cy, 10, 4, Math.PI / 4);
        tctx.fillStyle = '#0d131b';
        tctx.fill();
      }
    }
  }

  render() {
    const { ctx, engine } = this;
    if (!engine.map) return;

    if (this.cachedMapId !== engine.map.id) {
      this.buildTerrainCache(engine.map);
    }

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    if (engine.screenShake > 0.2) {
      const sx = (Math.random() - 0.5) * engine.screenShake;
      const sy = (Math.random() - 0.5) * engine.screenShake;
      ctx.translate(sx, sy);
    }

    // 1. Static Terrain
    ctx.drawImage(this.terrainCanvas, 0, 0);

    // 2. Dynamic Maze Flow Trajectory
    if (engine.map.mode === 'maze') {
      this.drawFlowPaths(engine.worldPaths, 'rgba(34, 211, 238, 0.22)', 2);
    }

    // 3. Hover Placement Preview & Live Maze Reroute Preview
    this.drawPlacementPreview();

    // 4. Spawn Gates & Lunar Reactor Core
    this.drawGatesAndCore();

    // 5. Selected Existing Tower Range Telemetry
    const selectedTower = engine.getSelectedTower();
    if (selectedTower) {
      const def = TOWER_DEFS[selectedTower.type];
      const tier = def.tiers[selectedTower.tierIndex];
      this.drawRangeCircle(selectedTower.x, selectedTower.y, tier.range, 'rgba(34, 211, 238, 0.28)', 'rgba(34, 211, 238, 0.06)');

      // Selection ring around tower base
      ctx.beginPath();
      ctx.arc(selectedTower.x, selectedTower.y, 24, 0, Math.PI * 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // 6. Towers
    for (const tower of engine.towers) {
      this.drawTower(tower);
    }

    // 7. Ground Enemies first, then Flying Enemies on top
    for (const enemy of engine.enemies) {
      if (!enemy.flying) this.drawEnemy(enemy);
    }
    for (const enemy of engine.enemies) {
      if (enemy.flying) this.drawEnemy(enemy);
    }

    // 8. Continuous Thermal Beams
    for (const tower of engine.towers) {
      if (tower.activeBeam) {
        this.drawContinuousBeam(tower, tower.activeBeam);
      }
    }

    // 9. Projectiles, Lightning Arcs, Railgun Beams, Pulses
    this.drawProjectiles();
    this.drawArcs();
    this.drawPulses();
    this.drawOrbitalStrikes();

    // 10. Particles & Floating Credits/Alerts
    this.drawParticles();
    this.drawFloatingTexts();

    // 11. Orbital Targeting Cursor Reticle
    if (engine.targetingAbility === 'orbital' && engine.hoverWorld) {
      this.drawOrbitalReticle(engine.hoverWorld.x, engine.hoverWorld.y);
    }

    ctx.restore();
  }

  drawFlowPaths(paths, strokeColor, width = 2) {
    const { ctx, engine } = this;
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.setLineDash([7, 11]);
    ctx.lineDashOffset = -engine.gameTime * 38;

    for (const pts of paths) {
      if (!pts || pts.length < 2) continue;
      ctx.beginPath();
      pts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)));
      ctx.stroke();
    }
    ctx.restore();
  }

  drawGatesAndCore() {
    const { ctx, engine } = this;
    const pulse = 0.5 + 0.5 * Math.sin(engine.gameTime * 3.5);

    // Spawn Breach Beacons
    for (const sp of engine.spawns) {
      const pos = cellToWorld(sp.c, sp.r);
      ctx.save();
      drawPolygon(ctx, pos.x, pos.y, 19, 4, Math.PI / 4);
      ctx.fillStyle = 'rgba(239, 68, 68, 0.14)';
      ctx.fill();
      ctx.strokeStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.35})`;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#fca5a5';
      ctx.font = '700 9px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('IN', pos.x, pos.y);
      ctx.restore();
    }

    // Lunar Bastion Reactor Core
    const core = cellToWorld(engine.goal.c, engine.goal.r);
    ctx.save();
    const glow = ctx.createRadialGradient(core.x, core.y, 4, core.x, core.y, 28);
    glow.addColorStop(0, 'rgba(34, 211, 238, 0.45)');
    glow.addColorStop(1, 'rgba(34, 211, 238, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(core.x, core.y, 28, 0, Math.PI * 2);
    ctx.fill();

    drawPolygon(ctx, core.x, core.y, 21, 6, engine.gameTime * 0.5);
    ctx.fillStyle = '#0f1d2a';
    ctx.fill();
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.2;
    ctx.stroke();

    drawPolygon(ctx, core.x, core.y, 11, 6, -engine.gameTime * 0.8);
    ctx.fillStyle = '#10b981';
    ctx.fill();
    ctx.restore();
  }

  drawPlacementPreview() {
    const { ctx, engine } = this;
    if (!engine.selectedBuildType || !engine.hoverCell || !engine.hoverPlacement) return;

    const def = TOWER_DEFS[engine.selectedBuildType];
    if (!def) return;

    const { c, r } = engine.hoverCell;
    const pos = cellToWorld(c, r);
    const { valid, reason, previewPaths } = engine.hoverPlacement;
    const canAfford = engine.credits >= def.cost;

    if (valid) {
      // Live dynamic mazing preview path!
      if (previewPaths && engine.map.mode === 'maze') {
        this.drawFlowPaths(previewPaths, 'rgba(251, 191, 36, 0.55)', 2.5);
      }

      const ringStroke = canAfford ? 'rgba(16, 185, 129, 0.45)' : 'rgba(245, 158, 11, 0.4)';
      const ringFill = canAfford ? 'rgba(16, 185, 129, 0.07)' : 'rgba(245, 158, 11, 0.05)';
      this.drawRangeCircle(pos.x, pos.y, def.tiers[0].range, ringStroke, ringFill);

      ctx.save();
      ctx.globalAlpha = 0.72;
      this.drawTowerGeometry(pos.x, pos.y, def, 0, 0, 0);
      ctx.restore();
    } else {
      // Subtle invalid cell highlight
      ctx.save();
      ctx.fillStyle = 'rgba(239, 68, 68, 0.18)';
      ctx.strokeStyle = 'rgba(239, 68, 68, 0.55)';
      ctx.lineWidth = 1.5;
      ctx.fillRect(c * CELL_SIZE + 4, r * CELL_SIZE + 4, CELL_SIZE - 8, CELL_SIZE - 8);
      ctx.strokeRect(c * CELL_SIZE + 4, r * CELL_SIZE + 4, CELL_SIZE - 8, CELL_SIZE - 8);

      if (reason && (engine.map.mode === 'maze' || reason !== 'Deploy on tactical pad')) {
        ctx.fillStyle = '#fecaca';
        ctx.font = '600 10px "Inter", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(reason, pos.x, pos.y - 26);
      }
      ctx.restore();
    }
  }

  drawRangeCircle(x, y, range, stroke, fill) {
    const { ctx } = this;
    ctx.save();
    ctx.beginPath();
    ctx.arc(x, y, range, 0, Math.PI * 2);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  drawTower(tower) {
    const { ctx, engine } = this;
    const def = TOWER_DEFS[tower.type];

    // EMP Overcharge halo
    if (engine.empBoostTimer > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.arc(tower.x, tower.y, 21, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.45)';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.restore();
    }

    this.drawTowerGeometry(
      tower.x,
      tower.y,
      def,
      tower.tierIndex,
      tower.angle,
      tower.recoil
    );
  }

  drawTowerGeometry(x, y, def, tierIndex, angle, recoil) {
    const { ctx } = this;
    ctx.save();
    ctx.translate(x, y);

    // Armored Octagonal Base Pedestal
    const baseRadius = 17 + tierIndex * 1.3;
    drawPolygon(ctx, 0, 0, baseRadius, 8, Math.PI / 8);
    ctx.fillStyle = '#18222f';
    ctx.fill();
    ctx.strokeStyle = tierIndex === 2 ? def.color : 'rgba(226, 232, 240, 0.25)';
    ctx.lineWidth = tierIndex === 2 ? 2 : 1.4;
    ctx.stroke();

    // Tier pips on pedestal rim
    for (let t = 0; t <= tierIndex; t++) {
      const px = -6 + t * 6;
      ctx.fillStyle = def.color;
      ctx.fillRect(px - 1.5, baseRadius - 5, 3, 2.5);
    }

    // Rotating Turret Head
    ctx.rotate(angle);
    const kick = -recoil * 3.5;
    ctx.translate(kick, 0);

    switch (def.id) {
      case 'vulcan': {
        // Twin autocannon barrels
        ctx.fillStyle = '#cbd5e1';
        ctx.fillRect(2, -6.5, 16 + tierIndex * 2, 3.2);
        ctx.fillRect(2, 3.3, 16 + tierIndex * 2, 3.2);
        // Turret housing
        ctx.fillStyle = '#273548';
        ctx.beginPath();
        ctx.arc(0, 0, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = def.color;
        ctx.fillRect(-5, -4, 8, 8);
        break;
      }
      case 'cryo': {
        // Cryo stator fins + glowing core
        for (let i = 0; i < 3; i++) {
          ctx.save();
          ctx.rotate((i * Math.PI * 2) / 3 + this.engine.gameTime * 1.4);
          ctx.fillStyle = '#334155';
          ctx.fillRect(5, -2.2, 9, 4.4);
          ctx.restore();
        }
        drawPolygon(ctx, 0, 0, 9, 6, 0);
        ctx.fillStyle = def.color;
        ctx.fill();
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fillStyle = '#f0f9ff';
        ctx.fill();
        break;
      }
      case 'mortar': {
        // Wide artillery cannon tube
        ctx.fillStyle = '#334155';
        ctx.fillRect(-4, -7, 19, 14);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(10, -4.5, 6, 9);
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(-1, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'tesla': {
        // Concentric induction rings + arc sphere
        ctx.strokeStyle = def.color;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e0f2fe';
        ctx.beginPath();
        ctx.arc(0, 0, 4.2, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'beam': {
        // Focused thermal prism emitter
        ctx.fillStyle = '#334155';
        ctx.beginPath();
        ctx.moveTo(16, 0);
        ctx.lineTo(-7, -10);
        ctx.lineTo(-7, 10);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(3, 0, 5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
      case 'railgun': {
        // Long twin electromagnetic rails with glowing emerald core gap
        ctx.fillStyle = '#064e3b';
        ctx.fillRect(0, -3, 21 + tierIndex * 2, 6);
        ctx.fillStyle = def.color;
        ctx.fillRect(2, -1.4, 19 + tierIndex * 2, 2.8);
        ctx.fillStyle = '#e2e8f0';
        ctx.fillRect(-3, -6.5, 24 + tierIndex * 2, 3);
        ctx.fillRect(-3, 3.5, 24 + tierIndex * 2, 3);
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-9, -8, 10, 16);
        break;
      }
      default:
        break;
    }

    ctx.restore();
  }

  drawEnemy(enemy) {
    const { ctx, engine } = this;
    ctx.save();

    // Altitude shadow for flying units
    if (enemy.flying) {
      ctx.save();
      ctx.translate(enemy.x + 8, enemy.y + 13);
      ctx.rotate(enemy.angle);
      ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-9, -9);
      ctx.lineTo(-5, 0);
      ctx.lineTo(-9, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.translate(enemy.x, enemy.y);

    // Body rotation & shape
    ctx.save();
    ctx.rotate(enemy.angle);

    const fill = enemy.hitFlash > 0.2 ? '#ffffff' : enemy.color;

    switch (enemy.type) {
      case 'crawler': {
        drawPolygon(ctx, 0, 0, enemy.radius, 4, 0);
        ctx.fillStyle = fill;
        ctx.fill();
        break;
      }
      case 'sprinter': {
        ctx.beginPath();
        ctx.moveTo(13, 0);
        ctx.lineTo(-9, -8);
        ctx.lineTo(-5, 0);
        ctx.lineTo(-9, 8);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        break;
      }
      case 'tank': {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-13, -12, 26, 5);
        ctx.fillRect(-13, 7, 26, 5);
        ctx.fillStyle = fill;
        ctx.fillRect(-11, -8, 22, 16);
        ctx.fillStyle = '#0f172a';
        ctx.fillRect(-4, -4, 12, 8);
        break;
      }
      case 'skimmer': {
        // Sleek swept-wing aerial drone
        ctx.beginPath();
        ctx.moveTo(14, 0);
        ctx.lineTo(-8, -12);
        ctx.lineTo(-4, 0);
        ctx.lineTo(-8, 12);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.strokeStyle = '#e0f2fe';
        ctx.lineWidth = 1.2;
        ctx.stroke();
        break;
      }
      case 'boss': {
        // Colossus Dreadnought Walker
        drawPolygon(ctx, 0, 0, enemy.radius, 6, 0);
        ctx.fillStyle = '#1e293b';
        ctx.fill();
        ctx.strokeStyle = fill;
        ctx.lineWidth = 3;
        ctx.stroke();

        drawPolygon(ctx, 0, 0, 10, 6, engine.gameTime * 1.5);
        ctx.fillStyle = fill;
        ctx.fill();
        break;
      }
      case 'sentinel':
      case 'rover':
      default: {
        drawPolygon(ctx, 0, 0, enemy.radius, 6, 0);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(2, 0, 4, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }
    ctx.restore();

    // Cryo chill frost ring
    if (enemy.slowTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 2, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.75)';
      ctx.lineWidth = 1.6;
      ctx.stroke();
    }

    // Stun electric ring
    if (enemy.stunTimer > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 4, 0, Math.PI * 2);
      ctx.strokeStyle = '#fde047';
      ctx.setLineDash([3, 3]);
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Active Energy Shield Bubble
    if (enemy.shield > 0) {
      ctx.beginPath();
      ctx.arc(0, 0, enemy.radius + 4, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(56, 189, 248, 0.12)';
      ctx.fill();
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // Health & Shield Bars
    const showBar =
      enemy.type === 'boss' ||
      enemy.hp < enemy.maxHp ||
      (enemy.maxShield > 0 && enemy.shield < enemy.maxShield);
    if (showBar) {
      const barW = enemy.type === 'boss' ? 42 : 24;
      const barH = enemy.type === 'boss' ? 4.5 : 3.2;
      const barY = -enemy.radius - 10;

      ctx.fillStyle = 'rgba(9, 13, 18, 0.85)';
      ctx.fillRect(-barW / 2 - 1, barY - 1, barW + 2, barH + 2);

      const hpPct = Math.max(0, enemy.hp / enemy.maxHp);
      ctx.fillStyle = hpPct > 0.5 ? '#10b981' : hpPct > 0.25 ? '#f59e0b' : '#ef4444';
      ctx.fillRect(-barW / 2, barY, barW * hpPct, barH);

      if (enemy.maxShield > 0 && enemy.shield > 0) {
        const shPct = Math.max(0, enemy.shield / enemy.maxShield);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(-barW / 2, barY - 3, barW * shPct, 2);
      }
    }

    ctx.restore();
  }

  drawContinuousBeam(tower, beam) {
    const { ctx } = this;
    const width = 2 + beam.rampProgress * 4.5;
    ctx.save();
    ctx.lineCap = 'round';

    // Outer thermal glow
    ctx.strokeStyle = `rgba(239, 68, 68, ${0.3 + beam.rampProgress * 0.35})`;
    ctx.lineWidth = width * 2.4;
    ctx.beginPath();
    ctx.moveTo(tower.x, tower.y);
    ctx.lineTo(beam.targetX, beam.targetY);
    ctx.stroke();

    // Inner superheated core
    ctx.strokeStyle = beam.rampProgress > 0.7 ? '#fef2f2' : '#fca5a5';
    ctx.lineWidth = width * 0.75;
    ctx.beginPath();
    ctx.moveTo(tower.x, tower.y);
    ctx.lineTo(beam.targetX, beam.targetY);
    ctx.stroke();

    // Impact flare
    ctx.fillStyle = '#fecaca';
    ctx.beginPath();
    ctx.arc(beam.targetX, beam.targetY, 3 + beam.rampProgress * 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  drawProjectiles() {
    const { ctx } = this;
    for (const p of this.engine.projectiles) {
      ctx.save();
      if (p.type === 'mortar') {
        // Ground shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
        ctx.fill();

        // Elevated arcing plasma shell
        const sy = p.y - (p.arcOffset || 0);
        ctx.fillStyle = '#fb923c';
        ctx.beginPath();
        ctx.arc(p.x, sy, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fff7ed';
        ctx.beginPath();
        ctx.arc(p.x, sy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      } else {
        // Kinetic tracer round
        ctx.translate(p.x, p.y);
        ctx.rotate(p.angle || 0);
        ctx.fillStyle = p.color;
        ctx.fillRect(-6, -1.6, 10, 3.2);
        ctx.fillStyle = '#fef3c7';
        ctx.fillRect(0, -1, 4, 2);
      }
      ctx.restore();
    }
  }

  drawArcs() {
    const { ctx } = this;
    for (const arc of this.engine.arcs) {
      const alpha = Math.max(0, arc.ttl / arc.maxTtl);
      ctx.save();
      ctx.globalAlpha = alpha;

      if (arc.type === 'rail') {
        ctx.strokeStyle = 'rgba(16, 185, 129, 0.45)';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();

        ctx.strokeStyle = '#d1fae5';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.moveTo(arc.x1, arc.y1);
        ctx.lineTo(arc.x2, arc.y2);
        ctx.stroke();
      } else if (arc.type === 'lightning' && arc.points.length >= 2) {
        ctx.strokeStyle = arc.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i < arc.points.length - 1; i++) {
          const a = arc.points[i];
          const b = arc.points[i + 1];
          const midX = (a.x + b.x) / 2 + (Math.random() - 0.5) * 14;
          const midY = (a.y + b.y) / 2 + (Math.random() - 0.5) * 14;
          if (i === 0) ctx.moveTo(a.x, a.y);
          ctx.lineTo(midX, midY);
          ctx.lineTo(b.x, b.y);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  drawPulses() {
    const { ctx } = this;
    for (const pulse of this.engine.pulses) {
      const progress = 1 - pulse.ttl / pulse.maxTtl;
      const radius = Math.max(2, pulse.maxRadius * progress);
      const alpha = Math.max(0, pulse.ttl / pulse.maxTtl);

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(pulse.x, pulse.y, radius, 0, Math.PI * 2);
      if (pulse.filled) {
        ctx.fillStyle = pulse.color;
        ctx.globalAlpha = alpha * 0.22;
        ctx.fill();
        ctx.globalAlpha = alpha;
      }
      ctx.strokeStyle = pulse.color;
      ctx.lineWidth = pulse.lineWidth || 2;
      ctx.stroke();
      ctx.restore();
    }
  }

  drawOrbitalStrikes() {
    const { ctx } = this;
    for (const st of this.engine.orbitalStrikes) {
      const progress = 1 - st.timer / st.maxTimer;
      ctx.save();
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.radius, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(245, 158, 11, 0.75)';
      ctx.lineWidth = 2;
      ctx.stroke();

      // Shrinking lock ring
      ctx.beginPath();
      ctx.arc(st.x, st.y, st.radius * (1 - progress), 0, Math.PI * 2);
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Descending tungsten rod beam
      const rodY = st.y - (1 - progress) * 420;
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(st.x, rodY - 45);
      ctx.lineTo(st.x, rodY);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawOrbitalReticle(x, y) {
    const { ctx, engine } = this;
    const r = ABILITY_DEFS.orbital.radius;
    ctx.save();
    ctx.translate(x, y);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.1)';
    ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 1.8;
    ctx.setLineDash([8, 6]);
    ctx.lineDashOffset = -engine.gameTime * 28;
    ctx.stroke();
    ctx.setLineDash([]);

    // Crosshair ticks
    ctx.beginPath();
    ctx.moveTo(-12, 0);
    ctx.lineTo(12, 0);
    ctx.moveTo(0, -12);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.restore();
  }

  drawParticles() {
    const { ctx } = this;
    for (const pt of this.engine.particles) {
      const alpha = Math.max(0, pt.ttl / pt.maxTtl);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  drawFloatingTexts() {
    const { ctx } = this;
    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    for (const ft of this.engine.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.ttl / ft.maxTtl);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.restore();
  }
}

/**
 * Renders a crisp miniature tactical schematic preview of a map onto a small <canvas>
 */
export function renderMapSchematic(canvas, map) {
  const ctx = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  const sx = w / GRID_COLS;
  const sy = h / GRID_ROWS;

  ctx.fillStyle = '#0c1219';
  ctx.fillRect(0, 0, w, h);

  if (map.mode === 'path') {
    ctx.strokeStyle = '#253447';
    ctx.lineWidth = Math.max(4, sx * 0.65);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (const path of map.paths) {
      ctx.beginPath();
      path.forEach((p, idx) => {
        const px = (p.c + 0.5) * sx;
        const py = (p.r + 0.5) * sy;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(245, 158, 11, 0.55)';
    for (const pad of map.pads) {
      ctx.fillRect((pad.c + 0.3) * sx, (pad.r + 0.3) * sy, sx * 0.4, sy * 0.4);
    }

    const goal = map.paths[0][map.paths[0].length - 1];
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc((goal.c + 0.5) * sx, (goal.r + 0.5) * sy, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Open grid lines
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.06)';
    ctx.lineWidth = 1;
    for (let c = 1; c < GRID_COLS; c += 2) {
      ctx.beginPath();
      ctx.moveTo(c * sx, 0);
      ctx.lineTo(c * sx, h);
      ctx.stroke();
    }

    // Obstacles
    ctx.fillStyle = '#334155';
    for (const obs of map.obstacles) {
      ctx.fillRect(obs.c * sx + 1, obs.r * sy + 1, sx - 2, sy - 2);
    }

    // Spawns
    ctx.fillStyle = '#ef4444';
    for (const sp of map.spawns) {
      ctx.beginPath();
      ctx.arc((sp.c + 0.5) * sx, (sp.r + 0.5) * sy, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Goal
    ctx.fillStyle = '#22d3ee';
    ctx.beginPath();
    ctx.arc((map.goal.c + 0.5) * sx, (map.goal.r + 0.5) * sy, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }
}
