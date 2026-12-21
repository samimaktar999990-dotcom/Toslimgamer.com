import React, { useRef, useEffect, useCallback } from 'react';
import { CONFIG, GameModeId, ITEM_COLORS } from '../config';
import { isTubeComplete } from '../game/logic';

interface GameBoardCanvasProps {
  mode: GameModeId;
  skinId: string;
  tubes: number[][];
  hiddenMask?: boolean[][];
  selectedTube: number | null;
  animatingMove: {
    from: number;
    to: number;
    color: number;
    count: number;
    startTime: number;
    duration: number;
  } | null;
  shakingTube: number | null;
  hintMove: { from: number; to: number } | null;
  completedTubes: Set<number>;
  colorBlind: boolean;
  onTubeTap: (index: number) => void;
}

interface TubeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
  index: number;
}

// Particle effect for tube completion
interface SparkleParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  rot: number;
}

export const GameBoardCanvas: React.FC<GameBoardCanvasProps> = ({
  mode,
  skinId,
  tubes,
  hiddenMask,
  selectedTube,
  animatingMove,
  shakingTube,
  hintMove,
  completedTubes,
  colorBlind,
  onTubeTap,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const boundsRef = useRef<TubeBounds[]>([]);
  const sparklesRef = useRef<SparkleParticle[]>([]);
  const prevCompletedCountRef = useRef<number>(0);
  const reqIdRef = useRef<number>(0);
  const shakeStartRef = useRef<number>(0);

  // Trigger sparkles when a tube becomes newly completed
  useEffect(() => {
    if (completedTubes.size > prevCompletedCountRef.current) {
      completedTubes.forEach((tubeIdx) => {
        const bound = boundsRef.current[tubeIdx];
        if (bound) {
          for (let p = 0; p < 24; p++) {
            const angle = Math.random() * Math.PI * 2;
            const speed = 1.5 + Math.random() * 4.5;
            sparklesRef.current.push({
              x: bound.x + bound.width / 2,
              y: bound.y + 20,
              vx: Math.cos(angle) * speed,
              vy: Math.sin(angle) * speed - 2.5,
              size: 3 + Math.random() * 4,
              color: '#FFD60A',
              alpha: 1,
              rot: Math.random() * Math.PI,
            });
          }
        }
      });
    }
    prevCompletedCountRef.current = completedTubes.size;
  }, [completedTubes]);

  // Handle pointer down on canvas
  const handlePointerDown = useCallback(
    (e: React.PointerEvent<HTMLCanvasElement>) => {
      const canvas = canvasRef.current;
      if (!canvas) return;

      const rect = canvas.getBoundingClientRect();
      const clickX = e.clientX - rect.left;
      const clickY = e.clientY - rect.top;

      // Expand hit test area slightly for easy thumb targeting
      for (const b of boundsRef.current) {
        const hitPadding = 12;
        if (
          clickX >= b.x - hitPadding &&
          clickX <= b.x + b.width + hitPadding &&
          clickY >= b.y - 40 &&
          clickY <= b.y + b.height + hitPadding
        ) {
          onTubeTap(b.index);
          return;
        }
      }
    },
    [onTubeTap]
  );

  // Render loop
  useEffect(() => {
    let active = true;

    const render = (time: number) => {
      if (!active) return;
      const canvas = canvasRef.current;
      const container = containerRef.current;
      if (!canvas || !container) {
        reqIdRef.current = requestAnimationFrame(render);
        return;
      }

      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2.5);

      if (canvas.width !== Math.floor(rect.width * dpr) || canvas.height !== Math.floor(rect.height * dpr)) {
        canvas.width = Math.floor(rect.width * dpr);
        canvas.height = Math.floor(rect.height * dpr);
      }

      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.save();
      ctx.scale(dpr, dpr);

      const width = rect.width;
      const height = rect.height;

      ctx.clearRect(0, 0, width, height);

      // Layout calculations
      const tubeCount = tubes.length;
      let rows = 1;
      let colsPerRow = [tubeCount];

      if (tubeCount > 6) {
        rows = 2;
        const topRow = Math.ceil(tubeCount / 2);
        const botRow = tubeCount - topRow;
        colsPerRow = [topRow, botRow];
      }

      // Calculate tube width and height proportionally
      const maxCols = Math.max(...colsPerRow);
      const horizontalPadding = 16;
      const availableW = width - horizontalPadding * 2;
      const gapX = Math.min(availableW / (maxCols * 4.5), 18);
      let tubeWidth = Math.min((availableW - (maxCols - 1) * gapX) / maxCols, 72);
      if (tubeWidth < 38) tubeWidth = 38;

      // Tube height aspect ratio roughly 3.4x width
      let tubeHeight = Math.min(tubeWidth * 3.3, (height - (rows === 2 ? 80 : 40)) / (rows === 2 ? 2.4 : 1.35));
      // Re-scale tubeWidth if height forced down
      tubeWidth = Math.min(tubeWidth, tubeHeight / 3.1);

      const bounds: TubeBounds[] = [];
      const totalBoardHeight = rows * tubeHeight + (rows - 1) * 44;
      const startY = Math.max(30, (height - totalBoardHeight) / 2 - 10);

      let currentTubeIdx = 0;
      for (let r = 0; r < rows; r++) {
        const count = colsPerRow[r];
        const rowWidth = count * tubeWidth + (count - 1) * gapX;
        const startX = (width - rowWidth) / 2;
        const y = startY + r * (tubeHeight + 44);

        for (let c = 0; c < count; c++) {
          const x = startX + c * (tubeWidth + gapX);
          bounds.push({
            x,
            y,
            width: tubeWidth,
            height: tubeHeight,
            index: currentTubeIdx,
          });
          currentTubeIdx++;
        }
      }
      boundsRef.current = bounds;

      // Draw Hint indicator if active
      if (hintMove) {
        const srcB = bounds[hintMove.from];
        const dstB = bounds[hintMove.to];
        if (srcB && dstB) {
          drawHintArrow(ctx, srcB, dstB, time);
        }
      }

      // Track active flight animation
      let flightBall: {
        x: number;
        y: number;
        color: number;
        radius: number;
        symbol: string;
      } | null = null;

      let liquidStream: {
        fromX: number;
        fromY: number;
        toX: number;
        toY: number;
        color: number;
        progress: number;
      } | null = null;

      if (animatingMove) {
        const elapsed = time - animatingMove.startTime;
        const prog = Math.min(Math.max(elapsed / animatingMove.duration, 0), 1);
        const fromB = bounds[animatingMove.from];
        const toB = bounds[animatingMove.to];

        if (fromB && toB) {
          if (mode === 'water') {
            // Liquid pour stream
            liquidStream = {
              fromX: fromB.x + fromB.width / 2,
              fromY: fromB.y - 10,
              toX: toB.x + toB.width / 2,
              toY: toB.y + 15,
              color: animatingMove.color,
              progress: prog,
            };
          } else {
            // Ball Flight Arc
            // P0: lifted above source tube
            const startX = fromB.x + fromB.width / 2;
            const startY = fromB.y - 32;
            // P2: top entry of target tube
            const targetX = toB.x + toB.width / 2;
            const targetY = toB.y - 20;
            // Control point: higher arc peak
            const cpX = (startX + targetX) / 2;
            const cpY = Math.min(startY, targetY) - 50;

            const t = prog;
            const curX = (1 - t) * (1 - t) * startX + 2 * (1 - t) * t * cpX + t * t * targetX;
            const curY = (1 - t) * (1 - t) * startY + 2 * (1 - t) * t * cpY + t * t * targetY;

            flightBall = {
              x: curX,
              y: curY,
              color: animatingMove.color,
              radius: tubeWidth * 0.4,
              symbol: CONFIG.COLOR_SYMBOLS[animatingMove.color] || 'circle',
            };
          }
        }
      }

      // Draw all tubes
      bounds.forEach((b) => {
        const isSelected = selectedTube === b.index;
        const isShaking = shakingTube === b.index;
        let shakeOffset = 0;
        if (isShaking) {
          const shakeT = (time - shakeStartRef.current) / 1000;
          shakeOffset = Math.sin(shakeT * 40) * 6 * Math.exp(-shakeT * 6);
        }

        const isComplete = completedTubes.has(b.index) || isTubeComplete(tubes[b.index] || []);
        const tubeItems = tubes[b.index] || [];
        const mask = hiddenMask ? hiddenMask[b.index] : undefined;

        // Draw tube container back
        ctx.save();
        ctx.translate(b.x + shakeOffset, b.y);

        // Water sort tilt if pouring
        if (mode === 'water' && animatingMove && animatingMove.from === b.index) {
          const toB = bounds[animatingMove.to];
          const dir = toB && toB.x < b.x ? -1 : 1;
          const tiltProg = Math.sin(Math.min((time - animatingMove.startTime) / animatingMove.duration, 1) * Math.PI);
          ctx.translate(b.width / 2, -15);
          ctx.rotate((tiltProg * 0.65 * dir));
          ctx.translate(-b.width / 2, 15);
        }

        drawTubeContainer(ctx, skinId, b.width, b.height, isSelected, isComplete, time);

        // Draw items inside tube
        if (mode === 'water') {
          drawWaterLiquid(
            ctx,
            skinId,
            b.width,
            b.height,
            tubeItems,
            isComplete,
            time,
            colorBlind
          );
        } else {
          drawBallItems(
            ctx,
            mode,
            skinId,
            b.width,
            b.height,
            tubeItems,
            mask,
            isSelected,
            colorBlind,
            time
          );
        }

        // Draw tube glass front reflection and rim
        drawTubeGlassOverlay(ctx, skinId, b.width, b.height, isComplete);

        ctx.restore();
      });

      // Draw flying ball in front of tubes
      if (flightBall) {
        drawSingleItem(
          ctx,
          mode,
          skinId,
          flightBall.x,
          flightBall.y,
          flightBall.radius,
          flightBall.color,
          false,
          colorBlind,
          flightBall.symbol,
          time
        );
      }

      // Draw liquid stream
      if (liquidStream) {
        drawLiquidStreamArc(ctx, skinId, liquidStream, time);
      }

      // Update and draw sparkles
      drawSparkles(ctx, sparklesRef.current);

      ctx.restore();
      reqIdRef.current = requestAnimationFrame(render);
    };

    reqIdRef.current = requestAnimationFrame(render);
    return () => {
      active = false;
      cancelAnimationFrame(reqIdRef.current);
    };
  }, [
    mode,
    skinId,
    tubes,
    hiddenMask,
    selectedTube,
    animatingMove,
    shakingTube,
    hintMove,
    completedTubes,
    colorBlind,
  ]);

  useEffect(() => {
    if (shakingTube !== null) {
      shakeStartRef.current = performance.now();
    }
  }, [shakingTube]);

  return (
    <div ref={containerRef} className="relative w-full h-full flex items-center justify-center select-none touch-none">
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        className="block touch-none select-none cursor-pointer"
        style={{ width: '100%', height: '100%' }}
      />
    </div>
  );
};

