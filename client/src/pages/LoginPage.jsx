import { useEffect, useState } from 'react';
import { checkAuth, loginAdmin, setToken } from '../api/client';
import { Link, useRouter } from '../context/RouterContext';
import './Admin.scss';

export default function LoginPage() {
  const { navigate } = useRouter();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    checkAuth().then((session) => {
      if (session) navigate('/admin');
    });
  }, [navigate]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await loginAdmin(username.trim(), password);
      setToken(data.token);
      navigate('/admin');
    } catch (err) {
      setError(err.message || 'Could not sign in');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="login-page page-enter">
      <div className="login-card">
        <div>
          <span className="eyebrow">Owner Access</span>
          <h1>Admin Sign In</h1>
          <p>Log in to edit menu items, specials, hero copy, grains, about, FAQ, and contact links.</p>
        </div>

        {error && <div className="login-card__error" role="alert">{error}</div>}

        <form className="admin-form" onSubmit={handleSubmit}>
          <div className="admin-field">
            <label htmlFor="admin-user">Username</label>
            <input
              id="admin-user"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="admin"
              required
            />
          </div>

          <div className="admin-field">
            <label htmlFor="admin-pass">Password</label>
            <input
              id="admin-pass"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              required
            />
          </div>

          <button type="submit" className="btn-pill btn-pill--primary" disabled={loading} style={{ width: '100%', paddingBlock: 14 }}>
            {loading ? 'Signing in...' : 'Sign In to Admin →'}
          </button>
        </form>

        <div className="login-card__hint">
          Default: <strong>admin</strong> / <strong>bakehouse2026</strong><br />
          Change via <code>ADMIN_USER</code> and <code>ADMIN_PASSWORD</code> in <code>server/.env</code>.
        </div>

        <Link to="/" className="btn-pill btn-pill--outline" style={{ width: '100%' }}>
          ← Back to Website
        </Link>
      </div>
    </main>
  );
}
