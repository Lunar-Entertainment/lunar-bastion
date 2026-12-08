// Fast Reverse-BFS Distance Field & Direction-Coherent Shortest Pathfinding
// Grid size: 20 columns x 12 rows (240 cells)

export const GRID_COLS = 20;
export const GRID_ROWS = 12;
export const CELL_SIZE = 52; // 1040 x 624 logical canvas resolution

const DIRS = [
  { dc: 1, dr: 0 },
  { dc: -1, dr: 0 },
  { dc: 0, dr: 1 },
  { dc: 0, dr: -1 },
];

export function inBounds(c, r) {
  return c >= 0 && c < GRID_COLS && r >= 0 && r < GRID_ROWS;
}

export function cellToWorld(c, r) {
  return {
    x: (c + 0.5) * CELL_SIZE,
    y: (r + 0.5) * CELL_SIZE,
  };
}

export function worldToCell(x, y) {
  return {
    c: Math.floor(x / CELL_SIZE),
    r: Math.floor(y / CELL_SIZE),
  };
}

/**
 * Computes shortest step distance from every passable cell to `goal`
 * `blockedSet` contains keys `"${c},${r}"` for impassable cells.
 */
export function computeDistanceField(goal, blockedSet) {
  const dist = Array.from({ length: GRID_ROWS }, () =>
    new Int16Array(GRID_COLS).fill(-1)
  );

  if (blockedSet.has(`${goal.c},${goal.r}`)) {
    return dist;
  }

  const queue = new Int16Array(GRID_COLS * GRID_ROWS * 2);
  let head = 0;
  let tail = 0;

  dist[goal.r][goal.c] = 0;
  queue[tail++] = goal.c;
  queue[tail++] = goal.r;

  while (head < tail) {
    const c = queue[head++];
    const r = queue[head++];
    const nextDist = dist[r][c] + 1;

    for (let i = 0; i < 4; i++) {
      const nc = c + DIRS[i].dc;
      const nr = r + DIRS[i].dr;
      if (
        nc >= 0 &&
        nc < GRID_COLS &&
        nr >= 0 &&
        nr < GRID_ROWS &&
        dist[nr][nc] === -1 &&
        !blockedSet.has(`${nc},${nr}`)
      ) {
        dist[nr][nc] = nextDist;
        queue[tail++] = nc;
        queue[tail++] = nr;
      }
    }
  }

  return dist;
}

/**
 * Extracts a smooth world-coordinate waypoint path from `(startC, startR)` to `goal`
 * Prefers continuing in the same direction to avoid unnecessary staircase zig-zags.
 */
export function extractGridPath(startC, startR, goal, distField) {
  if (!inBounds(startC, startR) || distField[startR][startC] === -1) {
    return null;
  }

  const cells = [{ c: startC, r: startR }];
  let c = startC;
  let r = startR;
  let prevDc = 1;
  let prevDr = 0;
  let safety = GRID_COLS * GRID_ROWS + 4;

  while ((c !== goal.c || r !== goal.r) && safety-- > 0) {
    const curDist = distField[r][c];
    let bestC = -1;
    let bestR = -1;
    let bestScore = -999;

    for (let i = 0; i < 4; i++) {
      const { dc, dr } = DIRS[i];
      const nc = c + dc;
      const nr = r + dr;
      if (!inBounds(nc, nr)) continue;
      const nd = distField[nr][nc];
      if (nd !== -1 && nd < curDist) {
        // Prefer maintaining current heading so corridors stay straight
        const sameDirBonus = dc === prevDc && dr === prevDr ? 2 : 0;
        const towardGoalBonus =
          Math.abs(goal.c - nc) + Math.abs(goal.r - nr) <
          Math.abs(goal.c - c) + Math.abs(goal.r - r)
            ? 1
            : 0;
        const score = (curDist - nd) * 10 + sameDirBonus + towardGoalBonus;
        if (score > bestScore) {
          bestScore = score;
          bestC = nc;
          bestR = nr;
        }
      }
    }

    if (bestC === -1) return null;
    prevDc = bestC - c;
    prevDr = bestR - r;
    c = bestC;
    r = bestR;
    cells.push({ c, r });
  }

  return cells.map((cell) => cellToWorld(cell.c, cell.r));
}

/**
 * Validates whether placing a tower at `(candC, candR)` keeps all spawns
 * and all active ground enemies connected to `goal`, returning the preview distance field if valid.
 */
export function validateMazePlacement({
  candC,
  candR,
  spawns,
  goal,
  baseBlockedSet,
  groundEnemyCells,
}) {
  if (!inBounds(candC, candR)) return { valid: false, reason: 'Out of bounds' };
  const key = `${candC},${candR}`;
  if (baseBlockedSet.has(key)) return { valid: false, reason: 'Occupied' };
  if (candC === goal.c && candR === goal.r) return { valid: false, reason: 'Reactor Core' };

  for (const sp of spawns) {
    if (sp.c === candC && sp.r === candR) {
      return { valid: false, reason: 'Spawn Gate' };
    }
  }

  for (const ec of groundEnemyCells) {
    if (ec.c === candC && ec.r === candR) {
      return { valid: false, reason: 'Hostile in sector' };
    }
  }

  const testBlocked = new Set(baseBlockedSet);
  testBlocked.add(key);

  const distField = computeDistanceField(goal, testBlocked);

  for (const sp of spawns) {
    if (distField[sp.r][sp.c] === -1) {
      return { valid: false, reason: 'Blocks enemy path!' };
    }
  }

  for (const ec of groundEnemyCells) {
    if (inBounds(ec.c, ec.r) && distField[ec.r][ec.c] === -1) {
      return { valid: false, reason: 'Traps active unit!' };
    }
  }

  return { valid: true, distField };
}
