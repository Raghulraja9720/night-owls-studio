import React, { useState, useEffect, useRef } from 'react';
import { Crown, Target, Search, Share2, Film } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { getResponsiveWebpSrcSet, parsePhotoFrame, getPhotoFrameImgStyle } from '../lib/imageUrlUtils';
import { useSpotlightDelegation } from '../lib/motion';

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

export default function Team({ isStandalonePage = false }) {
  const HeadingTag = isStandalonePage ? 'h1' : 'h2';
  const CardHeadingTag = isStandalonePage ? 'h2' : 'h3';
  const [isVisible, setIsVisible] = useState(false);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const sectionRef = useRef(null);
  const gridRef = useRef(null);
  useSpotlightDelegation(gridRef, '.team-card');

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
          const mappedData = data.map(dbMember => {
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
              skills: dbMember.skills || [],
              icon: getIcon(dbMember.icon)
            };
          });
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

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.1, rootMargin: '0px 0px -40px 0px' }
    );

    if (sectionRef.current) {
      observer.observe(sectionRef.current);
    }

    return () => observer.disconnect();
  }, []);

  return (
    <section id="team" ref={sectionRef} className="section light-theme bg-light">
      <div className="container">
        {/* Section Header */}
        <div className="text-center section-header">
          <div className="section-badge">Leadership &amp; Core Collective</div>
          <HeadingTag className="section-title">Meet The Syvorah Ventures Team</HeadingTag>
          <p className="section-description">
            Dedicated builders, designers, and strategists working hard so your business commands real authority online.
          </p>
        </div>

        {/* Team Grid */}
        <div ref={gridRef} className="team-grid">
          {loading && members.length === 0 ? (
            [0, 1, 2, 3, 4].map((idx) => (
              <div key={`team-skel-${idx}`} className="team-card is-visible" aria-hidden="true" style={{ minHeight: '360px' }}>
                <div className="skeleton-pulse" style={{ width: '110px', height: '24px', borderRadius: '999px', margin: '0 auto 1.25rem', background: 'rgba(0,0,0,0.06)' }} />
                <div className="skeleton-pulse" style={{ width: '124px', height: '124px', borderRadius: '50%', margin: '0 auto 1.25rem', background: 'rgba(0,0,0,0.08)' }} />
                <div className="skeleton-pulse" style={{ width: '65%', height: '22px', borderRadius: '6px', margin: '0 auto 0.65rem', background: 'rgba(0,0,0,0.08)' }} />
                <div className="skeleton-pulse" style={{ width: '48%', height: '16px', borderRadius: '6px', margin: '0 auto 1rem', background: 'rgba(0,0,0,0.05)' }} />
                <div className="skeleton-pulse" style={{ width: '90%', height: '48px', borderRadius: '8px', margin: '0 auto', background: 'rgba(0,0,0,0.04)' }} />
              </div>
            ))
          ) : (
          members.map((member, index) => {
            const IconComponent = member.icon;
            const webpSrcSet = getResponsiveWebpSrcSet(member.image);

            return (
              <div
                key={member.id || member.name}
                className={`team-card ${isVisible ? 'is-visible' : ''}`}
                style={{ '--delay': `${index * 110}ms` }}
              >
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
                        loading="lazy"
                        decoding="async"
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

                  {/* Skills Chips */}
                  <div className="team-skills">
                    {member.skills.map((skill, sIdx) => (
                      <span key={sIdx} className="skill-tag">
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            );
          })
          )}
        </div>
      </div>
    </section>
  );
}
