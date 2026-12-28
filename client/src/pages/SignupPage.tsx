import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navbar } from '../components/Navbar';
import { useAuth } from '../hooks/useAuth';
import type { FieldErrors } from '../services/api';
import { validateSignupInput } from '../utils/validation';

export function SignupPage() {
  const { signup, submitting, error, fieldErrors: serverFieldErrors, clearError } = useAuth();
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

    const validation = validateSignupInput({ email, password });
    if (!validation.ok) {
      setClientFieldErrors(validation.fieldErrors);
      return;
    }

    setClientFieldErrors({});
    const result = await signup(validation.data.email, validation.data.password);
    if (result.ok) {
      navigate('/create');
    }
  };

  return (
    <div className="page-shell">
      <Navbar />
      <main className="page-center">
        <form className="panel auth-form" onSubmit={handleSubmit} noValidate>
          <h1>Sign up</h1>
          <p className="muted-text">Create an account to draw your star and leave a wish.</p>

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
              placeholder="Min 8 chars, include a letter & number"
              autoComplete="new-password"
              aria-invalid={Boolean(fieldErrors.password)}
            />
            {fieldErrors.password && <span className="field-error">{fieldErrors.password}</span>}
          </label>

          {error && !Object.keys(serverFieldErrors).length && (
            <p className="error-text" role="alert">{error}</p>
          )}

          <button type="submit" className="btn btn--primary btn--full" disabled={submitting}>
            {submitting ? 'Creating account...' : 'Sign up'}
          </button>

          <p className="muted-text form-footer">
            Already have an account? <Link to="/login">Log in</Link>
          </p>
        </form>
      </main>
    </div>
  );
}
