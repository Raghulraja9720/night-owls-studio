import React, { useEffect, useState, Suspense, lazy } from 'react';
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import AdminLayout from './layouts/AdminLayout';
import Login from './pages/Login';
import CinematicLoader from '../components/CinematicLoader';
import { applyAdminSeo } from '../lib/seo';
import './admin.css';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Work = lazy(() => import('./pages/Work'));
const ProjectEditor = lazy(() => import('./pages/ProjectEditor'));
const Services = lazy(() => import('./pages/Services'));
const ServiceEditor = lazy(() => import('./pages/ServiceEditor'));
const Team = lazy(() => import('./pages/Team'));
const TeamMemberEditor = lazy(() => import('./pages/TeamMemberEditor'));
const Inquiries = lazy(() => import('./pages/Inquiries'));
const Media = lazy(() => import('./pages/Media'));
const Activity = lazy(() => import('./pages/Activity'));
const Settings = lazy(() => import('./pages/Settings'));
const Profile = lazy(() => import('./pages/Profile'));
const Messages = lazy(() => import('./pages/Messages'));
const MetaAds = lazy(() => import('./pages/MetaAds'));
const MetaAdEditor = lazy(() => import('./pages/MetaAdEditor'));

// Play cinematic brand intro once per SPA runtime on Admin entry
let hasPlayedAdminIntro = false;

function AdminBrandedLoadingScreen() {
  return (
    <div className="admin-loading-screen" role="status" aria-live="polite" aria-label="Loading The Syvorah Ventures Admin">
      <div className="admin-loader-card">
        <div className="admin-wheel-spinner" aria-hidden="true">
          <img src="/assets/logo/syvorah-wheel-layer.webp" alt="" className="admin-wheel-spin-layer" width="56" height="56" />
          <img src="/assets/logo/syvorah-anchor-layer.webp" alt="" className="admin-anchor-static-layer" width="56" height="56" />
        </div>
        <span className="admin-loader-title">THE SYVORAH VENTURES</span>
        <span className="admin-loader-sub">Loading Admin CMS...</span>
      </div>
    </div>
  );
}

export default function AdminApp() {
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showIntro, setShowIntro] = useState(() => {
    if (typeof window === 'undefined') return false;
    return !hasPlayedAdminIntro;
  });
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    applyAdminSeo();
  }, [location.pathname]);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <>
      {showIntro && (
        <CinematicLoader
          onComplete={() => {
            hasPlayedAdminIntro = true;
            setShowIntro(false);
          }}
        />
      )}

      {loading ? (
        <AdminBrandedLoadingScreen />
      ) : !session && location.pathname !== '/admin/login' ? (
        <Navigate to="/admin/login" replace />
      ) : session && location.pathname === '/admin/login' ? (
        <Navigate to="/admin" replace />
      ) : (
        <Suspense fallback={<AdminBrandedLoadingScreen />}>
          <Routes>
            <Route path="login" element={<Login />} />
            <Route path="/" element={<AdminLayout session={session} />}>
              <Route index element={<Dashboard />} />
              <Route path="work" element={<Work />} />
              <Route path="work/new" element={<ProjectEditor />} />
              <Route path="work/:id" element={<ProjectEditor />} />
              <Route path="meta-ads" element={<MetaAds />} />
              <Route path="meta-ads/new" element={<MetaAdEditor />} />
              <Route path="meta-ads/:id" element={<MetaAdEditor />} />
              <Route path="services" element={<Services />} />
              <Route path="services/new" element={<ServiceEditor />} />
              <Route path="services/:id" element={<ServiceEditor />} />
              <Route path="team" element={<Team />} />
              <Route path="team/new" element={<TeamMemberEditor />} />
              <Route path="team/:id" element={<TeamMemberEditor />} />
              <Route path="inquiries" element={<Inquiries />} />
              <Route path="media" element={<Media />} />
              <Route path="messages" element={<Messages />} />
              <Route path="activity" element={<Activity />} />
              <Route path="settings" element={<Settings />} />
              <Route path="profile" element={<Profile />} />
            </Route>
          </Routes>
        </Suspense>
      )}
    </>
  );
}
