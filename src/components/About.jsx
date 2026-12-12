import React, { useRef } from 'react';
import { Clock4, MessageSquareHeart, ShieldCheck, Briefcase, Sparkles, Armchair, Laptop, ShoppingBag } from 'lucide-react';
import { useSpotlightDelegation } from '../lib/motion';

export default function About({ isStandalonePage = false }) {
  const HeadingTag = isStandalonePage ? 'h1' : 'h2';
  const CardHeadingTag = isStandalonePage ? 'h2' : 'h3';
  const gridRef = useRef(null);
  useSpotlightDelegation(gridRef, '.about-card');
  return (
    <section id="about" className="section light-theme bg-white">
      <div className="container">
        <div className="text-center section-header">
          <div className="section-badge">About The Syvorah Ventures</div>
          <HeadingTag className="section-title">A Focused Engineering Collective Built for Real-World Impact</HeadingTag>
          <p className="section-description">
            We partner with ambitious founders and business leaders to engineer authoritative digital flagships that marry aesthetic prestige with uncompromised technical performance.
          </p>
        </div>

        <div ref={gridRef} className="about-grid">
          <div className="about-card">
            <div className="about-icon-box"><Clock4 size={24} /></div>
            <CardHeadingTag className="about-card-title">We Build While You Sleep</CardHeadingTag>
            <p className="about-card-text">
              You steer your business operations. Our agile collective architects, tests, and deploys your digital properties so you wake up to live milestones and inbound inquiries.
            </p>
          </div>

          <div className="about-card">
            <div className="about-icon-box"><MessageSquareHeart size={24} /></div>
            <CardHeadingTag className="about-card-title">We Help You Get Found</CardHeadingTag>
            <p className="about-card-text">
              We provide SEO, Meta Ads, and social media marketing to help your business reach the right audience.
            </p>
          </div>

          <div className="about-card">
            <div className="about-icon-box"><ShieldCheck size={24} /></div>
            <CardHeadingTag className="about-card-title">We Make Your Brand Stand Out</CardHeadingTag>
            <p className="about-card-text">
              We create engaging social media content and professional video editing to give your business a strong online presence.
            </p>
          </div>
        </div>

        {/* Industries We Support */}
        <div className="industries-strip">
          <span className="industries-label">Industries We Specialize In:</span>
          <div className="industries-tags">
            <span className="ind-pill"><Briefcase size={14} /> Enterprise &amp; Advisory</span>
            <span className="ind-pill"><Sparkles size={14} /> Luxury &amp; Artisanal Brands</span>
            <span className="ind-pill"><Armchair size={14} /> Architecture &amp; Living</span>
            <span className="ind-pill"><Laptop size={14} /> FinTech &amp; High-Growth Startups</span>
            <span className="ind-pill"><ShoppingBag size={14} /> Modern Digital Commerce</span>
          </div>
        </div>
      </div>
    </section>
  );
}
