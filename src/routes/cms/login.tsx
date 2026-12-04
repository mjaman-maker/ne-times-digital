import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { sendPasswordResetEmail, signInWithEmailAndPassword } from "firebase/auth";
import { Loader2 } from "lucide-react";
import { useSeo } from "@/components/ui";
import { useAuth } from "@/contexts/AuthContext";
import { friendlyError } from "@/lib/errors";
import { auth } from "@/lib/firebase";
import { SITE } from "@/lib/site";
import { btnPrimary, btnSecondary, inputCls } from "./kit";

export function CmsLogin() {
  useSeo({ title: "CMS sign in", noindex: true });
  const { user, isStaff, loading, signInWithGoogle, refreshRole, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from || "/cms";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!loading && user && isStaff) navigate(from, { replace: true });
  }, [loading, user, isStaff, from, navigate]);

  const afterSignIn = async () => {
    const role = await refreshRole();
    if (role) navigate(from, { replace: true });
  };

  const emailLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      await afterSignIn();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const googleLogin = async () => {
    setBusy(true);
    setError("");
    try {
      await signInWithGoogle();
      await afterSignIn();
    } catch (err) {
      setError(friendlyError(err));
    } finally {
      setBusy(false);
    }
  };

  const resetPassword = async () => {
    setError("");
    if (!email.trim()) {
      setError("Enter your email above first, then click “Forgot password”.");
      return;
    }
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch {
      // Don't reveal whether the account exists.
    }
    setNotice(`If an account exists for ${email.trim()}, a reset link is on its way.`);
  };

  const signedInWithoutAccess = !loading && user && !isStaff;

  return (
    <div className="min-h-screen flex items-center justify-center bg-muted/30 px-4">
      <div className="max-w-md w-full bg-card border border-border rounded-lg shadow-sm p-8">
        <div className="text-center mb-8">
          <Link
            to="/"
            className="inline-flex items-center justify-center h-11 w-11 bg-navy text-white font-black text-lg rounded-sm"
          >
            NE
          </Link>
          <h1 className="mt-3 text-2xl font-black text-navy dark:text-foreground">
            {SITE.name} CMS
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">Sign in to manage the newsroom</p>
        </div>

        {signedInWithoutAccess ? (
          <div className="space-y-4 text-sm">
            <div className="bg-amber-50 text-amber-900 dark:bg-amber-900/30 dark:text-amber-200 p-4 rounded-md">
              You're signed in as <strong>{user.email}</strong>, but this account doesn't have CMS
              access yet. Ask an admin to add this email under <em>Team</em>, then click “Check
              again”.
            </div>
            <div className="flex gap-2">
              <button
                className={`${btnPrimary} flex-1`}
                onClick={async () => {
                  const r = await refreshRole();
                  if (!r)
                    setError(
                      "Still no access. If an admin just added you, wait a minute and try again.",
                    );
                }}
              >
                Check again
              </button>
              <button className={`${btnSecondary} flex-1`} onClick={() => logout()}>
                Use another account
              </button>
            </div>
            {error && <p className="text-breaking">{error}</p>}
          </div>
        ) : (
          <>
            {error && (
              <div
                role="alert"
                className="bg-destructive/10 text-destructive text-sm p-3 rounded-md mb-6"
              >
                {error}
              </div>
            )}
            {notice && <div className="bg-muted text-sm p-3 rounded-md mb-6">{notice}</div>}

            <button
              onClick={googleLogin}
              disabled={busy}
              className={`${btnSecondary} w-full py-2.5`}
            >
              <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
                <path
                  fill="#FFC107"
                  d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"
                />
                <path
                  fill="#FF3D00"
                  d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"
                />
                <path
                  fill="#4CAF50"
                  d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"
                />
                <path
                  fill="#1976D2"
                  d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"
                />
              </svg>
              Continue with Google
            </button>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-wider">
                <span className="px-2 bg-card text-muted-foreground">or with email</span>
              </div>
            </div>

            <form onSubmit={emailLogin} className="space-y-4">
              <div>
                <label htmlFor="login-email" className="block text-sm font-medium mb-1">
                  Email
                </label>
                <input
                  id="login-email"
                  type="email"
                  autoComplete="username"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <div>
                <div className="flex justify-between items-baseline mb-1">
                  <label htmlFor="login-password" className="block text-sm font-medium">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={resetPassword}
                    className="text-xs text-muted-foreground hover:text-breaking"
                  >
                    Forgot password?
                  </button>
                </div>
                <input
                  id="login-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={inputCls}
                  required
                />
              </div>
              <button type="submit" disabled={busy} className={`${btnPrimary} w-full py-2.5`}>
                {busy && <Loader2 size={16} className="animate-spin" />} Sign in
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
