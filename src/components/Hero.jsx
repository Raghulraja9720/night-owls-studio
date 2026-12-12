import React, { useRef } from 'react';
import { ArrowUpRight, LayoutGrid, Code2, Target, Sparkles, Check } from 'lucide-react';
import SilverWaveBackground from './SilverWaveBackground';
import MetallicLogo3D from './MetallicLogo3D';
import { trackSeoEvent } from '../lib/analytics';
import { useSpotlightDelegation } from '../lib/motion';
import { MagneticWrap } from './motion/MotionPrimitives';

export default function Hero({ onExploreWorks, onBookConsultation }) {
  const heroRef = useRef(null);
  useSpotlightDelegation(heroRef, '.hero-card-frame');
  const handleConsultationClick = (e) => {
    e.preventDefault();
    trackSeoEvent('select_content', { content_type: 'cta_book_consultation' });
    if (onBookConsultation) {
      onBookConsultation();
      return;
    }
    const contactEl = document.getElementById('contact');
    if (contactEl) {
      const navHeight = document.getElementById('navbar')?.offsetHeight || 72;
      const targetPos = contactEl.getBoundingClientRect().top + window.pageYOffset - navHeight;
      window.scrollTo({ top: targetPos, behavior: 'smooth' });
    }
  };

  return (
    <section id="hero" ref={heroRef} className="hero-section syvorah-hero">
      <SilverWaveBackground variant="hero" />

      <div className="container hero-container">
        <div className="hero-content">
          <div className="hero-badge">
            <span className="badge-dot"></span>
            <span className="badge-text">⚡ Bespoke Digital Engineering Collective</span>
          </div>

          <h1 className="hero-headline">
            <span className="hero-headline-primary">Helping Businesses</span> <br />
            <span className="hero-headline-accent">Grow Online</span>
          </h1>

          <p className="hero-subline">
            We design professional websites, run effective digital ad campaigns, and create strong branding that helps businesses attract and connect with more customers.
          </p>

          <div className="hero-cta-group">
            <MagneticWrap
              as="a"
              href="#contact"
              className="btn btn-primary btn-lg glow-btn"
              onClick={handleConsultationClick}
              aria-label="Book Free Consultation"
            >
              <span>Book Free Consultation</span>
              <ArrowUpRight className="icon-md" />
            </MagneticWrap>
            <MagneticWrap
              as="a"
              href="/work"
              className="btn btn-secondary btn-lg"
              onClick={(e) => {
                if (onExploreWorks) {
                  e.preventDefault();
                  onExploreWorks();
                }
              }}
            >
              <LayoutGrid className="icon-md" />
              <span>Explore Sample Work</span>
            </MagneticWrap>
          </div>

          <div className="hero-metrics">
            <div className="metric-item">
              <span className="metric-value">24/7</span>
              <span className="metric-label">We Build While You Sleep</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-item">
              <span className="metric-value">&lt; 1.0s</span>
              <span className="metric-label">Lightning Page Speed</span>
            </div>
            <div className="metric-divider"></div>
            <div className="metric-item">
              <span className="metric-value">Direct</span>
              <span className="metric-label">Talk to Builders, Not Middlemen</span>
            </div>
          </div>
        </div>

        {/* Hero Brand Showcase Card */}
        <div className="hero-visual">
          <div className="hero-card-frame">
            <div className="hero-card-header">
              <div className="window-title">THE SYVORAH VENTURES</div>
              <div className="status-indicator">
                <span className="pulse-core"></span>
                <span className="status-label">Active</span>
              </div>
            </div>

            <div className="hero-card-body">
              <div className="owl-emblem-wrap">
                <MetallicLogo3D />
              </div>
              <div className="live-activity-box">
                <div className="activity-row">
                  <div className="activity-icon"><Code2 size={18} /></div>
                  <div className="activity-info">
                    <span className="activity-title">Website &amp; Web App Development</span>
                    <span className="activity-status">Modern, fast, and responsive websites and web applications built for businesses.</span>
                  </div>
                  <span className="activity-check"><Check size={16} /></span>
                </div>

                <div className="activity-row">
                  <div className="activity-icon"><Target size={18} /></div>
                  <div className="activity-info">
                    <span className="activity-title">Digital Marketing &amp; Lead Generation</span>
                    <span className="activity-status">SEO, Meta Ads, and marketing strategies that help businesses reach the right audience and generate enquiries.</span>
                  </div>
                  <span className="activity-check"><Check size={16} /></span>
                </div>

                <div className="activity-row">
                  <div className="activity-icon"><Sparkles size={18} /></div>
                  <div className="activity-info">
                    <span className="activity-title">Creative Design &amp; Content</span>
                    <span className="activity-status">Social media content, branding, and video editing that help businesses build a stronger online presence.</span>
                  </div>
                  <span className="activity-check"><Check size={16} /></span>
                </div>
              </div>
            </div>

            <div className="hero-card-footer">
              <span className="motto-code">&lt;/&gt; IDEAS. WEBSITES. MARKETING. GROWTH.</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
