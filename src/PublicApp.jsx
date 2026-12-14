import React, { useState, useEffect, useLayoutEffect, useRef, Suspense } from 'react';
import Navbar from './components/Navbar';
import Hero from './components/Hero';
import About from './components/About';
import Services from './components/Services';
import WhyUs from './components/WhyUs';
import Process from './components/Process';
import Team from './components/Team';
import Trust from './components/Trust';
import CtaBanner from './components/CtaBanner';
import Contact from './components/Contact';
import Footer from './components/Footer';
import FloatingWhatsApp from './components/FloatingWhatsApp';
import MobileBottomNav from './components/MobileBottomNav';
import CinematicLoader from './components/CinematicLoader';
import { applyPageSeo } from './lib/seo';
import { trackPageView } from './lib/analytics';
import { useScrollReveal } from './lib/motion';

// Play cinematic intro once per SPA runtime (never replays on internal navigation)
let hasPlayedIntroInRuntime = false;

// Lazy load non-critical and separate route components to reduce initial bundle size
const WorksPage = React.lazy(() => import('./components/WorksPage'));
const CaseStudyPage = React.lazy(() => import('./components/CaseStudyPage'));
const ProjectModal = React.lazy(() => import('./components/Modals').then(m => ({ default: m.ProjectModal })));
const PolicyModal = React.lazy(() => import('./components/Modals').then(m => ({ default: m.PolicyModal })));