// --- DRAWING HELPERS ---

function drawTubeContainer(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  w: number,
  h: number,
  isSelected: boolean,
  isComplete: boolean,
  time: number
) {
  const r = w / 2;
  const mouthW = w * 1.12;
  const mouthH = 9;
  const mouthX = (w - mouthW) / 2;

  // Selected tube highlight glow
  if (isSelected) {
    ctx.save();
    ctx.shadowColor = '#FFD60A';
    ctx.shadowBlur = 14;
    ctx.strokeStyle = 'rgba(255, 214, 10, 0.7)';
    ctx.lineWidth = 2.5;
    drawTubePath(ctx, w, h, r);
    ctx.stroke();
    ctx.restore();
  }

  // Back wall fill based on skin
  ctx.save();
  if (skinId === 'arcade_neon') {
    ctx.fillStyle = 'rgba(255, 59, 92, 0.08)';
    ctx.strokeStyle = '#FF3B5C';
    ctx.lineWidth = 2;
  } else if (skinId === 'gold_rush') {
    ctx.fillStyle = 'rgba(255, 214, 10, 0.07)';
    ctx.strokeStyle = '#E5A910';
    ctx.lineWidth = 2;
  } else if (skinId === 'neon_lab') {
    ctx.fillStyle = 'rgba(34, 211, 238, 0.08)';
    ctx.strokeStyle = '#22D3EE';
    ctx.lineWidth = 1.8;
  } else if (skinId === 'royal_gems') {
    ctx.fillStyle = 'rgba(168, 85, 247, 0.09)';
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 1.8;
  } else {
    // Default glossy glass tube
    ctx.fillStyle = 'rgba(255, 255, 255, 0.07)';
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
  }

  drawTubePath(ctx, w, h, r);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Glass tube lip rim
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(mouthX, -4, mouthW, mouthH, 4);
  if (skinId === 'gold_rush') {
    ctx.fillStyle = '#FFD60A';
  } else if (skinId === 'arcade_neon') {
    ctx.fillStyle = '#00F0FF';
  } else {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
  }
  ctx.fill();
  ctx.restore();

  // If completed, draw cap/cork on top
  if (isComplete) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(w * 0.1, -14, w * 0.8, 12, [5, 5, 2, 2]);
    ctx.fillStyle = skinId === 'candy_pop' ? '#FF8A00' : '#D97706';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Star badge on cap
    ctx.fillStyle = '#FFF';
    ctx.font = 'bold 8px system-ui';
    ctx.textAlign = 'center';
    ctx.fillText('★', w / 2, -5);
    ctx.restore();
  }
}

