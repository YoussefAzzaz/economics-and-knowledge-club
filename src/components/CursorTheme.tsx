import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

export function CursorTheme() {
  const prefersReducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);

  const mouseX = useMotionValue(-100);
  const mouseY = useMotionValue(-100);
  const opacity = useMotionValue(0);

  const dotX = useSpring(mouseX, { stiffness: 520, damping: 34, mass: 0.35 });
  const dotY = useSpring(mouseY, { stiffness: 520, damping: 34, mass: 0.35 });

  useEffect(() => {
    if (prefersReducedMotion || typeof window === 'undefined') {
      setEnabled(false);
      return;
    }

    const media = window.matchMedia('(hover: hover) and (pointer: fine)');
    const syncMedia = () => setEnabled(media.matches);
    syncMedia();
    media.addEventListener('change', syncMedia);
    return () => media.removeEventListener('change', syncMedia);
  }, [prefersReducedMotion]);

  useEffect(() => {
    if (!enabled) return;

    const handleMove = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (!target || target.tagName === 'IFRAME') {
        opacity.set(0);
        return;
      }

      mouseX.set(event.clientX);
      mouseY.set(event.clientY);
      opacity.set(1);
    };

    const handleLeave = () => opacity.set(0);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
    };
  }, [enabled, mouseX, mouseY, opacity]);

  if (!enabled) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      <motion.div
        style={{
          x: dotX,
          y: dotY,
          opacity,
          translateX: '-50%',
          translateY: '-50%',
        }}
        className="h-3 w-3 rounded-full bg-accent/85 ring-2 ring-white/80 shadow-[0_2px_8px_rgba(12,49,101,0.22)]"
      />
    </div>
  );
}
