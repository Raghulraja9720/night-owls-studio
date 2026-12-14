import React, { useState, useEffect, useRef } from 'react';
import { Phone, X, MessageCircle } from 'lucide-react';
import { useMagnetic } from '../lib/motion';
import { TabIndicator } from './motion/MotionPrimitives';

export default function Navbar({ currentPage = 'home', navScrollTarget = '', onNavigate }) {
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [scrolledSection, setScrolledSection] = useState('hero');
  const navLinksRef = useRef(null);
  const ctaRef = useRef(null);

  useMagnetic(ctaRef, { maxOffset: 4 });

  useEffect(() => {
    if (!drawerOpen) return;
    const handleEsc = (e) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [drawerOpen]);

  useEffect(() => {
    const sectionIds = ['hero', 'about', 'services', 'why-us', 'process', 'team', 'guarantee', 'cta-banner', 'contact'];
    let rafId = null;

    const updateNavOnScroll = () => {
      rafId = null;
      const isScrolled = window.scrollY > 40;
      setScrolled((prev) => (prev === isScrolled ? prev : isScrolled));

      if (currentPage !== 'home') return;

      for (const id of sectionIds) {
        const el = document.getElementById(id);
        if (el) {
          const rect = el.getBoundingClientRect();
          if (rect.top <= 140 && rect.bottom >= 140) {
            const mappedId = id === 'cta-banner' ? 'guarantee' : id;
            setScrolledSection((prev) => (prev === mappedId ? prev : mappedId));
            break;
          }
        }
      }
    };

    const handleScroll = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(updateNavOnScroll);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    updateNavOnScroll();
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId !== null) window.cancelAnimationFrame(rafId);
    };
  }, [currentPage, navScrollTarget]);

  const activeSection =
    currentPage !== 'home'
      ? currentPage
      : navScrollTarget || scrolledSection;

  const closeDrawer = () => setDrawerOpen(false);

  const handleNavClick = (e, page, section = '') => {
    e.preventDefault();
    closeDrawer();
    if (onNavigate) {
      onNavigate(page, section);
    }
  };

  return (
    <>
      <header id="navbar" className={`navbar ${scrolled ? 'scrolled' : ''}`}>
        <div className="nav-container">
          <a
            href="/"
            className="brand-logo"
            aria-label="The Syvorah Ventures Home"
            onClick={(e) => handleNavClick(e, 'home', 'hero')}
          >
            <div className="logo-image-wrap">
              <picture style={{ display: 'contents' }}>
                <source
                  type="image/webp"
                  srcSet="/assets/logo/syvorah-logo-40.webp 1x, /assets/logo/syvorah-logo-80.webp 2x"
                />
                <img src="/assets/logo/syvorah-logo.png" alt="The Syvorah Ventures Logo" className="nav-logo-img" width="40" height="40" loading="eager" fetchPriority="high" decoding="async" />
              </picture>
            </div>
            <div className="brand-text">
              <span className="brand-overline">The</span>
              <span className="brand-title">SYVORAH</span>
              <span className="brand-tag">Ventures</span>
            </div>
          </a>

          {/* Desktop Nav */}
          <nav className="nav-menu" id="nav-menu" aria-label="Main Navigation">
            <ul ref={navLinksRef} className="nav-links motion-tablist has-tab-indicator">
              <TabIndicator
                listRef={navLinksRef}
                activeKey={`${currentPage}-${activeSection}`}
                mode="underline"
                variantClass="motion-tab-indicator-underline"
              />
              <li>
                <a
                  href="/"
                  className={`nav-link ${currentPage === 'home' && activeSection === 'hero' ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'home', 'hero')}
                >
                  Home
                </a>
              </li>
              <li>
                <a
                  href="/about"
                  className={`nav-link ${currentPage === 'about' || (currentPage === 'home' && activeSection === 'about') ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'about')}
                >
                  About
                </a>
              </li>
              <li>
                <a
                  href="/services"
                  className={`nav-link ${currentPage === 'services' || (currentPage === 'home' && activeSection === 'services') ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'services')}
                >
                  Services
                </a>
              </li>
              <li>
                <a
                  href="/#why-us"
                  className={`nav-link ${currentPage === 'home' && activeSection === 'why-us' ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'home', 'why-us')}
                >
                  Why Us
                </a>
              </li>
              <li>
                <a
                  href="/#process"
                  className={`nav-link ${currentPage === 'home' && activeSection === 'process' ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'home', 'process')}
                >
                  Process
                </a>
              </li>
              <li>
                <a
                  href="/work"
                  className={`nav-link ${currentPage === 'work' ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'work')}
                >
                  Work
                </a>
              </li>
              <li>
                <a
                  href="/team"
                  className={`nav-link ${currentPage === 'team' || (currentPage === 'home' && activeSection === 'team') ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'team')}
                >
                  Team
                </a>
              </li>
              <li>
                <a
                  href="/#guarantee"
                  className={`nav-link ${currentPage === 'home' && activeSection === 'guarantee' ? 'active' : ''}`}
                  onClick={(e) => handleNavClick(e, 'home', 'guarantee')}
                >
                  Trust
                </a>
              </li>
            </ul>
          </nav>

          {/* Dedicated Call to Action Button directly near Menu Bar */}
          <div className="nav-cta-wrap">
            <a ref={ctaRef} href="tel:8531807705" className="btn btn-primary nav-cta-btn" aria-label="Call 8531807705">
              <Phone className="icon-sm" />
              <span>Call Now</span>
            </a>

            {/* Mobile Hamburger Button */}
            <button
              className={`mobile-toggle ${drawerOpen ? 'is-open' : ''}`}
              id="mobile-toggle"
              aria-label={drawerOpen ? 'Close Menu' : 'Toggle Menu'}
              aria-expanded={drawerOpen}
              onClick={() => setDrawerOpen(!drawerOpen)}
            >
              <span className="bar"></span>
              <span className="bar"></span>
              <span className="bar"></span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Drawer */}
      <div className={`mobile-drawer ${drawerOpen ? 'open' : ''}`} id="mobile-drawer">
        <div className="drawer-header">
          <div
            className="brand-logo"
            role="button"
            tabIndex={0}
            onClick={(e) => handleNavClick(e, 'home', 'hero')}
          >
            <div className="logo-image-wrap">
              <picture style={{ display: 'contents' }}>
                <source
                  type="image/webp"
                  srcSet="/assets/logo/syvorah-logo-40.webp 1x, /assets/logo/syvorah-logo-80.webp 2x"
                />
                <img src="/assets/logo/syvorah-logo.png" alt="The Syvorah Ventures Logo" className="nav-logo-img" width="40" height="40" loading="lazy" decoding="async" />
              </picture>
            </div>
            <div className="brand-text">
              <span className="brand-overline">The</span>
              <span className="brand-title">SYVORAH</span>
              <span className="brand-tag">Ventures</span>
            </div>
          </div>
          <button className="drawer-close" id="drawer-close" aria-label="Close Menu" onClick={closeDrawer}>
            <X size={22} />
          </button>
        </div>

        <ul className="drawer-links">
          <li><a href="/" className={`drawer-link ${currentPage === 'home' && activeSection === 'hero' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'home', 'hero')}>Home</a></li>
          <li><a href="/about" className={`drawer-link ${currentPage === 'about' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'about')}>About</a></li>
          <li><a href="/services" className={`drawer-link ${currentPage === 'services' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'services')}>Services</a></li>
          <li><a href="/#why-us" className={`drawer-link ${currentPage === 'home' && activeSection === 'why-us' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'home', 'why-us')}>Why Choose Us</a></li>
          <li><a href="/#process" className={`drawer-link ${currentPage === 'home' && activeSection === 'process' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'home', 'process')}>Our Process</a></li>
          <li><a href="/work" className={`drawer-link ${currentPage === 'work' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'work')}>Explore Works</a></li>
          <li><a href="/team" className={`drawer-link ${currentPage === 'team' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'team')}>Our Team</a></li>
          <li><a href="/#guarantee" className={`drawer-link ${currentPage === 'home' && activeSection === 'guarantee' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'home', 'guarantee')}>Why Trust Us</a></li>
          <li><a href="/contact" className={`drawer-link ${currentPage === 'contact' ? 'active' : ''}`} onClick={(e) => handleNavClick(e, 'contact')}>Contact</a></li>
        </ul>

        <div className="drawer-footer">
          <a href="tel:8531807705" className="btn btn-primary w-full drawer-cta" onClick={closeDrawer}>
            <Phone size={18} />
            <span>Call Now: 8531807705</span>
          </a>
          <a
            href="https://wa.me/918531807705?text=Hello%20Night%20Owls%20Studio,%20I%20want%20to%20engineer%20my%20digital%20presence."
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-whatsapp w-full"
            onClick={closeDrawer}
          >
            <MessageCircle size={18} />
            <span>Chat on WhatsApp</span>
          </a>
        </div>
      </div>

      <div className={`drawer-backdrop ${drawerOpen ? 'open' : ''}`} onClick={closeDrawer} aria-hidden={!drawerOpen}></div>
    </>
  );
}
