import React, { useState, useEffect, useRef } from 'react';
import { Crown, Target, Search, Share2, Film, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getResponsiveWebpSrcSet, parsePhotoFrame, getPhotoFrameImgStyle } from '../lib/imageUrlUtils';
import { useSpotlightDelegation } from '../lib/motion';
import { AnimatedNumber } from './motion/MotionPrimitives';

// Helper to map DB icon name to Lucide component
const getIcon = (iconName) => {
  switch (iconName) {
    case 'Crown': return Crown;
    case 'Target': return Target;
    case 'Search': return Search;
    case 'Share2': return Share2;
    case 'Film': return Film;
    default: return Crown;
  }
};

function TeamCard({ member, CardHeadingTag = 'h3' }) {
  const IconComponent = member.icon;
  const webpSrcSet = getResponsiveWebpSrcSet(member.image);

  return (
    <div className="team-card team-carousel-card is-visible">
      {/* Department Badge */}
      <span className="team-dept-pill">{member.dept}</span>

      {/* Avatar Frame with Silver Metallic Ring */}
      <div className="team-avatar-wrap">
        <div className="team-avatar-clip">
          <picture style={{ display: 'contents' }}>
            {webpSrcSet && (
              <source type="image/webp" srcSet={webpSrcSet} sizes="140px" />
            )}
            <img
              src={member.image}
              alt={`${member.name} - ${member.role}`}
              className="team-avatar-img"
              style={getPhotoFrameImgStyle(member.frame)}
              loading="eager"
              decoding="async"
              draggable={false}
              width="140"
              height="140"
              onError={(e) => {
                e.currentTarget.src = '/assets/images/placeholder.jpg';
                e.currentTarget.onerror = null;
              }}
            />
          </picture>
        </div>
        <div className="team-badge-icon" aria-label={member.role}>
          <IconComponent size={16} />
        </div>
      </div>

      {/* Card Content & Readable Typography */}
      <div className="team-card-content">
        <CardHeadingTag className="team-member-name">{member.name}</CardHeadingTag>

        <div className="team-role-wrap">
          <span className="team-member-role">{member.role}</span>
        </div>

        <p className="team-member-bio">{member.bio}</p>
      </div>
    </div>
  );
}

let cachedTeamMembers = null;

