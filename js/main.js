import {
  TOWER_ORDER,
  TOWER_DEFS,
  CAMPAIGN_MAX_WAVE,
  buildWaveDefinition,
} from './config.js';
import { MAPS } from './maps.js';
import { GameEngine } from './engine.js';
import { GameRenderer, renderMapSchematic } from './renderer.js';
import { sound } from './audio.js';

const TOWER_ICONS = {
  vulcan: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.2">
    <line x1="8" y1="3" x2="8" y2="14"></line>
    <line x1="16" y1="3" x2="16" y2="14"></line>
    <rect x="5" y="13" width="14" height="8" rx="2"></rect>
  </svg>`,
  cryo: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#22d3ee" stroke-width="2.2">
    <polygon points="12 2 20 7 20 17 12 22 4 17 4 7"></polygon>
    <circle cx="12" cy="12" r="3"></circle>
  </svg>`,
  mortar: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#f97316" stroke-width="2.2">
    <path d="M5 19h14"></path>
    <path d="M8 19l3-13h5l-2 13"></path>
    <circle cx="17" cy="5" r="2"></circle>
  </svg>`,
  tesla: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2.2">
    <polygon points="13 2 4 14 12 14 11 22 20 10 12 10 13 2"></polygon>
  </svg>`,
  beam: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2">
    <polygon points="12 3 21 19 3 19"></polygon>
    <circle cx="12" cy="13" r="2.5"></circle>
  </svg>`,
  railgun: `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.2">
    <line x1="7" y1="2" x2="7" y2="18"></line>
    <line x1="17" y1="2" x2="17" y2="18"></line>
    <line x1="12" y1="4" x2="12" y2="21"></line>
  </svg>`,
};

// DOM References
const canvas = document.getElementById('game-canvas');
const toastEl = document.getElementById('battle-toast');

const hudCredits = document.getElementById('hud-credits');
const hudLives = document.getElementById('hud-lives');
const hudWave = document.getElementById('hud-wave');
const hudScore = document.getElementById('hud-score');
const waveIntelTags = document.getElementById('wave-intel-tags');
const currentSectorLabel = document.getElementById('current-sector-label');
const sectorModeBadge = document.getElementById('sector-mode-badge');

const launchWaveBtn = document.getElementById('launch-wave-btn');
const launchWaveLabel = document.getElementById('launch-wave-label');
const speedToggleBtn = document.getElementById('speed-toggle-btn');
const speedLabel = document.getElementById('speed-label');
const autoWaveBtn = document.getElementById('autowave-toggle-btn');
const pauseToggleBtn = document.getElementById('pause-toggle-btn');
const pauseLabel = document.getElementById('pause-label');
const audioToggleBtn = document.getElementById('audio-toggle-btn');
const audioLabel = document.getElementById('audio-label');

const abilityOrbitalBtn = document.getElementById('ability-orbital-btn');
const abilityOrbitalStatus = document.getElementById('ability-orbital-status');
const abilityEmpBtn = document.getElementById('ability-emp-btn');
const abilityEmpStatus = document.getElementById('ability-emp-status');

const arsenalGrid = document.getElementById('arsenal-grid');
const inspectorHeading = document.getElementById('inspector-heading');
const inspectorContent = document.getElementById('inspector-content');

const sectorModal = document.getElementById('sector-modal');
const mapsGrid = document.getElementById('maps-grid');
const helpModal = document.getElementById('help-modal');
const endgameModal = document.getElementById('endgame-modal');

let toastTimer = null;

function showToast(message, variant = 'info') {
  toastEl.textContent = message;
  toastEl.className = 'battle-toast visible';
  if (variant === 'warn') toastEl.classList.add('toast-warn');
  if (variant === 'danger') toastEl.classList.add('toast-danger');

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.classList.remove('visible');
  }, 2300);
}

function showEndgameModal({ victory, wave, score, lives }) {
  const titleEl = document.getElementById('endgame-title');
  const subEl = document.getElementById('endgame-subtitle');
  const endlessBtn = document.getElementById('endgame-endless-btn');

  if (victory) {
    titleEl.textContent = 'Sector Secured';
    subEl.textContent = `All ${CAMPAIGN_MAX_WAVE} siege waves neutralized at ${engine.map.name}.`;
    endlessBtn.classList.remove('hidden');
  } else {
    titleEl.textContent = 'Bastion Core Breached';
    subEl.textContent = `Defense line collapsed during Wave ${wave} at ${engine.map.name}.`;
    endlessBtn.classList.add('hidden');
  }

  document.getElementById('endgame-wave').textContent = String(wave);
  document.getElementById('endgame-score').textContent = score.toLocaleString();
  document.getElementById('endgame-lives').textContent = String(lives);

  endgameModal.classList.remove('hidden');
}

const engine = new GameEngine({
  onStateChange: () => syncUI(),
  onToast: showToast,
  onGameEnd: showEndgameModal,
});

const renderer = new GameRenderer(canvas, engine);

// Build Arsenal Cards once
function initArsenalCards() {
  arsenalGrid.innerHTML = TOWER_ORDER.map((id) => {
    const def = TOWER_DEFS[id];
    return `
      <button
        id="tower-card-${id}"
        class="tower-card"
        type="button"
        data-tower-id="${id}"
      >
        <span class="tower-key">${def.hotkey}</span>
        <div class="tower-card-top">
          <div class="tower-badge" aria-hidden="true">${TOWER_ICONS[id]}</div>
          <span class="tower-cost">${def.cost} ⚡</span>
        </div>
        <div class="tower-name">${def.name}</div>
        <div class="tower-role">${def.shortRole}</div>
      </button>
    `;
  }).join('');

  arsenalGrid.addEventListener('click', (e) => {
    const card = e.target.closest('[data-tower-id]');
    if (!card) return;
    engine.selectBuildType(card.dataset.towerId);
  });
}

// Event Delegation for Inspector Actions
inspectorContent.addEventListener('click', (e) => {
  const modeBtn = e.target.closest('[data-target-mode]');
  if (modeBtn) {
    engine.setTowerTargetMode(modeBtn.dataset.targetMode);
    return;
  }
  if (e.target.closest('#upgrade-tower-btn')) {
    engine.upgradeSelectedTower();
    return;
  }
  if (e.target.closest('#sell-tower-btn')) {
    engine.sellSelectedTower();
  }
});

function formatTowerRate(def, tier) {
  if (def.isContinuousBeam) return 'Continuous';
  return `${tier.fireRate.toFixed(1)} /s`;
}

function formatTowerDamage(def, tier) {
  if (def.isContinuousBeam) {
    return `${tier.dps}–${Math.round(tier.dps * tier.maxRamp)}/s`;
  }
  return String(tier.damage);
}

function renderInspector() {
  const selectedTower = engine.getSelectedTower();

  if (selectedTower) {
    const def = TOWER_DEFS[selectedTower.type];
    const tier = def.tiers[selectedTower.tierIndex];
    const nextTier = def.tiers[selectedTower.tierIndex + 1] || null;
    const refund = Math.round(selectedTower.invested * 0.75);
    const canUpgrade = nextTier && engine.credits >= nextTier.upgradeCost;

    inspectorHeading.textContent = 'Deployed Turret';

    const pipsHtml = [0, 1, 2]
      .map((i) => `<span class="tier-pip ${i <= selectedTower.tierIndex ? 'filled' : ''}"></span>`)
      .join('');

    const dmgDelta =
      nextTier && !def.isContinuousBeam
        ? ` <span class="stat-delta">→ ${nextTier.damage}</span>`
        : nextTier && def.isContinuousBeam
        ? ` <span class="stat-delta">→ ${nextTier.dps}/s</span>`
        : '';

    const rngDelta = nextTier
      ? ` <span class="stat-delta">→ ${nextTier.range}</span>`
      : '';

    const modes = [
      { id: 'first', label: 'First' },
      { id: 'strong', label: 'Strong' },
      { id: 'close', label: 'Close' },
      { id: 'weak', label: 'Weak' },
    ];

    const showTargetPriority = !def.isCryoPulse;

    inspectorContent.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-header">
          <div>
            <div class="inspector-title">${def.name}</div>
            <div class="tier-pips">${pipsHtml}</div>
          </div>
          <span class="intel-tag">Tier ${selectedTower.tierIndex + 1}</span>
        </div>

        <div class="stats-grid">
          <div class="stat-box">
            <div class="stat-box-label">${def.isContinuousBeam ? 'Beam DPS' : 'Damage'}</div>
            <div class="stat-box-val">${formatTowerDamage(def, tier)}${dmgDelta}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">Range</div>
            <div class="stat-box-val">${tier.range}${rngDelta}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">Fire Rate</div>
            <div class="stat-box-val">${formatTowerRate(def, tier)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">Kills · Dealt</div>
            <div class="stat-box-val">${selectedTower.kills} · ${Math.round(selectedTower.totalDamage).toLocaleString()}</div>
          </div>
        </div>

        ${
          showTargetPriority
            ? `
          <div class="target-mode-row">
            <span class="stat-box-label">Targeting Priority</span>
            <div class="target-mode-btns">
              ${modes
                .map(
                  (m) => `
                <button
                  id="mode-btn-${m.id}"
                  type="button"
                  class="mode-btn ${selectedTower.targetMode === m.id ? 'active' : ''}"
                  data-target-mode="${m.id}"
                >${m.label}</button>
              `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }

        <div class="inspector-actions">
          ${
            nextTier
              ? `
            <button id="upgrade-tower-btn" type="button" class="upgrade-btn" ${canUpgrade ? '' : 'disabled'}>
              <span>Upgrade to Tier ${selectedTower.tierIndex + 2}</span>
              <span>${nextTier.upgradeCost} ⚡</span>
            </button>
          `
              : `
            <button id="upgrade-tower-btn" type="button" class="upgrade-btn" disabled>
              <span>Maximum Tier Reached</span>
              <span>MAX</span>
            </button>
          `
          }
          <button id="sell-tower-btn" type="button" class="sell-btn">
            <span>Decommission Turret</span>
            <span>+${refund} ⚡</span>
          </button>
        </div>
      </div>
    `;
    return;
  }

  // Build Blueprint Specification or General Sector Briefing
  if (engine.selectedBuildType) {
    const def = TOWER_DEFS[engine.selectedBuildType];
    const t0 = def.tiers[0];
    inspectorHeading.textContent = 'Blueprint Specification';

    let specialStatLabel = 'Target Domain';
    let specialStatVal = def.hitsAir ? 'Ground & Air' : 'Ground Only';
    if (def.isCryoPulse) {
      specialStatLabel = 'Slow · Brittle';
      specialStatVal = `${Math.round(t0.slowPct * 100)}% · +${Math.round(t0.brittle * 100)}%`;
    } else if (def.isChainArc) {
      specialStatLabel = 'Arc Targets';
      specialStatVal = `${t0.chainCount} (${t0.shieldMult}x Shield)`;
    } else if (def.isRailgun) {
      specialStatLabel = 'Slug Pierce';
      specialStatVal = `${t0.pierceCount} Units (No Armor)`;
    } else if (t0.splashRadius) {
      specialStatLabel = 'Blast Radius';
      specialStatVal = `${t0.splashRadius}px + Burn`;
    }

    inspectorContent.innerHTML = `
      <div class="inspector-card">
        <div class="inspector-header">
          <div class="inspector-title">${def.name}</div>
          <span class="tower-cost">${def.cost} ⚡</span>
        </div>
        <p class="inspector-desc">${def.description}</p>
        <div class="stats-grid">
          <div class="stat-box">
            <div class="stat-box-label">${def.isContinuousBeam ? 'Beam DPS' : 'Damage'}</div>
            <div class="stat-box-val">${formatTowerDamage(def, t0)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">Range</div>
            <div class="stat-box-val">${t0.range}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">Fire Rate</div>
            <div class="stat-box-val">${formatTowerRate(def, t0)}</div>
          </div>
          <div class="stat-box">
            <div class="stat-box-label">${specialStatLabel}</div>
            <div class="stat-box-val">${specialStatVal}</div>
          </div>
        </div>
      </div>
    `;
    return;
  }

  inspectorHeading.textContent = 'Sector Briefing';
  inspectorContent.innerHTML = `
    <div class="inspector-card">
      <div class="inspector-title">${engine.map.name}</div>
      <p class="inspector-desc">${engine.map.description}</p>
      <p class="inspector-desc" style="color:var(--accent-cyan);">
        Select a turret above (keys 1–6) to deploy, or click an installed turret to inspect, retarget, or upgrade.
      </p>
    </div>
  `;
}

function syncUI() {
  if (!engine.map) return;

  currentSectorLabel.textContent = engine.map.name;
  sectorModeBadge.textContent = engine.map.modeLabel;

  hudCredits.textContent = `${Math.floor(engine.credits)} ⚡`;
  hudLives.textContent = String(engine.lives);
  hudLives.classList.toggle('low', engine.lives <= 6);

  const maxWaveDisplay = engine.endlessMode ? '∞' : String(CAMPAIGN_MAX_WAVE);
  hudWave.textContent = `${engine.wave} / ${maxWaveDisplay}`;
  hudScore.textContent = Math.floor(engine.score).toLocaleString();

  // Upcoming wave threat preview tags
  const previewWaveNum = engine.waveActive ? engine.wave + 1 : Math.max(1, engine.wave + 1);
  const nextWaveDef = buildWaveDefinition(previewWaveNum);
  waveIntelTags.innerHTML = nextWaveDef.tags
    .map((tag) => {
      let cls = 'intel-tag';
      if (tag === 'Flying') cls += ' tag-flying';
      if (tag === 'Boss') cls += ' tag-boss';
      if (tag === 'Armored') cls += ' tag-armor';
      return `<span class="${cls}">${tag}</span>`;
    })
    .join('');

  // Controls
  speedLabel.textContent = `${engine.speed}x`;
  speedToggleBtn.classList.toggle('active', engine.speed > 1);
  autoWaveBtn.classList.toggle('active', engine.autoWave);
  pauseLabel.textContent = engine.paused ? 'Resume' : 'Pause';
  pauseToggleBtn.classList.toggle('active', engine.paused);

  // Launch Wave button state
  const canLaunch = engine.canLaunchWave();
  launchWaveBtn.disabled = !canLaunch;
  if (!engine.waveActive) {
    launchWaveLabel.textContent = `Launch Wave ${engine.wave + 1}`;
  } else if (canLaunch) {
    launchWaveLabel.textContent = `Send Wave ${engine.wave + 1} Early`;
  } else {
    launchWaveLabel.textContent = `Wave ${engine.wave} Active`;
  }

  // Arsenal card selection & affordability states
  for (const id of TOWER_ORDER) {
    const card = document.getElementById(`tower-card-${id}`);
    if (!card) continue;
    const def = TOWER_DEFS[id];
    card.classList.toggle('selected', engine.selectedBuildType === id);
    card.classList.toggle('unaffordable', engine.credits < def.cost);
  }

  abilityOrbitalBtn.classList.toggle('targeting', engine.targetingAbility === 'orbital');

  renderInspector();
}

function updateAbilityReadouts() {
  const orbCd = engine.abilityCooldowns.orbital;
  if (engine.targetingAbility === 'orbital') {
    abilityOrbitalStatus.textContent = 'TARGETING';
    abilityOrbitalBtn.disabled = false;
  } else if (orbCd > 0) {
    abilityOrbitalStatus.textContent = `${orbCd.toFixed(1)}s`;
    abilityOrbitalBtn.disabled = true;
  } else {
    abilityOrbitalStatus.textContent = 'READY';
    abilityOrbitalBtn.disabled = false;
  }

  const empCd = engine.abilityCooldowns.emp;
  if (engine.empBoostTimer > 0) {
    abilityEmpStatus.textContent = `BOOST ${engine.empBoostTimer.toFixed(1)}s`;
    abilityEmpBtn.disabled = true;
  } else if (empCd > 0) {
    abilityEmpStatus.textContent = `${empCd.toFixed(1)}s`;
    abilityEmpBtn.disabled = true;
  } else {
    abilityEmpStatus.textContent = 'READY';
    abilityEmpBtn.disabled = false;
  }
}

// Sector Selection Modal Rendering
function openSectorModal() {
  sound.playUiClick();
  mapsGrid.innerHTML = MAPS.map((m) => {
    const rec = engine.records[m.id] || { bestWave: 0, highScore: 0 };
    const isActive = engine.map && engine.map.id === m.id;
    const tagClass = m.mode === 'maze' ? 'mode-maze' : 'mode-path';

    return `
      <button
        id="select-map-${m.id}"
        type="button"
        class="map-card ${isActive ? 'active-map' : ''}"
        data-map-id="${m.id}"
      >
        <div class="map-card-header">
          <span class="map-name">${m.name}</span>
          <span class="map-mode-tag ${tagClass}">${m.modeLabel}</span>
        </div>
        <canvas
          id="schematic-${m.id}"
          width="260"
          height="92"
          style="width:100%;height:88px;border-radius:6px;border:1px solid rgba(226,232,240,0.08);"
        ></canvas>
        <p class="map-desc">${m.description}</p>
        <div class="map-footer">
          <span>${m.difficulty} · ${m.startingCredits} ⚡</span>
          <span class="map-record">Best: W${rec.bestWave} · ${rec.highScore.toLocaleString()}</span>
        </div>
      </button>
    `;
  }).join('');

  for (const m of MAPS) {
    const miniCanvas = document.getElementById(`schematic-${m.id}`);
    if (miniCanvas) renderMapSchematic(miniCanvas, m);
  }

  sectorModal.classList.remove('hidden');
}

mapsGrid.addEventListener('click', (e) => {
  const card = e.target.closest('[data-map-id]');
  if (!card) return;
  sound.playUiClick();
  sectorModal.classList.add('hidden');
  endgameModal.classList.add('hidden');
  engine.loadMap(card.dataset.mapId);
});

// Canvas Pointer Events
canvas.addEventListener('pointermove', (e) => {
  const pt = renderer.clientToWorld(e.clientX, e.clientY);
  if (pt) engine.setHover(pt.x, pt.y);
});

canvas.addEventListener('pointerleave', () => {
  engine.setHover(null, null);
});

canvas.addEventListener('pointerdown', (e) => {
  if (e.button === 2) {
    engine.cancelSelection();
    return;
  }
  const pt = renderer.clientToWorld(e.clientX, e.clientY);
  if (pt) {
    engine.setHover(pt.x, pt.y);
    engine.handleCanvasClick(pt.x, pt.y);
  }
});

canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  engine.cancelSelection();
});

// Header & Modal Button Listeners
document.getElementById('sector-select-btn').addEventListener('click', openSectorModal);
document.getElementById('close-sector-modal-btn').addEventListener('click', () => {
  sectorModal.classList.add('hidden');
});

document.getElementById('help-modal-btn').addEventListener('click', () => {
  sound.playUiClick();
  helpModal.classList.remove('hidden');
});
document.getElementById('close-help-modal-btn').addEventListener('click', () => {
  helpModal.classList.add('hidden');
});

launchWaveBtn.addEventListener('click', () => engine.launchNextWave());
speedToggleBtn.addEventListener('click', () => engine.cycleSpeed());
autoWaveBtn.addEventListener('click', () => engine.toggleAutoWave());
pauseToggleBtn.addEventListener('click', () => engine.togglePause());

audioToggleBtn.addEventListener('click', () => {
  const on = sound.toggle();
  audioToggleBtn.classList.toggle('active', on);
  audioLabel.textContent = on ? 'SFX On' : 'Muted';
});

abilityOrbitalBtn.addEventListener('click', () => engine.activateAbility('orbital'));
abilityEmpBtn.addEventListener('click', () => engine.activateAbility('emp'));

document.getElementById('endgame-endless-btn').addEventListener('click', () => {
  endgameModal.classList.add('hidden');
  engine.continueEndless();
});
document.getElementById('endgame-retry-btn').addEventListener('click', () => {
  endgameModal.classList.add('hidden');
  engine.loadMap(engine.map.id);
});
document.getElementById('endgame-maps-btn').addEventListener('click', () => {
  endgameModal.classList.add('hidden');
  openSectorModal();
});

// Close modals when clicking backdrop
for (const modal of [sectorModal, helpModal]) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) modal.classList.add('hidden');
  });
}

// Keyboard Shortcuts
window.addEventListener('keydown', (e) => {
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

  const key = e.key.toLowerCase();
  if (key >= '1' && key <= '6') {
    const idx = Number(key) - 1;
    engine.selectBuildType(TOWER_ORDER[idx]);
  } else if (e.code === 'Space') {
    e.preventDefault();
    engine.launchNextWave();
  } else if (key === 'u') {
    engine.upgradeSelectedTower();
  } else if (key === 's' || e.key === 'Backspace') {
    if (engine.getSelectedTower()) {
      e.preventDefault();
      engine.sellSelectedTower();
    }
  } else if (key === 'q') {
    engine.activateAbility('orbital');
  } else if (key === 'e') {
    engine.activateAbility('emp');
  } else if (key === 'f') {
    engine.cycleSpeed();
  } else if (key === 'p') {
    engine.togglePause();
  } else if (key === 'm') {
    const on = sound.toggle();
    audioToggleBtn.classList.toggle('active', on);
    audioLabel.textContent = on ? 'SFX On' : 'Muted';
  } else if (e.key === 'Escape') {
    if (!sectorModal.classList.contains('hidden')) {
      sectorModal.classList.add('hidden');
    } else if (!helpModal.classList.contains('hidden')) {
      helpModal.classList.add('hidden');
    } else {
      engine.cancelSelection();
    }
  }
});

window.addEventListener('resize', () => renderer.resize());

// Initialize App & Start 60+ FPS Loop
initArsenalCards();
engine.loadMap(MAPS[0].id);

let lastTime = performance.now();
function frame(now) {
  const dt = (now - lastTime) / 1000;
  lastTime = now;

  engine.update(dt);
  updateAbilityReadouts();
  renderer.render();

  requestAnimationFrame(frame);
}

requestAnimationFrame(frame);