function drawTubePath(ctx: CanvasRenderingContext2D, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(0, h - r);
  ctx.arc(r, h - r, r, Math.PI, 0, true);
  ctx.lineTo(w, 0);
}

function drawTubeGlassOverlay(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  w: number,
  h: number,
  isComplete: boolean
) {
  // Specular reflection stripe along the left side
  ctx.save();
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0.22)');
  grad.addColorStop(0.12, 'rgba(255, 255, 255, 0.08)');
  grad.addColorStop(0.3, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.85, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0.15)');

  ctx.fillStyle = grad;
  drawTubePath(ctx, w, h, w / 2);
  ctx.fill();
  ctx.restore();
}

function drawBallItems(
  ctx: CanvasRenderingContext2D,
  mode: GameModeId,
  skinId: string,
  w: number,
  h: number,
  items: number[],
  mask: boolean[] | undefined,
  isSelected: boolean,
  colorBlind: boolean,
  time: number
) {
  const capacity = CONFIG.TUBE_CAPACITY;
  const radius = w * 0.42;
  const bottomCenterY = h - w / 2;
  const slotSpacing = (bottomCenterY - radius - 10) / (capacity - 1);

  items.forEach((colorIdx, idx) => {
    // If selected tube and this is the top ball, lift it above tube
    const isTop = idx === items.length - 1;
    let y = bottomCenterY - idx * slotSpacing;
    if (isSelected && isTop) {
      y = -radius - 8; // Float above mouth
    }

    const isHidden = mask ? mask[idx] : false;
    const symbol = CONFIG.COLOR_SYMBOLS[colorIdx] || 'circle';

    drawSingleItem(ctx, mode, skinId, w / 2, y, radius, colorIdx, isHidden, colorBlind, symbol, time);
  });
}

