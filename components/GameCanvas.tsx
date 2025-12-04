
import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { Node, LevelData } from '../types';
import { checkAllIntersections } from '../utils/geometry';
import { COLORS } from '../constants';

interface GameCanvasProps {
  levelData: LevelData;
  onLevelComplete: (stats: { moves: number }) => void;
  isSolving?: boolean;
  onSolveComplete?: () => void;
  hintTrigger?: number;
}

// Helper to get touch/mouse coordinates relative to SVG
const getEventPoint = (e: React.PointerEvent | PointerEvent, svg: SVGSVGElement): { x: number; y: number } => {
  const point = svg.createSVGPoint();
  point.x = e.clientX;
  point.y = e.clientY;
  const ctm = svg.getScreenCTM();
  if (ctm) {
    return point.matrixTransform(ctm.inverse());
  }
  return { x: 0, y: 0 };
};

const GameCanvas: React.FC<GameCanvasProps> = ({ levelData, onLevelComplete, isSolving, onSolveComplete, hintTrigger = 0 }) => {
  const [nodes, setNodes] = useState<Node[]>([]);
  
  // Refs for animation loop
  const nodesRef = useRef<Node[]>([]);
  
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const movesRef = useRef(0); // Track number of moves locally
  
  // Hinting State
  const [hintTargetId, setHintTargetId] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement>(null);
  const animationFrameRef = useRef<number>(0);
  const solvingIndexRef = useRef<number>(0);
  const prevHintTriggerRef = useRef(hintTrigger);

  // Sync refs with state
  useEffect(() => {
    nodesRef.current = nodes;
  }, [nodes]);

  // Initialize nodes when level changes
  useEffect(() => {
    const initialNodes = levelData.nodes.map(n => ({ ...n }));
    setNodes(initialNodes);
    nodesRef.current = initialNodes;
    
    solvingIndexRef.current = 0;
    movesRef.current = 0; // Reset moves
    setHintTargetId(null);
  }, [levelData]);

  // Reset solver index
  useEffect(() => {
      if (isSolving) {
          solvingIndexRef.current = 0;
      }
  }, [isSolving]);

  // Handle Hint Trigger
  useEffect(() => {
      if (hintTrigger > prevHintTriggerRef.current) {
          prevHintTriggerRef.current = hintTrigger;
          
          if (!levelData.solvedNodes) return;

          const currentNodes = nodesRef.current;
          const candidates = currentNodes.filter(n => {
              const solved = levelData.solvedNodes?.find(sn => sn.id === n.id);
              if (!solved) return false;
              const dx = n.x - solved.x;
              const dy = n.y - solved.y;
              return (dx * dx + dy * dy) > 10;
          });

          if (candidates.length > 0) {
              const randomNode = candidates[Math.floor(Math.random() * candidates.length)];
              setHintTargetId(randomNode.id);
          }
      }
  }, [hintTrigger, levelData.solvedNodes]);

  // Unified Animation Loop (Solver + Hints)
  useEffect(() => {
    const isHinting = !!hintTargetId;
    const shouldAnimate = (isSolving || isHinting) && levelData.solvedNodes;

    if (shouldAnimate) {
      const animate = () => {
        const currentNodes = nodesRef.current;
        let nextNodes = [...currentNodes];
        let stateChanged = false;

        // --- Logic for Full Solver ---
        if (isSolving) {
            const currentIndex = solvingIndexRef.current;
            
            if (currentIndex >= nextNodes.length) {
                if (onSolveComplete) {
                    onSolveComplete();
                }
                return;
            }

            const node = nextNodes[currentIndex];
            const target = levelData.solvedNodes?.find(n => n.id === node.id);

            if (target) {
                const dx = target.x - node.x;
                const dy = target.y - node.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < 9.0) {
                    nextNodes = nextNodes.map((n, i) => 
                        i === currentIndex ? { ...n, x: target.x, y: target.y } : n
                    );
                    stateChanged = true;
                    solvingIndexRef.current++;
                } else {
                    const speed = 0.15;
                    nextNodes = nextNodes.map((n, i) => {
                        if (i === currentIndex) {
                            return {
                                ...n,
                                x: n.x + dx * speed,
                                y: n.y + dy * speed
                            };
                        }
                        return n;
                    });
                    stateChanged = true;
                }
            } else {
                solvingIndexRef.current++;
            }
        } 
        // --- Logic for Single Hint ---
        else if (isHinting && hintTargetId) {
             const targetIndex = nextNodes.findIndex(n => n.id === hintTargetId);
             
             if (targetIndex !== -1) {
                 const node = nextNodes[targetIndex];
                 const target = levelData.solvedNodes?.find(n => n.id === node.id);
                 
                 if (target) {
                     const dx = target.x - node.x;
                     const dy = target.y - node.y;
                     const distSq = dx * dx + dy * dy;

                     if (distSq < 9.0) {
                         nextNodes = nextNodes.map((n, i) => 
                            i === targetIndex ? { ...n, x: target.x, y: target.y } : n
                         );
                         stateChanged = true;
                         setHintTargetId(null);
                     } else {
                         const speed = 0.15;
                         nextNodes = nextNodes.map((n, i) => {
                              if (i === targetIndex) {
                                  return {
                                      ...n,
                                      x: n.x + dx * speed,
                                      y: n.y + dy * speed
                                  };
                              }
                              return n;
                          });
                         stateChanged = true;
                     }
                 } else {
                     setHintTargetId(null);
                 }
             } else {
                 setHintTargetId(null);
             }
        }

        if (stateChanged) {
            setNodes(nextNodes);
            nodesRef.current = nextNodes;
        }

        animationFrameRef.current = requestAnimationFrame(animate);
      };
      
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = requestAnimationFrame(animate);
    }

    return () => cancelAnimationFrame(animationFrameRef.current);
  }, [isSolving, levelData, hintTargetId, onSolveComplete]);

  // Calculate intersections
  const intersectedEdges = useMemo(() => {
    return checkAllIntersections(nodes, levelData.edges);
  }, [nodes, levelData.edges]);

  // Check win condition
  useEffect(() => {
    if (nodes.length > 0 && intersectedEdges.size === 0 && !draggedNodeId && !isSolving) {
      const timer = setTimeout(() => {
        onLevelComplete({ moves: movesRef.current });
      }, 500); 
      return () => clearTimeout(timer);
    }
  }, [intersectedEdges, nodes.length, draggedNodeId, onLevelComplete, isSolving]);

  const handlePointerDown = (e: React.PointerEvent, nodeId: string) => {
    if (isSolving) return;
    e.preventDefault();
    e.stopPropagation();
    
    if (typeof window !== 'undefined' && window.navigator && window.navigator.vibrate) {
        try { window.navigator.vibrate(10); } catch (e) { /* ignore */ }
    }
    
    (e.target as Element).setPointerCapture(e.pointerId);
    setDraggedNodeId(nodeId);
  };

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!draggedNodeId || !svgRef.current) return;
    e.preventDefault();

    const { x, y } = getEventPoint(e, svgRef.current);

    setNodes(prev => prev.map(n => {
      if (n.id === draggedNodeId) {
        const margin = 20;
        const width = 400;
        const height = 400;
        const clampedX = Math.max(margin, Math.min(width - margin, x));
        const clampedY = Math.max(margin, Math.min(height - margin, y));
        return { ...n, x: clampedX, y: clampedY };
      }
      return n;
    }));
  }, [draggedNodeId]);

  const handlePointerUp = (e: React.PointerEvent) => {
     if (draggedNodeId) {
         // Increment moves when dropping a node
         movesRef.current += 1;
         
         (e.target as Element).releasePointerCapture(e.pointerId);
         setDraggedNodeId(null);
     }
  };

  const activeSolverNodeId = isSolving && nodes[solvingIndexRef.current] 
      ? nodes[solvingIndexRef.current].id 
      : hintTargetId;

  return (
    <div className="w-full h-full flex items-center justify-center p-4">
      <svg
        ref={svgRef}
        viewBox="0 0 400 400"
        className="w-full max-w-[500px] aspect-square select-none touch-none"
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp} 
      >
        {levelData.edges.map(([id1, id2]) => {
          const n1 = nodes.find(n => n.id === id1);
          const n2 = nodes.find(n => n.id === id2);
          if (!n1 || !n2) return null;

          const edgeId = `${id1}-${id2}`;
          const reverseEdgeId = `${id2}-${id1}`;
          const isCrossed = intersectedEdges.has(edgeId) || intersectedEdges.has(reverseEdgeId);

          return (
            <line
              key={edgeId}
              x1={n1.x}
              y1={n1.y}
              x2={n2.x}
              y2={n2.y}
              stroke={isCrossed ? COLORS.lineCrossed : COLORS.lineSafe}
              strokeWidth="4"
              strokeLinecap="round"
              className="transition-colors duration-200"
            />
          );
        })}

        {nodes.map((node) => (
          <g
            key={node.id}
            transform={`translate(${node.x}, ${node.y})`}
            onPointerDown={(e) => handlePointerDown(e, node.id)}
            style={{ cursor: isSolving ? 'default' : 'grab' }}
          >
            {activeSolverNodeId === node.id && (
               <>
                 <circle r="25" className="animate-ping origin-center" fill="none" stroke={COLORS.star} strokeWidth="1" opacity="0.5" />
                 <circle r="18" fill="none" stroke={COLORS.star} strokeWidth="2" strokeDasharray="4 2" className="animate-spin-slow" />
               </>
            )}
            <circle r="30" fill="transparent" />
            <circle 
              r="14" 
              fill={COLORS.nodeActive} 
              opacity={draggedNodeId === node.id ? 0.5 : 0}
              className="transition-opacity"
            />
            <circle
              r="10"
              fill={activeSolverNodeId === node.id ? COLORS.star : COLORS.node}
              stroke={COLORS.background}
              strokeWidth="2"
              className="drop-shadow-lg transition-colors duration-300"
            />
            <circle r="4" fill="white" opacity="0.3" cx="-3" cy="-3" />
          </g>
        ))}
      </svg>
    </div>
  );
};

export default GameCanvas;
