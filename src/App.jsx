import { useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
} from 'firebase/auth';
import Home from './pages/Home';
import { ALLOWED_USERS, auth } from './firebase/firebaseConfig';

const INITIAL_FORM = {
  email: '',
  password: '',
};

function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [currentUser, setCurrentUser] = useState(null);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (!user) {
        setCurrentUser(null);
        setAuthLoading(false);
        return;
      }

      const allowedUser = ALLOWED_USERS.find(
        (entry) => entry.uid === user.uid && entry.email.toLowerCase() === user.email?.toLowerCase(),
      );

      if (!allowedUser) {
        setError('Access denied. This app is private to the two approved users.');
        await signOut(auth);
        setCurrentUser(null);
        setAuthLoading(false);
        return;
      }

      setCurrentUser(user);
      setError('');
      setAuthLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError('');

    const normalizedEmail = form.email.trim().toLowerCase();
    const allowedEntry = ALLOWED_USERS.find((user) => user.email.toLowerCase() === normalizedEmail);

    if (!allowedEntry) {
      setError('Only the two predefined users can sign in to this app.');
      setSubmitting(false);
      return;
    }

    try {
      await signInWithEmailAndPassword(auth, normalizedEmail, form.password);
      setForm(INITIAL_FORM);
    } catch (authError) {
      setError(authError.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await signOut(auth);
    } catch (logoutError) {
      setError(logoutError.message || 'Failed to log out.');
    }
  };

  if (authLoading) {
    return (
      <main className="auth-shell">
        <div className="auth-card">
          <h1>Us Status</h1>
          <p className="subtitle">Checking your private access...</p>
        </div>
      </main>
    );
  }

  if (currentUser) {
    return <Home currentUser={currentUser} onLogout={handleLogout} />;
  }

  return (
    <main className="auth-shell">
      <div className="auth-card">
        <p className="eyebrow">Private 2-User App</p>
        <h1>Us Status</h1>
        <p className="subtitle">Log in with your approved email to share live status updates.</p>

        <form className="auth-form" onSubmit={handleSubmit}>
          <label className="field">
            <span>Email</span>
            <input
              type="email"
              name="email"
              value={form.email}
              onChange={handleChange}
              placeholder="you@email.com"
              autoComplete="email"
              required
            />
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              name="password"
              value={form.password}
              onChange={handleChange}
              placeholder="Your password"
              autoComplete="current-password"
              minLength={6}
              required
            />
          </label>

          <button type="submit" className="primary-button" disabled={submitting}>
            {submitting ? 'Please wait...' : 'Log In'}
          </button>
        </form>

        {error ? <div className="error-banner">{error}</div> : null}
      </div>
    </main>
  );
}

export default App;
