import { useEffect, useState } from 'react';
import { motion, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';

export function CursorTheme() {
  const prefersReducedMotion = useReducedMotion();
  const [enabled, setEnabled] = useState(false);
  const [visible, setVisible] = useState(false);
  const [interactive, setInteractive] = useState(false);
  const [surface, setSurface] = useState<'light' | 'dark' | 'orange'>('dark');
  const [pressed, setPressed] = useState(false);

  const mouseX = useMotionValue(-400);
  const mouseY = useMotionValue(-400);

  // Tight spring for precision ring, softer spring for trailing spotlight aura
  const ringX = useSpring(mouseX, { stiffness: 460, damping: 34, mass: 0.4 });
  const ringY = useSpring(mouseY, { stiffness: 460, damping: 34, mass: 0.4 });
  const glowX = useSpring(mouseX, { stiffness: 160, damping: 28, mass: 0.9 });
  const glowY = useSpring(mouseY, { stiffness: 160, damping: 28, mass: 0.9 });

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
      mouseX.set(event.clientX);
      mouseY.set(event.clientY);
      setVisible(true);

      const target = event.target as HTMLElement | null;
      if (!target || target.tagName === 'IFRAME') {
        setVisible(false);
        return;
      }

      const isInteractive = Boolean(
        target.closest('a, button, summary, [role="button"], input, select')
      );
      setInteractive(isInteractive);

      if (target.closest('#hero, footer')) {
        setSurface('dark');
      } else if (target.closest('#events')) {
        setSurface('orange');
      } else {
        setSurface('light');
      }
    };

    const handleLeave = () => setVisible(false);
    const handleDown = () => setPressed(true);
    const handleUp = () => setPressed(false);

    window.addEventListener('mousemove', handleMove, { passive: true });
    document.addEventListener('mouseleave', handleLeave);
    window.addEventListener('mousedown', handleDown);
    window.addEventListener('mouseup', handleUp);

    return () => {
      window.removeEventListener('mousemove', handleMove);
      document.removeEventListener('mouseleave', handleLeave);
      window.removeEventListener('mousedown', handleDown);
      window.removeEventListener('mouseup', handleUp);
    };
  }, [enabled, mouseX, mouseY]);

  if (!enabled) return null;

  const ringBorderClass =
    surface === 'orange'
      ? interactive
        ? 'border-navy bg-white/30'
        : 'border-navy/60 bg-white/15'
      : interactive
        ? 'border-accent bg-accent/15'
        : surface === 'dark'
          ? 'border-white/60 bg-white/5'
          : 'border-navy-light/45 bg-navy/5';

  const coreDotClass =
    surface === 'orange'
      ? 'bg-navy'
      : interactive
        ? 'bg-accent'
        : surface === 'dark'
          ? 'bg-white/80'
          : 'bg-navy/60';

  const glowGradient =
    surface === 'orange'
      ? 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, rgba(12,49,101,0.08) 48%, rgba(255,255,255,0) 72%)'
      : surface === 'dark'
        ? 'radial-gradient(circle, rgba(240,156,65,0.14) 0%, rgba(30,79,143,0.08) 45%, rgba(255,255,255,0) 72%)'
        : 'radial-gradient(circle, rgba(240,156,65,0.13) 0%, rgba(12,49,101,0.07) 45%, rgba(255,255,255,0) 72%)';

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-[55] overflow-hidden">
      {/* Soft ambient spotlight following pointer */}
      <motion.div
        style={{
          x: glowX,
          y: glowY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{ opacity: visible ? 1 : 0 }}
        transition={{ duration: 0.25 }}
        className="absolute h-72 w-72 rounded-full"
      >
        <div
          className="h-full w-full rounded-full"
          style={{ background: glowGradient }}
        />
      </motion.div>

      {/* Precision geometric pointer ring */}
      <motion.div
        style={{
          x: ringX,
          y: ringY,
          translateX: '-50%',
          translateY: '-50%',
        }}
        animate={{
          opacity: visible ? 1 : 0,
          scale: pressed ? 0.85 : interactive ? 1.55 : 1,
        }}
        transition={{ duration: 0.18, ease: 'easeOut' }}
        className={`absolute flex h-8 w-8 items-center justify-center rounded-full border transition-colors duration-200 ${ringBorderClass}`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full transition-colors duration-200 ${coreDotClass}`}
        />
      </motion.div>
    </div>
  );
}
