import { Point, Node } from '../types';

// Check if three points are listed in counter-clockwise order
function ccw(p1: Point, p2: Point, p3: Point): boolean {
  return (p3.y - p1.y) * (p2.x - p1.x) > (p2.y - p1.y) * (p3.x - p1.x);
}

// Return true if line segments AB and CD intersect
export function doIntersect(p1: Point, p2: Point, p3: Point, p4: Point): boolean {
  // If lines share a common endpoint, they do not "cross" in this game context
  if (
    (p1.x === p3.x && p1.y === p3.y) ||
    (p1.x === p4.x && p1.y === p4.y) ||
    (p2.x === p3.x && p2.y === p3.y) ||
    (p2.x === p4.x && p2.y === p4.y)
  ) {
    return false;
  }

  return (
    ccw(p1, p3, p4) !== ccw(p2, p3, p4) && ccw(p1, p2, p3) !== ccw(p1, p2, p4)
  );
}

export function checkAllIntersections(nodes: Node[], edges: [string, string][]): Set<string> {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));
  const intersectedEdgeIds = new Set<string>();

  // Naive O(E^2) check. Fine for N < 100.
  for (let i = 0; i < edges.length; i++) {
    for (let j = i + 1; j < edges.length; j++) {
      const edgeA = edges[i];
      const edgeB = edges[j];

      const p1 = nodeMap.get(edgeA[0]);
      const p2 = nodeMap.get(edgeA[1]);
      const p3 = nodeMap.get(edgeB[0]);
      const p4 = nodeMap.get(edgeB[1]);

      if (p1 && p2 && p3 && p4) {
        if (doIntersect(p1, p2, p3, p4)) {
            // Create a unique ID for the edge to mark it
            intersectedEdgeIds.add(`${edgeA[0]}-${edgeA[1]}`);
            intersectedEdgeIds.add(`${edgeB[0]}-${edgeB[1]}`);
        }
      }
    }
  }

  return intersectedEdgeIds;
}
