# Lunar Bastion

**Live Game:** [https://lunar-entertainment.github.io/lunar-bastion/](https://lunar-entertainment.github.io/lunar-bastion/)

**Lunar Bastion** is a tactical sci-fi Tower Defense web game built with zero-dependency HTML5 Canvas, Vanilla CSS, ES Modules, and procedural Web Audio synthesis.

## Highlights

- **4 Distinct Lunar Sectors (2 Gameplay Modes)**:
  - **Mare Tranquillitatis** *(Tactical Corridor)* — Serpentine canyon with 26 reinforced turret pads.
  - **Procellarum Alloy Grid** *(Dynamic A\* Mazing)* — Open `20×12` alloy deck where placing turrets dynamically reroutes enemy columns with real-time path preview and anti-blocking validation.
  - **Twin Craters Bifurcation** *(Dual-Lane Corridor)* — Dual breach vectors converging on a central basalt pinch.
  - **Tycho Dual-Vector Maze** *(Multi-Gate Mazing)* — Simultaneous North and West incursions across an open crater floor.
- **6 Upgradable Sci-Fi Turrets** (3 Tiers each + per-turret targeting modes: *First*, *Strong*, *Close*, *Weak*):
  - **Vulcan Autocannon** — Twin-barrel kinetic rapid fire (Ground & Air).
  - **Cryo Stasis Spire** — Endothermic aura pulses that chill enemies and apply *Brittle* damage amplification.
  - **Plasma Artillery** — Arcing thermal shells with splash damage and burn DoT (Ground only).
  - **Arc Tesla Coil** — Forked chain-lightning dealing `2.5x–3.0x` overload damage to enemy energy shields.
  - **Thermal Lock Array** — Continuous laser beam ramping up to `3.6x` DPS against high-HP bosses.
  - **Helios Railgun** — Long-range electromagnetic sniper piercing lines of enemies and ignoring `100%` of armor.
- **Active Orbital Support Abilities**:
  - **Kinetic Strike (`Q`)** — Target anywhere on the battlefield to call down an AOE tungsten rod strike.
  - **EMP Overcharge (`E`)** — Sector-wide electromagnetic pulse that stuns hostiles, shatters shields, and boosts turret fire rates by `+35%`.
- **20-Wave Campaign + Infinite Endless Mode** with persistent per-sector high scores via `localStorage`.

## Controls & Hotkeys

| Input | Action |
| --- | --- |
| `1` – `6` | Select turret blueprint |
| `Left Click` | Deploy turret / Select installed turret / Fire Kinetic Strike |
| `Right Click` / `Esc` | Cancel selection or close modal |
| `Space` | Launch next wave (or dispatch wave early for bonus energy) |
| `U` | Upgrade selected turret |
| `S` / `Backspace` | Decommission (sell) selected turret (`75%` refund) |
| `Q` / `E` | Activate Kinetic Strike / EMP Overcharge |
| `F` / `P` / `M` | Cycle speed (`1x`–`3x`) / Pause / Toggle Web Audio SFX |

## Local Development

Serve the repository root with any static HTTP server:

```bash
python3 -m http.server 8080
```