function drawSingleItem(
  ctx: CanvasRenderingContext2D,
  mode: GameModeId,
  skinId: string,
  cx: number,
  cy: number,
  radius: number,
  colorIdx: number,
  isHidden: boolean,
  colorBlind: boolean,
  symbol: string,
  time: number
) {
  const baseColor = ITEM_COLORS[colorIdx] || '#FF3B5C';

  ctx.save();

  // If hidden (Mystery Sort "?" item)
  if (isHidden) {
    // Dark mystery sphere with pulsing question mark
    const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    grad.addColorStop(0, '#3A4268');
    grad.addColorStop(0.7, '#1C223B');
    grad.addColorStop(1, '#0C1022');

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Question mark
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `bold ${Math.floor(radius * 1.05)}px system-ui`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('?', cx, cy + 1);

    ctx.restore();
    return;
  }

  // Skin-specific rendering
  if (skinId === 'candy_pop') {
    // Candy ball with swirl stripes
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.fill();

    // White swirl arcs
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.lineWidth = radius * 0.28;
    ctx.beginPath();
    ctx.arc(cx - radius * 0.4, cy, radius * 0.8, -0.6, 0.8);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + radius * 0.4, cy, radius * 0.8, Math.PI - 0.8, Math.PI + 0.6);
    ctx.stroke();
    ctx.restore();

    // Gloss shine
    ctx.beginPath();
    ctx.arc(cx - radius * 0.35, cy - radius * 0.35, radius * 0.25, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.fill();
  } else if (skinId === 'royal_gems') {
    // Cut faceted gemstone
    const sides = 8;
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s * Math.PI * 2) / sides + Math.PI / 8;
      const gx = cx + Math.cos(a) * radius;
      const gy = cy + Math.sin(a) * radius;
      if (s === 0) ctx.moveTo(gx, gy);
      else ctx.lineTo(gx, gy);
    }
    ctx.closePath();
    ctx.fillStyle = baseColor;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Inner facets
    ctx.beginPath();
    for (let s = 0; s < sides; s++) {
      const a = (s * Math.PI * 2) / sides + Math.PI / 8;
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();

    // Sparkle highlight
    ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.beginPath();
    ctx.arc(cx - radius * 0.25, cy - radius * 0.25, radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
  } else if (skinId === 'galaxy_orbs') {
    // Planet orb with cosmic glow & planetary ring
    const grad = ctx.createRadialGradient(cx - radius * 0.3, cy - radius * 0.3, radius * 0.1, cx, cy, radius);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.3, baseColor);
    grad.addColorStop(1, '#050714');

    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Angled planet ring
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.4);
    ctx.beginPath();
    ctx.ellipse(0, 0, radius * 1.35, radius * 0.38, 0, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();
  } else if (skinId === 'gold_rush') {
    // Coin with gold rim and jewel core
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = '#E5A910';
    ctx.fill();
    ctx.strokeStyle = '#FFE066';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Colored center gem
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.65, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.fill();

    // Specular
    ctx.beginPath();
    ctx.arc(cx - radius * 0.25, cy - radius * 0.25, radius * 0.15, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    ctx.fill();
  } else if (skinId === 'arcade_neon') {
    // Neon synthwave glowing ball
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = baseColor;
    ctx.shadowColor = baseColor;
    ctx.shadowBlur = 10;
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  } else {
    // Default Glossy Marble (Skin A): 3D marble with highlight and soft shadow
    const grad = ctx.createRadialGradient(cx - radius * 0.35, cy - radius * 0.35, radius * 0.1, cx, cy, radius);
    grad.addColorStop(0, '#FFFFFF');
    grad.addColorStop(0.2, baseColor);
    grad.addColorStop(0.85, baseColor);
    grad.addColorStop(1, '#080808');

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Specular top reflection
    ctx.beginPath();
    ctx.arc(cx - radius * 0.3, cy - radius * 0.3, radius * 0.22, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.7)';
    ctx.fill();
  }

  // Draw Color-Blind accessibility symbol if enabled
  if (colorBlind) {
    drawSymbolGlyph(ctx, cx, cy, radius * 0.45, symbol);
  }

  ctx.restore();
}

