import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import type { FieldErrors } from '../services/api';
import { validateLoginInput } from '../utils/validation';

export function LoginPage() {
  const { login, submitting, error, fieldErrors: serverFieldErrors, clearError } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [clientFieldErrors, setClientFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    clearError();
  }, [clearError]);

  const fieldErrors = { ...serverFieldErrors, ...clientFieldErrors };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    clearError();

    const validation = validateLoginInput({ email, password });
    if (!validation.ok) {
      setClientFieldErrors(validation.fieldErrors);
      return;
    }

    setClientFieldErrors({});
    const result = await login(validation.data.email, validation.data.password);
    if (result.ok) {
      if (result.user.hasStar) {
        navigate('/', { state: { trackMyStar: true } });
      } else {
        navigate('/create');
      }
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-center">
        <form className="panel auth-form" onSubmit={handleSubmit} noValidate>
          <h1>Log in</h1>
          <p className="muted-text">Return to your star in the galaxy.</p>

          <label className="field">
            <span>Email</span>
            <input
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (clientFieldErrors.email) {
                  setClientFieldErrors((prev) => ({ ...prev, email: '' }));
                }
              }}
              placeholder="you@example.com"
              autoComplete="email"
              aria-invalid={Boolean(fieldErrors.email)}
            />
            {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
          </label>

          <label className="field">
            <span>Password</span>
            <input
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (clientFieldErrors.password) {
                  setClientFieldErrors((prev) => ({ ...prev, password: '' }));
                }
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          </label>

          {error && !Object.keys(serverFieldErrors).length && (
            <p className="error-text" role="alert">{error}</p>
          )}

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            {submitting ? 'Logging in...' : 'Log in'}
          </button>

          <p className="muted-text form-footer">
            New here? <Link to="/signup">Create an account</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
