
export interface Point {
  x: number;
  y: number;
}

export interface Node {
  id: string;
  x: number;
  y: number;
  locked?: boolean; // For tutorial anchors
}

export interface Edge {
  id: string;
  source: string; // Node ID
  target: string; // Node ID
  isCrossed?: boolean;
}

export interface LevelData {
  id: number; // For generated levels, this can be a timestamp or high number
  nodes: Node[];
  edges: [string, string][]; // Tuple of Node IDs
  solvedNodes?: Node[]; // The coordinates of the solution (proof of planarity)
  par?: number; // Target moves (optional)
  difficulty: 'Tutorial' | 'Easy' | 'Medium' | 'Hard' | 'Generated';
}

export enum GameState {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  WON = 'WON',
  LEVEL_SELECT = 'LEVEL_SELECT',
}
