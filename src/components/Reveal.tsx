import { useState, type ReactNode } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useTranslation } from 'react-i18next';

export type RevealDirection = 'left' | 'right' | 'start' | 'end' | 'up';

interface RevealProps {
  children: ReactNode;
  className?: string;
  delay?: number;
  direction?: RevealDirection;
  distance?: number;
  amount?: number;
  scale?: number;
}

const EASE_EXPO_OUT: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function Reveal({
  children,
  className,
  delay = 0,
  direction = 'up',
  distance,
  amount = 0.14,
  scale,
}: RevealProps) {
  const prefersReducedMotion = useReducedMotion();
  const { i18n } = useTranslation();
  const isRtl = (i18n.resolvedLanguage || 'ar') === 'ar';

  if (prefersReducedMotion) {
    return <div className={className}>{children}</div>;
  }

  const dist = distance ?? (direction === 'up' ? 24 : 46);
  const initialScale = scale ?? (direction === 'up' ? 0.98 : 0.97);

  let x = 0;
  let y = 0;

  switch (direction) {
    case 'left':
      x = -dist;
      break;
    case 'right':
      x = dist;
      break;
    case 'start':
      x = isRtl ? dist : -dist;
      break;
    case 'end':
      x = isRtl ? -dist : dist;
      break;
    case 'up':
    default:
      y = dist;
      break;
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, x, y, scale: initialScale }}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.64, delay, ease: EASE_EXPO_OUT }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Determines horizontal reveal direction for grid items at the current viewport width:
 * - Mobile (1 col): alternates left and right item by item
 * - Tablet/Desktop (2 cols): left column from left, right column from right
 * - Desktop (3 cols): outer columns enter from their outer edges, middle column alternates left/right
 */
export function useGridItemReveal(maxCols: 2 | 3) {
  const [cols] = useState<1 | 2 | 3>(() => {
    if (typeof window === 'undefined') return maxCols;
    const w = window.innerWidth;
    if (w >= 1024) return maxCols;
    if (w >= 768) return 2;
    return 1;
  });

  return (index: number): { direction: RevealDirection; delay: number } => {
    if (cols === 1) {
      return {
        direction: index % 2 === 0 ? 'left' : 'right',
        delay: 0.04,
      };
    }

    if (cols === 2) {
      const col = index % 2;
      return {
        direction: col === 0 ? 'start' : 'end',
        delay: col * 0.09,
      };
    }

    // 3 columns on desktop
    const col = index % 3;
    const row = Math.floor(index / 3);
    if (col === 0) {
      return { direction: 'start', delay: 0 };
    }
    if (col === 2) {
      return { direction: 'end', delay: 0.14 };
    }
    return {
      direction: row % 2 === 0 ? 'left' : 'right',
      delay: 0.07,
    };
  };
}
