'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';

export interface ScratchCardCanvasProps {
  /** Rendered underneath the scratch surface — only visible once enough has been scratched away. */
  children: ReactNode;
  /** Called exactly once, the moment enough of the surface has been scratched away. */
  onRevealed: () => void;
  /** Disables scratching entirely — e.g. while a claim request is in flight. */
  disabled?: boolean;
}

const REVEAL_THRESHOLD_PERCENT = 45;
const BRUSH_RADIUS = 24;
const PIXEL_SAMPLE_STRIDE = 8;

export function ScratchCardCanvas({ children, onRevealed, disabled = false }: ScratchCardCanvasProps): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const isPointerDownRef = useRef(false);
  const hasRevealedRef = useRef(false);
  const [isRevealed, setIsRevealed] = useState(false);

  const drawSurface = useCallback((canvas: HTMLCanvasElement) => {
    const context = canvas.getContext('2d');
    if (!context) {
      return;
    }

    context.globalCompositeOperation = 'source-over';

    const gradient = context.createLinearGradient(0, 0, canvas.width, canvas.height);
    gradient.addColorStop(0, '#9B85FF');
    gradient.addColorStop(1, '#6C4FF6');
    context.fillStyle = gradient;
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = 'rgba(255, 255, 255, 0.9)';
    context.font = 'bold 16px sans-serif';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText('Scratch to reveal! 🎉', canvas.width / 2, canvas.height / 2);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) {
      return undefined;
    }

    const resize = (): void => {
      const rect = container.getBoundingClientRect();
      canvas.width = rect.width;
      canvas.height = rect.height;
      drawSurface(canvas);
    };

    resize();

    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, [drawSurface]);

  const computeScratchedPercent = useCallback((canvas: HTMLCanvasElement): number => {
    const context = canvas.getContext('2d');
    if (!context || canvas.width === 0 || canvas.height === 0) {
      return 0;
    }

    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    const totalPixels = data.length / 4;
    const sampledPixels = Math.ceil(totalPixels / PIXEL_SAMPLE_STRIDE);
    let transparentPixels = 0;

    for (let i = 3; i < data.length; i += 4 * PIXEL_SAMPLE_STRIDE) {
      if (data[i] === 0) {
        transparentPixels += 1;
      }
    }

    return sampledPixels > 0 ? (transparentPixels / sampledPixels) * 100 : 0;
  }, []);

  const eraseAt = useCallback(
    (clientX: number, clientY: number) => {
      const canvas = canvasRef.current;
      if (!canvas || disabled || hasRevealedRef.current) {
        return;
      }

      const rect = canvas.getBoundingClientRect();
      const x = clientX - rect.left;
      const y = clientY - rect.top;

      const context = canvas.getContext('2d');
      if (!context) {
        return;
      }

      context.globalCompositeOperation = 'destination-out';
      context.beginPath();
      context.arc(x, y, BRUSH_RADIUS, 0, Math.PI * 2);
      context.fill();

      const percent = computeScratchedPercent(canvas);
      if (percent >= REVEAL_THRESHOLD_PERCENT && !hasRevealedRef.current) {
        hasRevealedRef.current = true;
        setIsRevealed(true);
        onRevealed();
      }
    },
    [computeScratchedPercent, disabled, onRevealed],
  );

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (disabled) {
      return;
    }
    isPointerDownRef.current = true;
    eraseAt(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>): void => {
    if (!isPointerDownRef.current) {
      return;
    }
    eraseAt(event.clientX, event.clientY);
  };

  const handlePointerUp = (): void => {
    isPointerDownRef.current = false;
  };

  return (
    <div ref={containerRef} className="relative h-40 w-full overflow-hidden rounded-2xl shadow-card">
      <div className="absolute inset-0 flex items-center justify-center px-4 text-center">{children}</div>
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
        className={
          isRevealed
            ? 'pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500'
            : 'absolute inset-0 cursor-pointer touch-none'
        }
        aria-label="Scratch card. Drag across the surface to reveal your reward."
        role="img"
      />
    </div>
  );
}
