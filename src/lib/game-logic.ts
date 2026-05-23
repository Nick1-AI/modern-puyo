export const COLS = 10;
export const ROWS = 12;

export type PuyoColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | null;

export interface Puyo {
  color: PuyoColor;
  id: string;
}

export type Grid = (Puyo | null)[][];

export interface Position {
  x: number;
  y: number;
}

export interface PuyoPair {
  puyo1: Puyo;
  puyo2: Puyo;
  puyo3: Puyo;
  pos1: Position;
  pos2: Position;
  pos3: Position;
  rotation: 0 | 90 | 180 | 270;
}

export const COLORS: PuyoColor[] = ['red', 'blue', 'green', 'yellow', 'purple'];

export function createEmptyGrid(): Grid {
  return Array.from({ length: ROWS }, () => Array(COLS).fill(null));
}

export function getRandomColor(): PuyoColor {
  return COLORS[Math.floor(Math.random() * COLORS.length)];
}

export function createNewPair(): PuyoPair {
  return {
    puyo1: { color: getRandomColor(), id: Math.random().toString(36).slice(2, 11) },
    puyo2: { color: getRandomColor(), id: Math.random().toString(36).slice(2, 11) },
    puyo3: { color: getRandomColor(), id: Math.random().toString(36).slice(2, 11) },
    pos1: { x: 4, y: 0 },
    pos2: { x: 4, y: -1 },
    pos3: { x: 4, y: -2 },
    rotation: 0,
  };
}

export function isValidMove(positions: Position[], grid: Grid): boolean {
  return positions.every(pos =>
    pos.x >= 0 &&
    pos.x < COLS &&
    pos.y < ROWS &&
    (pos.y < 0 || grid[pos.y][pos.x] === null)
  );
}

export function findMatches(grid: Grid): Position[][] {
  const visited = new Set<string>();
  const matches: Position[][] = [];

  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const puyo = grid[y][x];
      if (puyo && !visited.has(`${x},${y}`)) {
        const group: Position[] = [];
        const queue: Position[] = [{ x, y }];
        visited.add(`${x},${y}`);

        while (queue.length > 0) {
          const curr = queue.shift()!;
          group.push(curr);

          const neighbors = [
            { x: curr.x + 1, y: curr.y },
            { x: curr.x - 1, y: curr.y },
            { x: curr.x, y: curr.y + 1 },
            { x: curr.x, y: curr.y - 1 },
          ];

          for (const next of neighbors) {
            if (
              next.x >= 0 &&
              next.x < COLS &&
              next.y >= 0 &&
              next.y < ROWS &&
              grid[next.y][next.x]?.color === puyo.color &&
              !visited.has(`${next.x},${next.y}`)
            ) {
              visited.add(`${next.x},${next.y}`);
              queue.push(next);
            }
          }
        }

        if (group.length >= 4) {
          matches.push(group);
        }
      }
    }
  }

  return matches;
}

export function applyGravity(grid: Grid): { newGrid: Grid; moved: boolean } {
  const newGrid = createEmptyGrid();
  let moved = false;

  for (let x = 0; x < COLS; x++) {
    let targetY = ROWS - 1;
    for (let y = ROWS - 1; y >= 0; y--) {
      if (grid[y][x]) {
        newGrid[targetY][x] = grid[y][x];
        if (targetY !== y) moved = true;
        targetY--;
      }
    }
  }

  return { newGrid, moved };
}

export function getGhostPosition(activePair: PuyoPair, grid: Grid): Position {
  let ghostY = 0;
  const { pos1, pos2, pos3 } = activePair;

  while (true) {
    const n1 = { x: pos1.x, y: pos1.y + ghostY + 1 };
    const n2 = { x: pos2.x, y: pos2.y + ghostY + 1 };
    const n3 = { x: pos3.x, y: pos3.y + ghostY + 1 };

    if (!isValidMove([n1, n2, n3], grid)) {
      break;
    }
    ghostY++;
  }

  return { x: 0, y: ghostY };
}