export default function Team({ isStandalonePage = false }) {
  const HeadingTag = isStandalonePage ? 'h1' : 'h2';
  const CardHeadingTag = isStandalonePage ? 'h2' : 'h3';
  const [members, setMembers] = useState(() => cachedTeamMembers || []);
  const [loading, setLoading] = useState(() => !cachedTeamMembers);
  const [activeIndex, setActiveIndex] = useState(0);
  const [scrollEdges, setScrollEdges] = useState({ atStart: true, atEnd: false });
  const [isDragging, setIsDragging] = useState(false);

  const sectionRef = useRef(null);
  const trackWrapperRef = useRef(null);
  const animFrameRef = useRef(null);
  const dragStateRef = useRef({ active: false, startX: 0, startScrollLeft: 0 });

  useSpotlightDelegation(trackWrapperRef, '.team-card');

  useEffect(() => {
    const fetchTeam = async () => {
      try {
        const { data, error } = await supabase
          .from('team_members')
          .select('*')
          .eq('status', 'PUBLISHED')
          .order('display_order', { ascending: true });

        if (error) {
          console.error('Error fetching team members from Supabase:', error);
          return;
        }

        if (data) {
          const mappedData = data.map((dbMember) => {
            const rawImg = dbMember.image_url || '/assets/images/placeholder.jpg';
            const frame = parsePhotoFrame(rawImg);

            return {
              id: dbMember.id || dbMember.name,
              name: dbMember.name,
              role: dbMember.role,
              dept: dbMember.department || 'The Syvorah Ventures Team',
              bio: dbMember.bio,
              image: frame.cleanUrl,
              frame,
              icon: getIcon(dbMember.icon)
            };
          });
          cachedTeamMembers = mappedData;
          setMembers(mappedData);
        }
      } catch (err) {
        console.error('Exception fetching team:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTeam();
  }, []);

  const syncScrollMetrics = () => {
    const container = trackWrapperRef.current;
    if (!container || members.length === 0) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const currentLeft = container.scrollLeft;
    setScrollEdges({
      atStart: currentLeft <= 2,
      atEnd: maxScroll <= 2 || currentLeft >= maxScroll - 2
    });

    const cards = container.querySelectorAll('.team-carousel-card');
    if (!cards.length) return;

    if (currentLeft >= maxScroll - 2 && maxScroll > 2) {
      setActiveIndex(members.length - 1);
      return;
    }

    const leftEdge = currentLeft + 24;
    let closestIdx = 0;
    let minDistance = Infinity;

    cards.forEach((card, idx) => {
      const dist = Math.abs(card.offsetLeft - leftEdge);
      if (dist < minDistance) {
        minDistance = dist;
        closestIdx = idx;
      }
    });

    if (closestIdx !== activeIndex) {
      setActiveIndex(closestIdx);
    }
  };

  useEffect(() => {
    const timer = setTimeout(syncScrollMetrics, 60);
    window.addEventListener('resize', syncScrollMetrics, { passive: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('resize', syncScrollMetrics);
    };
  }, [members.length]);

  useEffect(() => {
    return () => {
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
    };
  }, []);

  const smoothScrollTo = (targetX, duration = 340) => {
    const container = trackWrapperRef.current;
    if (!container) return;

    const maxScroll = Math.max(0, container.scrollWidth - container.clientWidth);
    const clampedTarget = Math.min(maxScroll, Math.max(0, targetX));

    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }

    const startX = container.scrollLeft;
    const distance = clampedTarget - startX;
    if (Math.abs(distance) < 0.5) return;

    const startTime = performance.now();
    const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      container.scrollLeft = startX + distance * easeOutCubic(progress);

      if (progress < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        container.scrollLeft = clampedTarget;
        animFrameRef.current = null;
      }
    };

    animFrameRef.current = requestAnimationFrame(step);
  };

  const handleNext = () => {
    const container = trackWrapperRef.current;
    if (!container) return;
    const cards = container.querySelectorAll('.team-carousel-card');
    if (!cards.length) return;
    const cardStep = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 284;
    smoothScrollTo(container.scrollLeft + cardStep);
  };

  const handlePrev = () => {
    const container = trackWrapperRef.current;
    if (!container) return;
    const cards = container.querySelectorAll('.team-carousel-card');
    if (!cards.length) return;
    const cardStep = cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : 284;
    smoothScrollTo(container.scrollLeft - cardStep);
  };

  // Manual mouse click-and-drag horizontal scroll (no auto-scroll, no continuous loop)
  const handlePointerDown = (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const container = trackWrapperRef.current;
    if (!container) return;
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startScrollLeft: container.scrollLeft
    };
    setIsDragging(true);
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {}
  };

  const handlePointerMove = (e) => {
    if (!dragStateRef.current.active || !trackWrapperRef.current) return;
    const dx = e.clientX - dragStateRef.current.startX;
    trackWrapperRef.current.scrollLeft = dragStateRef.current.startScrollLeft - dx;
  };

  const handlePointerUp = (e) => {
    if (!dragStateRef.current.active) return;
    dragStateRef.current.active = false;
    setIsDragging(false);
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {}
  };

  const totalDisplayNum = String(members.length).padStart(2, '0');

  return (
    <section id="team" ref={sectionRef} className="section light-theme bg-light">
      <div className="container">
        {/* Section Header with Manual Scroll Controls */}
        <div className="team-header-wrapper">
          <div className="text-center section-header">
            <div className="section-badge">Leadership &amp; Core Collective</div>
            <HeadingTag className="section-title">Meet The Syvorah Ventures Team</HeadingTag>
            <p className="section-description">
              Dedicated builders, designers, and strategists working hard so your business commands real authority online.
            </p>
          </div>

          {members.length > 1 && (
            <div className="team-carousel-nav" aria-label="Team carousel navigation">
              <button
                type="button"
                className="carousel-arrow-btn prev-btn"
                onClick={handlePrev}
                disabled={scrollEdges.atStart}
                style={scrollEdges.atStart ? { opacity: 0.45, cursor: 'default' } : undefined}
                aria-label="Previous team member"
                title="Previous Member"
              >
                <ChevronLeft size={20} />
              </button>
              <div className="carousel-counter-badge" aria-live="polite">
                <span className="counter-current">
                  <AnimatedNumber value={activeIndex + 1} padStart={2} duration={220} />
                </span>
                <span className="counter-sep">/</span>
                <span className="counter-total">{totalDisplayNum}</span>
              </div>
              <button
                type="button"
                className="carousel-arrow-btn next-btn"
                onClick={handleNext}
                disabled={scrollEdges.atEnd}
                style={scrollEdges.atEnd ? { opacity: 0.45, cursor: 'default' } : undefined}
                aria-label="Next team member"
                title="Next Member"
              >
                <ChevronRight size={20} />
              </button>
            </div>
          )}
        </div>

        {/* Manual Horizontal Scrollable Team Track (Left-to-Right, Non-Continuous) */}
        <div
          ref={trackWrapperRef}
          className={`team-marquee-wrapper ${isDragging ? 'is-dragging' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onScroll={syncScrollMetrics}
          aria-label="Team members horizontal scrollable list"
        >
          <div className="team-marquee-track">
            {loading && members.length === 0 ? (
              [0, 1, 2, 3, 4].map((idx) => (
                <div key={`team-skel-${idx}`} className="team-card team-carousel-card is-visible" aria-hidden="true" style={{ minHeight: '340px' }}>
                  <div className="skeleton-pulse" style={{ width: '110px', height: '24px', borderRadius: '999px', margin: '0 auto 1.25rem', background: 'rgba(0,0,0,0.06)' }} />
                  <div className="skeleton-pulse" style={{ width: '124px', height: '124px', borderRadius: '50%', margin: '0 auto 1.25rem', background: 'rgba(0,0,0,0.08)' }} />
                  <div className="skeleton-pulse" style={{ width: '65%', height: '22px', borderRadius: '6px', margin: '0 auto 0.65rem', background: 'rgba(0,0,0,0.08)' }} />
                  <div className="skeleton-pulse" style={{ width: '48%', height: '16px', borderRadius: '6px', margin: '0 auto 1rem', background: 'rgba(0,0,0,0.05)' }} />
                  <div className="skeleton-pulse" style={{ width: '90%', height: '48px', borderRadius: '8px', margin: '0 auto', background: 'rgba(0,0,0,0.04)' }} />
                </div>
              ))
            ) : (
              members.map((member) => (
                <TeamCard
                  key={member.id}
                  member={member}
                  CardHeadingTag={CardHeadingTag}
                />
              ))
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
