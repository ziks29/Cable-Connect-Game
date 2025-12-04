
import { LevelData } from './types';

export const COLORS = {
  background: '#0f172a', // Slate 900
  node: '#38bdf8', // Sky 400
  nodeActive: '#e0f2fe', // Sky 100
  lineSafe: '#34d399', // Emerald 400
  lineCrossed: '#f87171', // Red 400
  star: '#fbbf24', // Amber 400
};

export const LEVELS: LevelData[] = [
  {
    id: 1,
    difficulty: 'Tutorial',
    nodes: [
      { id: 'a', x: 100, y: 100 },
      { id: 'b', x: 300, y: 300 },
      { id: 'c', x: 300, y: 100 },
      { id: 'd', x: 100, y: 300 },
    ],
    solvedNodes: [
      { id: 'a', x: 100, y: 100 },
      { id: 'b', x: 300, y: 100 }, // Moved b to top right
      { id: 'c', x: 300, y: 300 }, // Moved c to bottom right
      { id: 'd', x: 100, y: 300 }, // d stays
    ],
    edges: [
      ['a', 'b'],
      ['c', 'd'],
    ],
  },
  {
    id: 2,
    difficulty: 'Tutorial',
    nodes: [
      { id: 'a', x: 200, y: 50 },
      { id: 'b', x: 50, y: 350 },
      { id: 'c', x: 350, y: 350 },
      { id: 'd', x: 200, y: 250 },
    ],
    solvedNodes: [
      { id: 'a', x: 200, y: 50 },
      { id: 'b', x: 50, y: 350 },
      { id: 'c', x: 350, y: 350 },
      { id: 'd', x: 200, y: 150 }, // Moved d up out of the b-c line
    ],
    edges: [
      ['a', 'b'],
      ['b', 'c'],
      ['c', 'a'],
      ['a', 'd'],
    ],
  },
  {
    id: 3,
    difficulty: 'Easy',
    nodes: [
      { id: '1', x: 100, y: 100 },
      { id: '2', x: 300, y: 100 },
      { id: '3', x: 300, y: 300 },
      { id: '4', x: 100, y: 300 },
      { id: '5', x: 200, y: 200 },
    ],
    solvedNodes: [
      // Pentagon layout
      { id: '1', x: 200, y: 50 },
      { id: '2', x: 350, y: 150 },
      { id: '3', x: 300, y: 350 },
      { id: '4', x: 100, y: 350 },
      { id: '5', x: 50, y: 150 },
    ],
    edges: [
      ['1', '3'],
      ['2', '4'],
      ['1', '5'],
      ['2', '5'],
      ['3', '5'],
      ['4', '5'],
    ],
  },
  {
    id: 4,
    difficulty: 'Medium',
    nodes: [
        { id: 'a', x: 150, y: 50 },
        { id: 'b', x: 250, y: 50 },
        { id: 'c', x: 350, y: 150 },
        { id: 'd', x: 350, y: 250 },
        { id: 'e', x: 250, y: 350 },
        { id: 'f', x: 150, y: 350 },
        { id: 'g', x: 50, y: 250 },
        { id: 'h', x: 50, y: 150 },
    ],
    solvedNodes: [
        // Planar embedding of a Cube graph (Square inside square)
        { id: 'a', x: 100, y: 100 }, { id: 'b', x: 300, y: 100 }, // Outer Top
        { id: 'c', x: 300, y: 300 }, { id: 'd', x: 100, y: 300 }, // Outer Bottom
        { id: 'e', x: 150, y: 150 }, { id: 'f', x: 250, y: 150 }, // Inner Top
        { id: 'g', x: 250, y: 250 }, { id: 'h', x: 150, y: 250 }, // Inner Bottom
    ],
    edges: [
        ['a', 'b'], ['b', 'c'], ['c', 'd'], ['d', 'a'], // Outer Square
        ['e', 'f'], ['f', 'g'], ['g', 'h'], ['h', 'e'], // Inner Square
        ['a', 'e'], ['b', 'f'], ['c', 'g'], ['d', 'h']  // Connecting Struts
    ]
  },
  {
    id: 5,
    difficulty: 'Medium',
    nodes: Array.from({ length: 8 }, (_, i) => ({
      id: `${i}`,
      x: 200 + 150 * Math.cos((i * 2 * Math.PI) / 8),
      y: 200 + 150 * Math.sin((i * 2 * Math.PI) / 8),
    })),
    solvedNodes: [
        // Two separate squares/rectangles
        { id: '0', x: 50, y: 50 }, { id: '2', x: 150, y: 50 },
        { id: '4', x: 150, y: 150 }, { id: '6', x: 50, y: 150 },
        
        { id: '1', x: 250, y: 250 }, { id: '3', x: 350, y: 250 },
        { id: '5', x: 350, y: 350 }, { id: '7', x: 250, y: 350 },
    ],
    edges: [
        ['0', '4'], ['1', '5'], ['2', '6'], ['3', '7'],
        ['0', '2'], ['2', '4'], ['4', '6'], ['6', '0'],
        ['1', '3'], ['3', '5'], ['5', '7'], ['7', '1']
    ]
  }
];