export default function App() {
  const resolvePageFromLocation = () => {
    if (typeof window === 'undefined') return 'home';
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    const hash = window.location.hash;
    if (path === '/work' || hash === '#/work' || hash === '#work') return 'work';
    if (path.startsWith('/work/') || path.startsWith('/case-study/')) return 'case-study';
    if (path === '/services') return 'services';
    if (path === '/about') return 'about';
    if (path === '/team') return 'team';
    if (path === '/contact') return 'contact';
    if (path === '/' || path === '/index.html') return 'home';
    return 'not-found';
  };

  const [currentPage, setCurrentPage] = useState(resolvePageFromLocation);

  const [activeProject, setActiveProject] = useState(null);
  const [activePolicy, setActivePolicy] = useState(null);
  const [preselectedService, setPreselectedService] = useState('');
  const [navScrollTarget, setNavScrollTarget] = useState('');
  const [navTransition, setNavTransition] = useState({ key: 0, dir: 'none', active: false });
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (hasPlayedIntroInRuntime) return false;
    if (window.location.search.includes('preview=true')) return false;
    return true;
  });
  const transitionTimerRef = useRef(null);
  const navTargetTimerRef = useRef(null);
  const navIndexRef = useRef(0);
  const scrollPositionsRef = useRef(new Map());
  const pendingSectionRef = useRef('');
  const currentNavOrderRef = useRef(0);
  const homeFlowRef = useRef(null);

  const getRouteOrder = (page, section = '') => {
    if (page === 'case-study') return 5.5;
    if (page === 'work') return 5;
    if (page === 'team') return 6;
    if (page === 'services') return 2;
    if (page === 'about') return 1;
    if (page === 'contact') return 8;
    if (page === 'home') {
      if (section === 'about') return 1;
      if (section === 'services') return 2;
      if (section === 'why-us') return 3;
      if (section === 'process') return 4;
      if (section === 'team') return 6;
      if (section === 'guarantee') return 7;
      if (section === 'contact') return 8;
      return 0;
    }
    return 0;
  };

  // Sync route SEO metadata and optional GA4 page views
  useEffect(() => {
    if (currentPage !== 'case-study') {
      applyPageSeo(currentPage);
      trackPageView(window.location.pathname || '/', document.title);
    }
  }, [currentPage]);

  // Initialize current nav order & history index for direction-aware back/forward detection
  useEffect(() => {
    if (typeof window === 'undefined') return;
    currentNavOrderRef.current = getRouteOrder(currentPage, window.location.hash.replace(/^#/, ''));
    const currentState = window.history.state || {};
    if (typeof currentState.navIndex !== 'number') {
      window.history.replaceState({ ...currentState, page: currentPage, navIndex: 0 }, '');
      navIndexRef.current = 0;
    } else {
      navIndexRef.current = currentState.navIndex;
    }

    const cancelNavTargetLock = () => {
      if (navTargetTimerRef.current) {
        clearTimeout(navTargetTimerRef.current);
        navTargetTimerRef.current = null;
      }
      setNavScrollTarget('');
    };

    const handlePopState = (e) => {
      const targetPage = resolvePageFromLocation();
      const targetIndex = typeof e.state?.navIndex === 'number' ? e.state.navIndex : 0;
      const dir = targetIndex < navIndexRef.current ? 'backward' : targetIndex > navIndexRef.current ? 'forward' : 'backward';
      navIndexRef.current = targetIndex;
      const hashSection = window.location.hash.replace(/^#/, '');
      currentNavOrderRef.current = getRouteOrder(targetPage, hashSection);
      cancelNavTargetLock();

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }

      const savedScroll = scrollPositionsRef.current.get(targetIndex);
      if (targetPage === 'home' && hashSection && typeof savedScroll !== 'number') {
        pendingSectionRef.current = hashSection;
      } else {
        pendingSectionRef.current = '';
      }

      setCurrentPage(targetPage);
      setNavTransition((prev) => ({ key: prev.key + 1, dir, active: true }));

      if (typeof savedScroll === 'number') {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedScroll, behavior: 'instant' });
        });
      } else if (!pendingSectionRef.current) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      transitionTimerRef.current = setTimeout(() => {
        setNavTransition((prev) => ({ ...prev, active: false }));
      }, 280);
    };

    window.addEventListener('popstate', handlePopState);
    window.addEventListener('wheel', cancelNavTargetLock, { passive: true });
    window.addEventListener('touchstart', cancelNavTargetLock, { passive: true });
    return () => {
      window.removeEventListener('popstate', handlePopState);
      window.removeEventListener('wheel', cancelNavTargetLock);
      window.removeEventListener('touchstart', cancelNavTargetLock);
      if (transitionTimerRef.current) clearTimeout(transitionTimerRef.current);
      if (navTargetTimerRef.current) clearTimeout(navTargetTimerRef.current);
    };
  }, []);

  // Pre-paint anchor positioning when transitioning from a standalone page (e.g. Team -> Trust)
  // so there is zero Hero flash and zero staggered scroll lag.
  useLayoutEffect(() => {
    const targetSection = pendingSectionRef.current;
    if (!targetSection || currentPage !== 'home') return;
    pendingSectionRef.current = '';
    const el = document.getElementById(targetSection);
    if (el) {
      const navHeight = document.getElementById('navbar')?.offsetHeight || 72;
      const targetPos = Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - navHeight);
      window.scrollTo({ top: targetPos, behavior: 'instant' });
    } else {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [currentPage, navTransition.key]);

  // Smooth, subtle main-page scroll reveal below the fold (always runs after pre-paint anchor)
  useScrollReveal(homeFlowRef, `${currentPage}-${navTransition.key}`);

  const lockNavTarget = (target, durationMs = 680) => {
    if (navTargetTimerRef.current) {
      clearTimeout(navTargetTimerRef.current);
    }
    setNavScrollTarget(target);
    navTargetTimerRef.current = setTimeout(() => {
      setNavScrollTarget('');
      navTargetTimerRef.current = null;
    }, durationMs);
  };

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const navHeight = document.getElementById('navbar')?.offsetHeight || 72;
    const targetPos = Math.max(0, el.getBoundingClientRect().top + window.pageYOffset - navHeight);
    window.scrollTo({ top: targetPos, behavior: 'smooth' });
  };

  const navigateTo = (page, targetSection = '') => {
    if (page === currentPage) {
      if (targetSection) {
        currentNavOrderRef.current = getRouteOrder('home', targetSection);
        lockNavTarget(targetSection, 680);
        scrollToSection(targetSection);
        const nextHashUrl = targetSection === 'hero' ? '/' : `/#${targetSection}`;
        window.history.replaceState(window.history.state, '', nextHashUrl);
      } else {
        if (currentPage === 'home') {
          currentNavOrderRef.current = 0;
          lockNavTarget('hero', 680);
        }
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
      return;
    }

    if (transitionTimerRef.current) {
      clearTimeout(transitionTimerRef.current);
    }

    // Save current scroll position for browser back restoration
    scrollPositionsRef.current.set(navIndexRef.current, window.scrollY || window.pageYOffset || 0);

    let resolvedPage = 'home';
    let targetUrl = '/';
    if (page.startsWith('/work/') || page.startsWith('/case-study/')) {
      resolvedPage = 'case-study';
      targetUrl = page;
    } else if (page === 'case-study') {
      resolvedPage = 'case-study';
      targetUrl = targetSection ? `/work/${targetSection}` : '/work';
    } else if (page === 'work') {
      resolvedPage = 'work';
      targetUrl = targetSection ? `/work#${targetSection}` : '/work';
    } else if (['services', 'about', 'team', 'contact'].includes(page)) {
      resolvedPage = page;
      targetUrl = `/${page}`;
    } else {
      resolvedPage = 'home';
      targetUrl = targetSection && targetSection !== 'hero' ? `/#${targetSection}` : '/';
    }

    const prevOrder = currentNavOrderRef.current;
    const nextOrder = getRouteOrder(resolvedPage, targetSection);
    const dir = nextOrder < prevOrder ? 'backward' : 'forward';
    currentNavOrderRef.current = nextOrder;

    const nextIndex = navIndexRef.current + 1;
    navIndexRef.current = nextIndex;
    window.history.pushState({ page: resolvedPage, navIndex: nextIndex }, '', targetUrl);

    if (resolvedPage === 'home' && targetSection && targetSection !== 'hero') {
      pendingSectionRef.current = targetSection;
      lockNavTarget(targetSection, 340);
    } else {
      pendingSectionRef.current = '';
      if (navTargetTimerRef.current) {
        clearTimeout(navTargetTimerRef.current);
        navTargetTimerRef.current = null;
      }
      setNavScrollTarget('');
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    // Non-blocking immediate route swap with direction-aware entrance
    setCurrentPage(resolvedPage);
    setNavTransition((prev) => ({ key: prev.key + 1, dir, active: true }));

    transitionTimerRef.current = setTimeout(() => {
      setNavTransition((prev) => ({ ...prev, active: false }));
    }, 280);
  };

  const handleBookConsultation = () => {
    if (currentPage !== 'home') {
      navigateTo('home', 'contact');
    } else {
      scrollToSection('contact');
      window.history.replaceState(null, '', '#contact');
    }
  };

  const handleSelectService = (service) => {
    setPreselectedService('');
    setTimeout(() => {
      setPreselectedService(service);
    }, 10);

    if (currentPage !== 'home') {
      navigateTo('home', 'contact');
    } else {
      scrollToSection('contact');
      window.history.replaceState(null, '', '#contact');
    }
  };

  return (
    <>
      {showIntro && (
        <CinematicLoader
          onComplete={() => {
            hasPlayedIntroInRuntime = true;
            setShowIntro(false);
          }}
        />
      )}

      {/* Top Page Route Transition Shimmer Bar */}
      <div className={`page-route-progress-bar ${navTransition.active ? 'active' : ''}`} />

      <Navbar
        currentPage={currentPage === 'case-study' ? 'work' : currentPage}
        navScrollTarget={navScrollTarget}
        onNavigate={navigateTo}
      />

      <main key={navTransition.key} className={`page-content-view page-dir-${navTransition.dir}`}>
        <Suspense
          fallback={
            <div className="loading-fallback" role="status" aria-live="polite" style={{ flexDirection: 'column', gap: '0.85rem' }}>
              <img
                src="/assets/logo/syvorah-logo-112.webp"
                alt="The Syvorah Ventures"
                width="48"
                height="48"
                style={{ animation: 'spinSlow 2.4s linear infinite' }}
              />
              <span style={{ fontSize: '0.8rem', letterSpacing: '0.16em' }}>THE SYVORAH VENTURES</span>
            </div>
          }
        >
          {currentPage === 'case-study' && (
            <CaseStudyPage
              onRequestProject={handleSelectService}
              onNavigate={navigateTo}
            />
          )}

          {currentPage === 'work' && (
            <WorksPage
              onSelectProject={(target) => navigateTo(`/work/${target}`)}
              onRequestProject={handleSelectService}
              onBackToProcess={() => navigateTo('home', 'process')}
              onBackHome={() => navigateTo('home', 'process')}
            />
          )}
        </Suspense>

        {currentPage === 'services' && (
          <div className="home-sections-flow standalone-page" style={{ paddingTop: '100px' }}>
            <Services onSelectService={handleSelectService} isStandalonePage={true} />
          </div>
        )}

        {currentPage === 'about' && (
          <div className="home-sections-flow standalone-page" style={{ paddingTop: '100px' }}>
            <About isStandalonePage={true} />
          </div>
        )}

        {currentPage === 'team' && (
          <div className="home-sections-flow standalone-page" style={{ paddingTop: '100px' }}>
            <Team isStandalonePage={true} />
          </div>
        )}

        {currentPage === 'contact' && (
          <div className="home-sections-flow standalone-page" style={{ paddingTop: '100px' }}>
            <Contact preselectedService={preselectedService} isStandalonePage={true} />
          </div>
        )}

        {currentPage === 'not-found' && (
          <section className="section light-theme bg-light" style={{ minHeight: '75vh', display: 'flex', alignItems: 'center', paddingTop: '120px' }}>
            <div className="container text-center" style={{ maxWidth: '640px' }}>
              <div className="section-badge" style={{ marginBottom: '1rem' }}>404 — Page Not Found</div>
              <h1 className="section-title" style={{ marginBottom: '1rem' }}>This Page Could Not Be Found</h1>
              <p className="section-description" style={{ marginBottom: '2rem' }}>
                The page you requested may have moved or does not exist. Explore our services, client work, or return to the homepage.
              </p>
              <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
                <button type="button" className="btn btn-primary" onClick={() => navigateTo('home')}>
                  Return Home
                </button>
                <button type="button" className="btn btn-secondary" onClick={() => navigateTo('work')}>
                  Explore Work
                </button>
              </div>
            </div>
          </section>
        )}

        {currentPage === 'home' && (
          <div ref={homeFlowRef} className="home-sections-flow">
            <Hero
              onExploreWorks={() => navigateTo('work')}
              onBookConsultation={handleBookConsultation}
            />
            <About />
            <Services onSelectService={handleSelectService} />
            <WhyUs />
            <Process onExploreWorks={() => navigateTo('work')} />
            <Team />
            <Trust />
            <CtaBanner onBookConsultation={handleBookConsultation} />
            <Contact preselectedService={preselectedService} />
          </div>
        )}
      </main>

      <Footer
        onOpenPolicy={setActivePolicy}
        onSelectService={handleSelectService}
        onNavigate={navigateTo}
      />

      <MobileBottomNav currentPage={currentPage === 'case-study' ? 'work' : currentPage} onNavigate={navigateTo} />

      <FloatingWhatsApp />

      <Suspense fallback={null}>
        {activeProject && (
          <ProjectModal
            projectId={activeProject}
            onClose={() => setActiveProject(null)}
            onRequestProject={handleSelectService}
          />
        )}

        {activePolicy && (
          <PolicyModal
            policyType={activePolicy}
            onClose={() => setActivePolicy(null)}
          />
        )}
      </Suspense>
    </>
  );
}