function drawSymbolGlyph(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  symbol: string
) {
  ctx.save();
  ctx.strokeStyle = '#FFFFFF';
  ctx.fillStyle = '#FFFFFF';
  ctx.lineWidth = 2;
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 4;

  ctx.beginPath();
  switch (symbol) {
    case 'circle':
      ctx.arc(cx, cy, size * 0.65, 0, Math.PI * 2);
      ctx.stroke();
      break;
    case 'cross':
      ctx.moveTo(cx - size * 0.6, cy - size * 0.6);
      ctx.lineTo(cx + size * 0.6, cy + size * 0.6);
      ctx.moveTo(cx + size * 0.6, cy - size * 0.6);
      ctx.lineTo(cx - size * 0.6, cy + size * 0.6);
      ctx.stroke();
      break;
    case 'triangle':
      ctx.moveTo(cx, cy - size * 0.7);
      ctx.lineTo(cx + size * 0.7, cy + size * 0.6);
      ctx.lineTo(cx - size * 0.7, cy + size * 0.6);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'square':
      ctx.strokeRect(cx - size * 0.55, cy - size * 0.55, size * 1.1, size * 1.1);
      break;
    case 'diamond':
      ctx.moveTo(cx, cy - size * 0.75);
      ctx.lineTo(cx + size * 0.65, cy);
      ctx.lineTo(cx, cy + size * 0.75);
      ctx.lineTo(cx - size * 0.65, cy);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'star':
      for (let i = 0; i < 5; i++) {
        const outerA = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const innerA = outerA + Math.PI / 5;
        const ox = cx + Math.cos(outerA) * size * 0.75;
        const oy = cy + Math.sin(outerA) * size * 0.75;
        const ix = cx + Math.cos(innerA) * size * 0.35;
        const iy = cy + Math.sin(innerA) * size * 0.35;
        if (i === 0) ctx.moveTo(ox, oy);
        else ctx.lineTo(ox, oy);
        ctx.lineTo(ix, iy);
      }
      ctx.closePath();
      ctx.stroke();
      break;
    case 'heart':
      ctx.arc(cx - size * 0.3, cy - size * 0.2, size * 0.3, Math.PI, 0);
      ctx.arc(cx + size * 0.3, cy - size * 0.2, size * 0.3, Math.PI, 0);
      ctx.lineTo(cx, cy + size * 0.65);
      ctx.closePath();
      ctx.stroke();
      break;
    case 'moon':
      ctx.arc(cx, cy, size * 0.65, 0.5, Math.PI * 1.5);
      ctx.arc(cx + size * 0.25, cy, size * 0.5, Math.PI * 1.5, 0.5, true);
      ctx.closePath();
      ctx.stroke();
      break;
    default:
      // Plus sign
      ctx.moveTo(cx, cy - size * 0.65);
      ctx.lineTo(cx, cy + size * 0.65);
      ctx.moveTo(cx - size * 0.65, cy);
      ctx.lineTo(cx + size * 0.65, cy);
      ctx.stroke();
      break;
  }
  ctx.restore();
}

