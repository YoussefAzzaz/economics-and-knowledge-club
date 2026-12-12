import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { MotionConfig } from 'framer-motion';
import {
  extractEventIdFromLocation,
  SITE_CONFIG,
  stripBasePath,
  toAppUrl,
} from './config';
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
import { RegisterPage } from './pages/RegisterPage';
import { LeaderDashboardPage } from './pages/LeaderDashboardPage';
import { EventRegisterPage } from './pages/EventRegisterPage';
import { SubmissionToastProvider } from './components/SubmissionToast';

function AppShell() {
  const { t, i18n } = useTranslation();
  const heroRef = useRef<HTMLElement>(null);
  const joinRef = useRef<HTMLElement>(null);

  const [routePath, setRoutePath] = useState<string>(() =>
    stripBasePath(window.location.pathname)
  );
  const [routeSearch, setRouteSearch] = useState<string>(() => window.location.search);
  const [heroInView, setHeroInView] = useState(true);
  const [joinInView, setJoinInView] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      setRoutePath(stripBasePath(window.location.pathname));
      setRouteSearch(window.location.search);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = useCallback((targetPath: string, hash?: string) => {
    const normalized = stripBasePath(targetPath);
    const nextUrl = toAppUrl(normalized, hash);
    if (window.location.pathname + window.location.search + window.location.hash !== nextUrl) {
      window.history.pushState({}, '', nextUrl);
    }
    setRoutePath(normalized);
    setRouteSearch('');

    if (normalized === SITE_CONFIG.routes.home && hash) {
      window.requestAnimationFrame(() => {
        const el = document.querySelector(hash);
        el?.scrollIntoView({ behavior: 'smooth' });
      });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
  }, []);

  useEffect(() => {
    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) {
      metaDesc.setAttribute('content', t('meta.description'));
    }
    if (routePath === SITE_CONFIG.routes.home) {
      document.title = t('meta.title');
    }
  }, [t, i18n.resolvedLanguage, routePath]);

  useEffect(() => {
    if (routePath !== SITE_CONFIG.routes.home) {
      setHeroInView(true);
      setJoinInView(false);
      return;
    }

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
  }, [routePath]);

  const showStickyJoin = !heroInView && !joinInView;

  if (routePath === SITE_CONFIG.routes.register) {
    return (
      <MotionConfig reducedMotion="user">
        <CursorTheme />
        <RegisterPage onNavigateHome={() => navigate(SITE_CONFIG.routes.home)} />
      </MotionConfig>
    );
  }

  if (routePath === SITE_CONFIG.routes.leaderDashboard) {
    return (
      <MotionConfig reducedMotion="user">
        <CursorTheme />
        <LeaderDashboardPage onNavigateHome={() => navigate(SITE_CONFIG.routes.home)} />
      </MotionConfig>
    );
  }

  const directEventId = extractEventIdFromLocation(routePath, routeSearch);
  if (directEventId) {
    return (
      <MotionConfig reducedMotion="user">
        <CursorTheme />
        <EventRegisterPage
          eventId={directEventId}
          onNavigateHome={() => navigate(SITE_CONFIG.routes.home)}
        />
      </MotionConfig>
    );
  }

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
      <Navbar onNavigateRegister={() => navigate(SITE_CONFIG.routes.register)} />

      <main id="main-content">
        {/* 2. Hero */}
        <Hero
          sectionRef={heroRef}
          onNavigateRegister={() => navigate(SITE_CONFIG.routes.register)}
        />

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
        <JoinUs
          sectionRef={joinRef}
          onNavigateRegister={() => navigate(SITE_CONFIG.routes.register)}
        />
      </main>

      {/* 9. Footer */}
      <Footer />

      {/* 10. Desktop-only Sticky "Join us" pill */}
      <StickyJoinButton
        visible={showStickyJoin}
        onNavigateRegister={() => navigate(SITE_CONFIG.routes.register)}
      />
    </MotionConfig>
  );
}

export function App() {
  return (
    <SubmissionToastProvider>
      <AppShell />
    </SubmissionToastProvider>
  );
}

export default App;
