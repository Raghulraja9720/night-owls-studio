import React, { useEffect, useState, useRef } from 'react';
import { ArrowLeft, Sparkles, MessageCircle, ArrowRight, ShieldCheck, Zap } from 'lucide-react';
import Portfolio from './Portfolio';
import SilverWaveBackground from './SilverWaveBackground';
import { useSpotlightDelegation } from '../lib/motion';
import { MagneticWrap } from './motion/MotionPrimitives';

export default function WorksPage({ onSelectProject, onRequestProject, onBackHome, onBackToProcess }) {
  const ctaWrapRef = useRef(null);
  useSpotlightDelegation(ctaWrapRef, '.works-cta-card', { dark: true });
  const [activeTab, setActiveTab] = useState(() => {
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.replace('#', '');
      return hash === 'website' || hash === 'metaAds' ? hash : null;
    }
    return null;
  });

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    
    const handleHashChange = () => {
      const hash = window.location.hash.replace('#', '');
      if (hash === 'website' || hash === 'metaAds') {
        setActiveTab(hash);
      } else if (!hash) {
        setActiveTab(null);
      }
    };
    window.addEventListener('hashchange', handleHashChange);
    handleHashChange(); // Run once on mount
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  const handleBack = onBackToProcess || onBackHome;

  return (
    <div className="works-page">
      {/* Works Page Header */}
      {activeTab === 'website' && (
      <section className="works-page-hero">
        <SilverWaveBackground variant="works-web" />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="works-breadcrumb">
            <button
              type="button"
              className="breadcrumb-back-btn"
              onClick={() => setActiveTab(null)}
              aria-label="Back to Work"
            >
              <ArrowLeft size={18} />
              <span>Back to Work</span>
            </button>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Website Development</span>
          </div>

          <div className="works-hero-content text-center">
            <div className="section-badge">
              <Sparkles size={13} style={{ marginRight: '6px' }} />
              <span>Client Works &amp; Case Studies</span>
            </div>

            <h1 className="works-page-headline">
              Engineered Digital Flagships &amp; <br />
              <span className="text-gradient-metallic">High-Conversion Web Systems</span>
            </h1>

            <p className="works-hero-subline max-w-2xl mx-auto">
              Explore our portfolio of custom-architected websites, web applications, and landing pages designed to load instantly, command authority, and turn visitors into paying clients.
            </p>

            {/* Quick Benchmark Pills */}
            <div className="works-benchmarks-strip">
              <div className="benchmark-pill">
                <Zap size={14} className="text-graphite" />
                <span>Sub-Second First Paint</span>
              </div>
              <div className="benchmark-pill">
                <ShieldCheck size={14} className="text-graphite" />
                <span>Zero-Bloat React Architecture</span>
              </div>
              <div className="benchmark-pill">
                <Sparkles size={14} className="text-graphite" />
                <span>Bespoke Design Systems</span>
              </div>
            </div>
          </div>
        </div>
      </section>
      )}

      {activeTab === 'metaAds' && (
      <section className="works-page-hero">
        <SilverWaveBackground variant="works-meta" />
        <div className="container" style={{ position: 'relative', zIndex: 2 }}>
          <div className="works-breadcrumb" style={{ paddingTop: '2rem' }}>
            <button
              type="button"
              className="breadcrumb-back-btn"
              onClick={() => setActiveTab(null)}
              aria-label="Back to Work"
            >
              <ArrowLeft size={18} />
              <span>Back to Work</span>
            </button>
            <span className="breadcrumb-separator">/</span>
            <span className="breadcrumb-current">Meta Ads</span>
          </div>

          <div className="works-hero-content text-center">
            <div className="section-badge">
              <Sparkles size={13} style={{ marginRight: '6px' }} />
              <span>Digital Advertising</span>
            </div>

            <h1 className="works-page-headline">
              High-Converting <br />
              <span className="text-gradient-metallic">Meta Ads Creatives</span>
            </h1>

            <p className="works-hero-subline max-w-2xl mx-auto">
              Explore our gallery of engaging Facebook and Instagram advertising videos designed to capture attention and drive conversions.
            </p>
          </div>
        </div>
      </section>
      )}

      {/* Portfolio Showcase Grid & Filter Tabs */}
      <Portfolio
        onSelectProject={onSelectProject}
        onRequestProject={onRequestProject}
        isStandalonePage={true}
        activeTab={activeTab}
        onTabChange={setActiveTab}
      />

      {/* Works Page Bottom CTA */}
      <section className="works-bottom-cta">
        <div ref={ctaWrapRef} className="container">
          <div className="works-cta-card">
            <div className="works-cta-text">
              <span className="section-badge badge-dark">Let's Build Together</span>
              <h2 className="works-cta-title">Need A High-Performing Website For Your Business?</h2>
              <p className="works-cta-desc">
                We analyze your requirements and architect a modern, responsive website tailored to your exact commercial goals within 24 hours.
              </p>
            </div>

            <div className="works-cta-actions">
              <MagneticWrap
                as="button"
                type="button"
                className="btn btn-white btn-lg"
                onClick={() => onRequestProject('Website Development')}
              >
                <span>Book Free Consultation</span>
                <ArrowRight size={18} />
              </MagneticWrap>

              <a
                href="https://wa.me/918531807705?text=Hello%20Night%20Owls%20Studio,%20I%20saw%20your%20works%20and%20want%20to%20discuss%20a%20project."
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-secondary-dark btn-lg"
              >
                <MessageCircle size={18} />
                <span>Chat on WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
