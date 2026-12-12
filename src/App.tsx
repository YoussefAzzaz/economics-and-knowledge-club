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
import { RouteTransitionCurtain, type CurtainPhase } from './components/RouteTransitionCurtain';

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

  const [curtainPhase, setCurtainPhase] = useState<CurtainPhase>('idle');
  const pendingNavRef = useRef<{ path: string; hash?: string } | null>(null);
  const curtainTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (curtainTimerRef.current) {
        window.clearTimeout(curtainTimerRef.current);
      }
    };
  }, []);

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
      // Use 'instant' so `html { scroll-behavior: smooth }` never triggers a visible scroll-up
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    }
  }, []);

  const navigateWithCurtain = useCallback(
    (targetPath: string, hash?: string) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion) {
        navigate(targetPath, hash);
        return;
      }

      if (curtainPhase !== 'idle') return;
      pendingNavRef.current = { path: targetPath, hash };
      setCurtainPhase('entering');

      // Safety fallback in case the browser throttles animation callbacks (e.g., background tab)
      if (curtainTimerRef.current) {
        window.clearTimeout(curtainTimerRef.current);
      }
      curtainTimerRef.current = window.setTimeout(() => {
        const pending = pendingNavRef.current;
        if (pending) {
          pendingNavRef.current = null;
          navigate(pending.path, pending.hash);
        }
        setCurtainPhase('idle');
      }, 1100);
    },
    [curtainPhase, navigate]
  );

  const handleCurtainEntered = useCallback(() => {
    const pending = pendingNavRef.current;
    if (pending) {
      pendingNavRef.current = null;
      navigate(pending.path, pending.hash);
    }
    // Ensure scroll is locked at top immediately after React swaps the page while still covered
    window.requestAnimationFrame(() => {
      window.scrollTo({ top: 0, left: 0, behavior: 'instant' as ScrollBehavior });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    });
    setCurtainPhase('holding');
    if (curtainTimerRef.current) {
      window.clearTimeout(curtainTimerRef.current);
    }
    curtainTimerRef.current = window.setTimeout(() => {
      setCurtainPhase('exiting');
      curtainTimerRef.current = window.setTimeout(() => {
        setCurtainPhase('idle');
      }, 480);
    }, 85);
  }, [navigate]);

  const handleCurtainExited = useCallback(() => {
    if (curtainTimerRef.current) {
      window.clearTimeout(curtainTimerRef.current);
      curtainTimerRef.current = null;
    }
    setCurtainPhase('idle');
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
  const directEventId = extractEventIdFromLocation(routePath, routeSearch);

  let pageContent;
  if (routePath === SITE_CONFIG.routes.register) {
    pageContent = (
      <RegisterPage onNavigateHome={() => navigateWithCurtain(SITE_CONFIG.routes.home)} />
    );
  } else if (routePath === SITE_CONFIG.routes.leaderDashboard) {
    pageContent = <LeaderDashboardPage onNavigateHome={() => navigate(SITE_CONFIG.routes.home)} />;
  } else if (directEventId) {
    pageContent = (
      <EventRegisterPage
        eventId={directEventId}
        onNavigateHome={() => navigate(SITE_CONFIG.routes.home)}
      />
    );
  } else {
    pageContent = (
      <>
        {/* Accessible Skip Link */}
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[70] focus:inline-flex focus:min-h-[44px] focus:items-center focus:rounded-xl focus:bg-accent focus:px-5 focus:py-2.5 focus:text-sm focus:font-bold focus:text-navy focus:shadow-lg focus:outline-none focus:ring-2 focus:ring-navy"
        >
          {t('meta.skipToContent')}
        </a>

        {/* 1. Sticky Navbar */}
        <Navbar onNavigateRegister={() => navigateWithCurtain(SITE_CONFIG.routes.register)} />

        <main id="main-content">
          {/* 2. Hero */}
          <Hero
            sectionRef={heroRef}
            onNavigateRegister={() => navigateWithCurtain(SITE_CONFIG.routes.register)}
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
            onNavigateRegister={() => navigateWithCurtain(SITE_CONFIG.routes.register)}
          />
        </main>

        {/* 9. Footer */}
        <Footer />

        {/* 10. Desktop-only Sticky "Join us" pill */}
        <StickyJoinButton
          visible={showStickyJoin}
          onNavigateRegister={() => navigateWithCurtain(SITE_CONFIG.routes.register)}
        />
      </>
    );
  }

  return (
    <MotionConfig reducedMotion="user">
      <CursorTheme />
      {pageContent}
      <RouteTransitionCurtain
        phase={curtainPhase}
        onEntered={handleCurtainEntered}
        onExited={handleCurtainExited}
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
