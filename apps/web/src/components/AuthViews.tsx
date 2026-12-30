import { useState } from 'react';
import type { AuthUser } from '@lisko/shared';
import { readApiJson } from '../api';
import { useClientConfig } from '../hooks/useClientConfig';

interface AuthViewProps {
  mode: 'register' | 'login';
  onSwitchMode: (mode: 'register' | 'login') => void;
  onSuccess: (user: AuthUser) => void;
  onClose: () => void;
}

export function AuthViews({ mode, onSwitchMode, onSuccess, onClose }: AuthViewProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [remember, setRemember] = useState(true);
  const [busy, setBusy] = useState(false);
  const { googleSignIn } = useClientConfig();
  const [error, setError] = useState<string | null>(null);

  const validRegister = /^[A-Za-z0-9]{2,20}$/.test(username.trim()) && password.length >= 8;
  const validLogin = username.trim().length > 0 && password.length > 0;
  const canSubmit = mode === 'register' ? validRegister : validLogin;

  const switchTo = (next: 'register' | 'login') => {
    setError(null);
    setPassword('');
    onSwitchMode(next);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || busy) return;
    setError(null);
    setBusy(true);
    try {
      const endpoint = mode === 'register' ? '/api/v1/auth/register' : '/api/v1/auth/login';
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'same-origin',
        body: JSON.stringify({ username: username.trim(), password, remember }),
      });
      const data = await readApiJson<{ user?: AuthUser; message?: string }>(res);
      if (!res.ok || !data.user) {
        throw new Error(data.message ?? 'Authentication failed.');
      }
      onSuccess(data.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const rememberBox = (
    <label className="flex items-center gap-2.5 text-[13.5px] text-white cursor-pointer">
      <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 accent-[#00a800]" />
      Stay signed in on this browser for 30 days
    </label>
  );
  const googleButton = googleSignIn && (
    <a
      href="/api/v1/auth/google"
      className="inline-flex items-center gap-2 rounded-[4px] bg-white hover:bg-white/90 text-black px-4 py-2.5 text-[13px] font-bold"
    >
      Continue with Google
    </a>
  );

  return (
    <main className="relative min-h-screen flex items-start justify-center px-6 sm:px-14 pt-20 pb-16">
      <button
        type="button"
        onClick={onClose}
        aria-label="Close"
        className="fixed top-4 right-4 z-50 w-9 h-9 rounded-full bg-black border border-[#2a2a2a] hover:border-[#00a800] text-white flex items-center justify-center transition-colors cursor-pointer"
      >
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      </button>
      <div className="w-full max-w-[460px] space-y-6">
        {mode === 'register' ? (
          <>
            <div className="space-y-2.5">
              <h1 className="font-display text-[22px] sm:text-[26px] leading-tight uppercase text-white flex items-center gap-2.5 flex-wrap">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="8.5" cy="7" r="4" />
                  <line x1="20" y1="8" x2="20" y2="14" />
                  <line x1="23" y1="11" x2="17" y2="11" />
                </svg>
                <span>
                  REGISTER <span className="text-[#00a800]">— WITHOUT EMAIL!</span>
                </span>
              </h1>
              <p className="text-[14.5px] text-[#b8b8b8]">Creating an account allows you to:</p>
              <ul className="list-[square] pl-6 space-y-1 text-[14.5px] text-white marker:text-white">
                <li>Keep a unique username</li>
                <li>Save your selected animal avatar</li>
                <li>Auto-fill your player name when joining rooms</li>
              </ul>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="auth-username" className="block text-[14px] font-bold text-white">
                  Username
                </label>
                <p className="text-[12.5px] text-[#8a8a8a]">Needs to be unique, no spaces or special characters</p>
                <input
                  id="auth-username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={20}
                  className="mt-1.5 w-full rounded-[4px] border border-[#00a800] bg-[#2a2a2a] px-3 py-2.5 text-[15px] text-white focus:outline-none focus:ring-1 focus:ring-[#00c400]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="auth-password" className="block text-[14px] font-bold text-white">
                  Password
                </label>
                <p className="text-[12.5px] text-[#8a8a8a]">Needs to be at least 8 characters</p>
                <input
                  id="auth-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  maxLength={128}
                  className="mt-1.5 w-full rounded-[4px] border border-[#00a800] bg-[#2a2a2a] px-3 py-2.5 text-[15px] text-white focus:outline-none focus:ring-1 focus:ring-[#00c400]"
                />
              </div>

              {rememberBox}

              {error && (
                <div className="rounded-[4px] border border-rose-500/60 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!canSubmit || busy}
                className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2.5 text-[13px] font-bold uppercase tracking-[0.4px] transition-colors ${
                  canSubmit && !busy
                    ? 'bg-[#00a800] hover:bg-[#00c400] text-white cursor-pointer'
                    : 'bg-[#2a2a2a] text-[#8a8a8a] cursor-not-allowed'
                }`}
              >
                {busy ? 'CREATING…' : 'CREATE ACCOUNT →'}
              </button>
            </form>

            {googleButton}

            <p className="text-[13.5px] leading-[1.6] text-[#c7c7c7]">
              Because there is <strong className="text-white">no email</strong>, it is highly recommended that you store your password with the help of your browser after you register.
            </p>

            <p className="text-[14px] text-white">
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => switchTo('login')}
                className="text-[#00a800] hover:text-[#00c400] font-bold underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
              >
                Login here
              </button>
              .
            </p>
          </>
        ) : (
          <>
            <div className="space-y-2">
              <h1 className="font-display text-[24px] sm:text-[26px] leading-tight uppercase text-white flex items-center gap-2.5">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
                  <polyline points="10 17 15 12 10 7" />
                  <line x1="15" y1="12" x2="3" y2="12" />
                </svg>
                <span>LOGIN</span>
              </h1>
              <p className="text-[14.5px] text-[#b8b8b8]">Log in with your existing account.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-1">
                <label htmlFor="login-username" className="block text-[14px] font-bold text-white">
                  Username
                </label>
                <input
                  id="login-username"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  maxLength={20}
                  className="mt-1.5 w-full rounded-[4px] border border-[#00a800] bg-[#2a2a2a] px-3 py-2.5 text-[15px] text-white focus:outline-none focus:ring-1 focus:ring-[#00c400]"
                />
              </div>

              <div className="space-y-1">
                <label htmlFor="login-password" className="block text-[14px] font-bold text-white">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  maxLength={128}
                  className="mt-1.5 w-full rounded-[4px] border border-[#00a800] bg-[#2a2a2a] px-3 py-2.5 text-[15px] text-white focus:outline-none focus:ring-1 focus:ring-[#00c400]"
                />
              </div>

              {rememberBox}

              {error && (
                <div className="rounded-[4px] border border-rose-500/60 bg-rose-500/15 px-3 py-2 text-xs text-rose-200">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={!canSubmit || busy}
                className={`inline-flex items-center gap-2 rounded-[4px] px-4 py-2.5 text-[13px] font-bold uppercase tracking-[0.4px] transition-colors ${
                  canSubmit && !busy
                    ? 'bg-[#00a800] hover:bg-[#00c400] text-white cursor-pointer'
                    : 'bg-[#2a2a2a] text-[#8a8a8a] cursor-not-allowed'
                }`}
              >
                {busy ? 'LOGGING IN…' : 'LOGIN →'}
              </button>
            </form>

            {googleButton}

            <p className="text-[14px] text-white">
              No account?{' '}
              <button
                type="button"
                onClick={() => switchTo('register')}
                className="text-[#00a800] hover:text-[#00c400] font-bold underline underline-offset-4 bg-transparent border-0 p-0 cursor-pointer"
              >
                Register here
              </button>
              .
            </p>
          </>
        )}
      </div>
    </main>
  );
}