function drawWaterLiquid(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  w: number,
  h: number,
  items: number[],
  isComplete: boolean,
  time: number,
  colorBlind: boolean
) {
  if (items.length === 0) return;

  const capacity = CONFIG.TUBE_CAPACITY;
  const bottomR = w / 2;
  const layerHeight = (h - bottomR - 10) / capacity;
  const liquidBottomY = h - bottomR;

  ctx.save();
  // Clip to tube interior
  drawTubePath(ctx, w, h, bottomR);
  ctx.clip();

  // Draw layers from bottom to top
  items.forEach((colorIdx, idx) => {
    const baseColor = ITEM_COLORS[colorIdx] || '#22D3EE';
    const isTop = idx === items.length - 1;
    const layerBottomY = liquidBottomY - idx * layerHeight;
    const layerTopY = layerBottomY - layerHeight;

    ctx.fillStyle = baseColor;
    ctx.beginPath();

    if (isTop) {
      // Wavy wobbling liquid surface
      const waveAmp = 2.5;
      const waveFreq = 0.05;
      const phase = time * 0.006;

      ctx.moveTo(0, layerBottomY + bottomR);
      ctx.lineTo(0, layerTopY);

      for (let x = 0; x <= w; x += 3) {
        const wy = layerTopY + Math.sin(x * waveFreq + phase) * waveAmp;
        ctx.lineTo(x, wy);
      }

      ctx.lineTo(w, layerBottomY + bottomR);
      ctx.closePath();
      ctx.fill();
    } else {
      ctx.fillRect(0, layerTopY, w, layerHeight + 1);
    }

    // Rising bubbles in Neon Lab skin
    if (skinId === 'neon_lab') {
      const bubbleSeed = idx * 100 + Math.floor(time / 60);
      const bx = ((bubbleSeed * 37) % Math.floor(w * 0.7)) + w * 0.15;
      const by = layerBottomY - ((time * 0.04 + idx * 25) % layerHeight);
      ctx.beginPath();
      ctx.arc(bx, by, 1.8, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.fill();
    }

    // Draw symbol indicator if color-blind
    if (colorBlind) {
      const symbol = CONFIG.COLOR_SYMBOLS[colorIdx] || 'circle';
      drawSymbolGlyph(ctx, w / 2, layerBottomY - layerHeight / 2, layerHeight * 0.35, symbol);
    }
  });

  ctx.restore();
}

function drawLiquidStreamArc(
  ctx: CanvasRenderingContext2D,
  skinId: string,
  stream: {
    fromX: number;
    fromY: number;
    toX: number;
    toY: number;
    color: number;
    progress: number;
  },
  time: number
) {
  const baseColor = ITEM_COLORS[stream.color] || '#22D3EE';
  const midX = (stream.fromX + stream.toX) / 2;
  const midY = Math.min(stream.fromY, stream.toY) - 30;

  ctx.save();
  ctx.strokeStyle = baseColor;
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(stream.fromX, stream.fromY);
  ctx.quadraticCurveTo(midX, midY, stream.toX, stream.toY);
  ctx.stroke();

  // Water shine stream core
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.7)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(stream.fromX, stream.fromY);
  ctx.quadraticCurveTo(midX, midY, stream.toX, stream.toY);
  ctx.stroke();
  ctx.restore();
}

