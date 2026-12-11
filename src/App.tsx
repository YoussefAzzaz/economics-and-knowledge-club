import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MotionConfig } from 'framer-motion';
import { Navbar } from './components/Navbar';
import { CursorTheme } from './components/CursorTheme';
import { StickyJoinButton } from './components/StickyJoinButton';
import { Hero } from './sections/Hero';
import { About } from './sections/About';
import { Goals } from './sections/Goals';
import { Activities } from './sections/Activities';
import { UpcomingEvents } from './sections/UpcomingEvents';
import { Faq } from './sections/Faq';
import { JoinUs } from './sections/JoinUs';
import { Footer } from './sections/Footer';

export function App() {
  const { t, i18n } = useTranslation();
  const heroRef = useRef<HTMLElement>(null);
  const joinRef = useRef<HTMLElement>(null);

  const [heroInView, setHeroInView] = useState(true);
  const [joinInView, setJoinInView] = useState(false);

  useEffect(() => {
    document.title = t('meta.title');
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', t('meta.description'));
    }
  }, [t, i18n.resolvedLanguage]);

  useEffect(() => {
    const heroEl = heroRef.current;
    const joinEl = joinRef.current;
    if (!heroEl || !joinEl) return;

    const heroObserver = new IntersectionObserver(
      ([entry]) => {
        setHeroInView(entry.isIntersecting);
      },
      { threshold: 0.08 }
    );

    const joinObserver = new IntersectionObserver(
      ([entry]) => {
        setJoinInView(entry.isIntersecting);
      },
      { threshold: 0.1 }
    );

    heroObserver.observe(heroEl);
    joinObserver.observe(joinEl);

    return () => {
      heroObserver.disconnect();
      joinObserver.disconnect();
    };
  }, []);

  const showStickyJoin = !heroInView && !joinInView;

  return (
    <MotionConfig reducedMotion="user">
      {/* Accessible Skip Link */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-xl focus:bg-accent focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-navy focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-navy"
      >
        {t('meta.skipToContent')}
      </a>

      {/* Interactive Desktop Cursor Theme */}
      <CursorTheme />

      {/* 1. Sticky Navbar */}
      <Navbar />

      <main id="main-content">
        {/* 2. Hero */}
        <Hero sectionRef={heroRef} />

        {/* 3. About us — من نحن */}
        <About />

        {/* 4. Our goals — أهدافنا */}
        <Goals />

        {/* 5. Our activities — أنشطتنا */}
        <Activities />

        {/* 6. Upcoming events — الفعاليات القادمة */}
        <UpcomingEvents />

        {/* 7. FAQ — الأسئلة الشائعة */}
        <Faq />

        {/* 8. Join us — انضم إلينا */}
        <JoinUs sectionRef={joinRef} />
      </main>

      {/* 9. Footer */}
      <Footer />

      {/* 10. Desktop-only Sticky "Join us" pill */}
      <StickyJoinButton visible={showStickyJoin} />
    </MotionConfig>
  );
}

export default App;
