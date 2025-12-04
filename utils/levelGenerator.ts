
import { LevelData, Node, Point } from '../types';
import { doIntersect } from './geometry';

// Seeded Random Number Generator Utils
// ------------------------------------

// 1. Hash function to turn a string into a numeric seed
const xmur3 = (str: string) => {
    let h = 1779033703 ^ str.length;
    for(let i = 0; i < str.length; i++) {
        h = Math.imul(h ^ str.charCodeAt(i), 3432918353);
        h = h << 13 | h >>> 19;
    }
    return () => {
        h = Math.imul(h ^ (h >>> 16), 2246822507);
        h = Math.imul(h ^ (h >>> 13), 3266489909);
        return (h ^= h >>> 16) >>> 0;
    }
}

// 2. PRNG (Mulberry32) - Fast, good distribution
const mulberry32 = (a: number) => {
    return () => {
      let t = a += 0x6D2B79F5;
      t = Math.imul(t ^ t >>> 15, t | 1);
      t ^= t + Math.imul(t ^ t >>> 7, t | 61);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    }
}

// Global random function placeholder (will be overwritten per generation)
let random = () => Math.random();

// Helper to generate a random integer between min and max using the seeded RNG
const randomInt = (min: number, max: number) => Math.floor(random() * (max - min + 1)) + min;

export const generateLevel = (difficulty: 'Easy' | 'Medium' | 'Hard', levelIndex: number = 1): LevelData => {
  // Initialize Seeded RNG
  // The seed ensures "Easy Level 5" is the same for every user, everywhere.
  const seedString = `CableConnect-${difficulty}-${levelIndex}`;
  const seed = xmur3(seedString)();
  random = mulberry32(seed);

  // Generate a consistent ID (use the seed as the ID)
  // We make it a large number to distinguish from campaign levels (1-5)
  const levelId = seed; 

  // Difficulty Scaling
  let minNodes, maxNodes;
  const progression = Math.floor((levelIndex - 1) / 2); // Add 1 node every 2 levels

  switch (difficulty) {
    case 'Easy':
      minNodes = 4 + progression;
      maxNodes = 6 + progression;
      break;
    case 'Medium':
      minNodes = 7 + progression;
      maxNodes = 10 + progression;
      break;
    case 'Hard':
      minNodes = 10 + progression;
      maxNodes = 16 + progression;
      break;
    default:
      minNodes = 4;
      maxNodes = 6;
  }

  // Cap nodes to prevent chaos on small screens
  const nodeCount = Math.min(20, randomInt(minNodes, maxNodes));

  // --- Step 1: Create Solved State (Planar Graph) ---
  // We place nodes in a circle. Connecting any two nodes on a circle with straight lines
  // is planar IF the lines don't cross.
  // We build the graph by adding edges that don't intersect existing edges.
  
  const width = 400;
  const height = 400;
  const cx = width / 2;
  const cy = height / 2;
  const radius = 150;

  const solvedNodes: Node[] = [];
  for (let i = 0; i < nodeCount; i++) {
    const angle = (i * 2 * Math.PI) / nodeCount;
    // Add small random jitter to radius so it's not a perfect boring circle
    const r = radius + randomInt(-20, 20);
    solvedNodes.push({
      id: `n-${i}`,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
    });
  }

  // Generate Edges
  // Start with a loop (0-1-2-...-0) to ensure connectivity
  const edges: [string, string][] = [];
  for (let i = 0; i < nodeCount; i++) {
    const next = (i + 1) % nodeCount;
    edges.push([`n-${i}`, `n-${next}`]);
  }

  // Add random chords (diagonals)
  // Heuristic: Try to add (nodeCount * 1.5) extra edges
  const extraEdges = Math.floor(nodeCount * 1.5);
  let attempts = 0;
  let added = 0;

  while (added < extraEdges && attempts < 200) {
    attempts++;
    const idx1 = randomInt(0, nodeCount - 1);
    const idx2 = randomInt(0, nodeCount - 1);

    if (idx1 === idx2) continue;
    // Check if edge already exists
    const id1 = `n-${idx1}`;
    const id2 = `n-${idx2}`;
    
    // Check adjacency in loop (already added)
    if (Math.abs(idx1 - idx2) === 1 || Math.abs(idx1 - idx2) === nodeCount - 1) continue;

    const exists = edges.some(e => (e[0] === id1 && e[1] === id2) || (e[0] === id2 && e[1] === id1));
    if (exists) continue;

    // Check intersection with ALL existing edges in the SOLVED configuration
    // (Since solved nodes are in a quasi-circle, checking intersection is standard)
    const p1 = solvedNodes[idx1];
    const p2 = solvedNodes[idx2];
    
    let intersects = false;
    for (const [e1, e2] of edges) {
        // Skip edges that share a vertex with our candidate
        if (e1 === id1 || e1 === id2 || e2 === id1 || e2 === id2) continue;

        const p3 = solvedNodes.find(n => n.id === e1)!;
        const p4 = solvedNodes.find(n => n.id === e2)!;

        if (doIntersect(p1, p2, p3, p4)) {
            intersects = true;
            break;
        }
    }

    if (!intersects) {
        edges.push([id1, id2]);
        added++;
    }
  }

  // --- Step 2: Create Puzzle State (Scrambled) ---
  // Take the solved nodes and randomize their positions completely within the canvas
  const nodes: Node[] = solvedNodes.map(n => ({
      id: n.id,
      x: randomInt(50, 350),
      y: randomInt(50, 350)
  }));

  // Ensure nodes aren't literally on top of each other (basic de-clutter)
  // Simple relaxation: if too close, move randomly
  for (let k = 0; k < 5; k++) {
      for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
              const dx = nodes[i].x - nodes[j].x;
              const dy = nodes[i].y - nodes[j].y;
              const dist = Math.sqrt(dx*dx + dy*dy);
              if (dist < 40) {
                  const moveX = randomInt(-50, 50);
                  const moveY = randomInt(-50, 50);
                  nodes[i].x = Math.max(50, Math.min(350, nodes[i].x + moveX));
                  nodes[i].y = Math.max(50, Math.min(350, nodes[i].y + moveY));
              }
          }
      }
  }

  return {
    id: levelId,
    difficulty,
    nodes,
    edges,
    solvedNodes,
  };
};
