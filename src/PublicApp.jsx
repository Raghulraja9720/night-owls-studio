import React, { useState, useEffect, useRef, Suspense } from 'react';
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
  const [navTransition, setNavTransition] = useState({ key: 0, dir: 'none', active: false });
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    if (hasPlayedIntroInRuntime) return false;
    if (window.location.search.includes('preview=true')) return false;
    return true;
  });
  const transitionTimerRef = useRef(null);
  const navIndexRef = useRef(0);
  const scrollPositionsRef = useRef(new Map());

  const ROUTE_DEPTH = {
    home: 0,
    about: 1,
    services: 1,
    work: 1,
    team: 1,
    contact: 1,
    'case-study': 2,
    'not-found': 1
  };

  // Sync route SEO metadata and optional GA4 page views
  useEffect(() => {
    if (currentPage !== 'case-study') {
      applyPageSeo(currentPage);
      trackPageView(window.location.pathname || '/', document.title);
    }
  }, [currentPage]);

  // Initialize history index for direction-aware back/forward detection and handle popstate
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const currentState = window.history.state || {};
    if (typeof currentState.navIndex !== 'number') {
      window.history.replaceState({ ...currentState, page: currentPage, navIndex: 0 }, '');
      navIndexRef.current = 0;
    } else {
      navIndexRef.current = currentState.navIndex;
    }

    const handlePopState = (e) => {
      const targetPage = resolvePageFromLocation();
      const targetIndex = typeof e.state?.navIndex === 'number' ? e.state.navIndex : 0;
      const dir = targetIndex < navIndexRef.current ? 'backward' : targetIndex > navIndexRef.current ? 'forward' : 'backward';
      navIndexRef.current = targetIndex;

      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }

      setCurrentPage(targetPage);
      setNavTransition((prev) => ({ key: prev.key + 1, dir, active: true }));

      const savedScroll = scrollPositionsRef.current.get(targetIndex);
      if (typeof savedScroll === 'number') {
        requestAnimationFrame(() => {
          window.scrollTo({ top: savedScroll, behavior: 'instant' });
        });
      } else {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }

      transitionTimerRef.current = setTimeout(() => {
        setNavTransition((prev) => ({ ...prev, active: false }));
      }, 280);
    };

    window.addEventListener('popstate', handlePopState);
    return () => {
      window.removeEventListener('popstate', handlePopState);
      if (transitionTimerRef.current) {
        clearTimeout(transitionTimerRef.current);
      }
    };
  }, []);

  const scrollToSection = (sectionId) => {
    const el = document.getElementById(sectionId);
    if (!el) return;
    const navHeight = document.getElementById('navbar')?.offsetHeight || 72;
    const targetPos = el.getBoundingClientRect().top + window.pageYOffset - navHeight;
    window.scrollTo({ top: targetPos, behavior: 'smooth' });
  };

  const navigateTo = (page, targetSection = '') => {
    if (page === currentPage) {
      if (targetSection) {
        scrollToSection(targetSection);
        if (targetSection === 'contact') {
          window.history.replaceState(window.history.state, '', '#contact');
        }
      } else {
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
      targetUrl = targetSection ? `/#${targetSection}` : '/';
    }

    const currentDepth = ROUTE_DEPTH[currentPage] ?? 1;
    const nextDepth = ROUTE_DEPTH[resolvedPage] ?? 1;
    const dir = nextDepth < currentDepth ? 'backward' : 'forward';

    const nextIndex = navIndexRef.current + 1;
    navIndexRef.current = nextIndex;
    window.history.pushState({ page: resolvedPage, navIndex: nextIndex }, '', targetUrl);

    // Non-blocking immediate route swap with direction-aware entrance
    window.scrollTo({ top: 0, behavior: 'instant' });
    setCurrentPage(resolvedPage);
    setNavTransition((prev) => ({ key: prev.key + 1, dir, active: true }));

    if (targetSection && !page.startsWith('/work/')) {
      setTimeout(() => scrollToSection(targetSection), 80);
      setTimeout(() => scrollToSection(targetSection), 300);
    }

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

      <Navbar currentPage={currentPage === 'case-study' ? 'work' : currentPage} onNavigate={navigateTo} />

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
          <div className="home-sections-flow">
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
