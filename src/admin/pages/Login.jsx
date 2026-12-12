import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { MorphIcon } from '../../components/motion/MotionPrimitives';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setError(error.message);
      setLoading(false);
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="admin-login-container">
      <div className="admin-login-card">
        <div className="admin-login-header">
          <div className="admin-login-logo-wrap">
            <picture>
              <source type="image/webp" srcSet="/assets/logo/syvorah-logo-80.webp 1x, /assets/logo/syvorah-logo-112.webp 2x" />
              <img src="/assets/logo/syvorah-logo.png" alt="The Syvorah Ventures Emblem" className="admin-login-logo-img" width="64" height="64" />
            </picture>
          </div>
          <h1 className="admin-login-brand">THE SYVORAH VENTURES</h1>
          <p className="admin-login-subtitle">Sign in to Admin CMS</p>
        </div>

        {error && <div className="admin-error-message">{error}</div>}

        <form className="admin-login-form" onSubmit={handleLogin}>
          <div className="admin-form-group">
            <label htmlFor="email">Email Address</label>
            <input
              id="email"
              type="email"
              className="admin-input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter admin email"
              required
            />
          </div>

          <div className="admin-form-group">
            <label htmlFor="password">Password</label>
            <div className="admin-password-wrap">
              <input
                id="password"
                type={showPassword ? 'text' : 'password'}
                className="admin-input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                required
              />
              <button
                type="button"
                className="admin-password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                <MorphIcon
                  active={showPassword}
                  inactiveIcon={<Eye size={18} />}
                  activeIcon={<EyeOff size={18} />}
                />
              </button>
            </div>
          </div>

          <button type="submit" className="admin-login-btn" disabled={loading}>
            {loading ? <Loader2 className="animate-spin" style={{ margin: '0 auto', display: 'block' }} size={20} /> : 'Sign In'}
          </button>
        </form>
      </div>
    </div>
  );
}
