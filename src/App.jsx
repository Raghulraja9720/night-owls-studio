import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import PublicApp from './PublicApp';
import { useKeyboardPressFeedback } from './lib/motion';

const AdminApp = lazy(() => import('./admin/AdminApp'));

function AdminChunkFallback() {
  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: '#EDEDED',
        color: '#1A1A1A',
        gap: '0.85rem',
        fontFamily: 'Inter, system-ui, sans-serif'
      }}
      role="status"
      aria-live="polite"
    >
      <img
        src="/assets/logo/syvorah-logo-112.webp"
        alt="The Syvorah Ventures"
        width="56"
        height="56"
        style={{ animation: 'spinSlow 2.4s linear infinite' }}
      />
      <span style={{ fontSize: '0.8rem', letterSpacing: '0.16em', fontWeight: 600 }}>
        THE SYVORAH VENTURES
      </span>
    </div>
  );
}

export default function App() {
  useKeyboardPressFeedback();
  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/admin/*"
          element={
            <Suspense fallback={<AdminChunkFallback />}>
              <AdminApp />
            </Suspense>
          }
        />
        <Route path="*" element={<PublicApp />} />
      </Routes>
    </BrowserRouter>
  );
}
