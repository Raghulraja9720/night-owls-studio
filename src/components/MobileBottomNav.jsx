import React from 'react';
import { useLocation } from 'react-router-dom';
import { Home, Layers, Briefcase, Users, Mail } from 'lucide-react';

export default function MobileBottomNav({ currentPage, onNavigate }) {
  const location = useLocation();
  const currentHash = location.hash;

  const handleNavClick = (e, page, section = '') => {
    e.preventDefault();
    if (onNavigate) {
      onNavigate(page, section);
    }
  };

  return (
    <nav className="mobile-bottom-nav" aria-label="Mobile quick navigation">
      <a 
        href="/" 
        className={`mobile-nav-item ${currentPage === 'home' && (!currentHash || currentHash === '#hero') ? 'active' : ''}`}
        onClick={(e) => handleNavClick(e, 'home', 'hero')}
      >
        <div className="mobile-nav-inner">
          <Home size={20} />
          <span>Home</span>
        </div>
      </a>
      
      <a 
        href="/services" 
        className={`mobile-nav-item ${currentPage === 'services' || (currentPage === 'home' && currentHash === '#services') ? 'active' : ''}`}
        onClick={(e) => handleNavClick(e, 'services')}
      >
        <div className="mobile-nav-inner">
          <Layers size={20} />
          <span>Services</span>
        </div>
      </a>
      
      <a 
        href="/work" 
        className={`mobile-nav-item ${currentPage === 'work' ? 'active' : ''}`}
        onClick={(e) => handleNavClick(e, 'work')}
      >
        <div className="mobile-nav-inner">
          <Briefcase size={20} />
          <span>Work</span>
        </div>
      </a>
      
      <a 
        href="/team" 
        className={`mobile-nav-item ${currentPage === 'team' || (currentPage === 'home' && currentHash === '#team') ? 'active' : ''}`}
        onClick={(e) => handleNavClick(e, 'team')}
      >
        <div className="mobile-nav-inner">
          <Users size={20} />
          <span>Team</span>
        </div>
      </a>
      
      <a 
        href="/contact" 
        className={`mobile-nav-item ${currentPage === 'contact' || (currentPage === 'home' && currentHash === '#contact') ? 'active' : ''}`}
        onClick={(e) => handleNavClick(e, 'contact')}
      >
        <div className="mobile-nav-inner">
          <Mail size={20} />
          <span>Contact</span>
        </div>
      </a>
    </nav>
  );
}