function drawHintArrow(
  ctx: CanvasRenderingContext2D,
  src: TubeBounds,
  dst: TubeBounds,
  time: number
) {
  const pulse = 1 + Math.sin(time * 0.008) * 0.15;
  const startX = src.x + src.width / 2;
  const startY = src.y - 25;
  const endX = dst.x + dst.width / 2;
  const endY = dst.y - 25;
  const midX = (startX + endX) / 2;
  const midY = Math.min(startY, endY) - 45 * pulse;

  ctx.save();
  ctx.strokeStyle = '#FFD60A';
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 4]);
  ctx.shadowColor = '#FFD60A';
  ctx.shadowBlur = 10;

  ctx.beginPath();
  ctx.moveTo(startX, startY);
  ctx.quadraticCurveTo(midX, midY, endX, endY);
  ctx.stroke();

  // Arrow head at target
  const angle = Math.atan2(endY - midY, endX - midX);
  ctx.setLineDash([]);
  ctx.fillStyle = '#FFD60A';
  ctx.beginPath();
  ctx.moveTo(endX, endY);
  ctx.lineTo(endX - 14 * Math.cos(angle - Math.PI / 6), endY - 14 * Math.sin(angle - Math.PI / 6));
  ctx.lineTo(endX - 14 * Math.cos(angle + Math.PI / 6), endY - 14 * Math.sin(angle + Math.PI / 6));
  ctx.closePath();
  ctx.fill();

  ctx.restore();
}

function drawSparkles(ctx: CanvasRenderingContext2D, sparkles: SparkleParticle[]) {
  for (let i = sparkles.length - 1; i >= 0; i--) {
    const s = sparkles[i];
    s.x += s.vx;
    s.y += s.vy;
    s.vy += 0.15; // gravity
    s.alpha -= 0.025;
    s.rot += 0.1;

    if (s.alpha <= 0) {
      sparkles.splice(i, 1);
      continue;
    }

    ctx.save();
    ctx.translate(s.x, s.y);
    ctx.rotate(s.rot);
    ctx.fillStyle = s.color;
    ctx.globalAlpha = s.alpha;

    // 4-point star sparkle
    ctx.beginPath();
    ctx.moveTo(0, -s.size);
    ctx.lineTo(s.size * 0.3, 0);
    ctx.lineTo(s.size, 0);
    ctx.lineTo(s.size * 0.3, s.size * 0.3);
    ctx.lineTo(0, s.size);
    ctx.lineTo(-s.size * 0.3, s.size * 0.3);
    ctx.lineTo(-s.size, 0);
    ctx.lineTo(-s.size * 0.3, 0);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  }
}
