import { ArrowRight } from "lucide-react";
import { FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BrandMark } from "../components/Sidebar";
import { Spinner } from "../components/States";
import { usePlayer } from "../context/PlayerContext";

type Mode = "signin" | "register";

export function SignIn() {
  const navigate = useNavigate();
  const { login, register, user, isGuest } = usePlayer();
  const [mode, setMode] = useState<Mode>("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [touched, setTouched] = useState<{ email?: boolean; password?: boolean }>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const emailError = !email.trim()
    ? "Email is required"
    : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
      ? "Enter a valid email address"
      : null;
  const passwordError = !password
    ? "Password is required"
    : mode === "register" && password.length < 6
      ? "Use at least 6 characters"
      : null;
  const valid = !emailError && !passwordError;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    if (!valid) return;
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "register") {
        await register({ email: email.trim(), password, name: name.trim() || undefined });
      } else {
        await login({ email: email.trim(), password });
      }
      navigate("/");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong. Try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const switchMode = (next: Mode) => {
    setMode(next);
    setError(null);
    setTouched({});
  };

  return (
    <div className="mx-auto grid min-h-[100dvh] w-full max-w-5xl items-center gap-0 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
      {/* Story panel */}
      <section className="hidden flex-col justify-between rounded-xl border border-line bg-surface p-8 shadow-panel lg:flex lg:min-h-[520px]">
        <Link to="/" aria-label="Back to Paradox">
          <BrandMark />
        </Link>
        <div>
          <h1 className="text-3xl font-extrabold leading-tight tracking-tight text-ink sm:text-4xl">
            Your library, everywhere you listen
          </h1>
        </div>
        <Link to="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink">
          <ArrowRight className="h-3.5 w-3.5 rotate-180" /> Continue as guest
        </Link>
      </section>

      {/* Form */}
      <section className="rounded-xl border border-line bg-surface p-6 shadow-panel sm:p-8">
        <div className="lg:hidden">
          <Link to="/" aria-label="Back to Paradox">
            <BrandMark />
          </Link>
        </div>

        {user ? (
          <div>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-ink lg:mt-0 sm:text-4xl">
              You’re already signed in as {user.name}
            </h1>
            <p className="mt-2 text-sm text-muted">
              {isGuest ? "Guest mode is active." : "Your library is syncing to this account."}
            </p>
            <Link to="/" className="btn-primary mt-5">
              Back to the player <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : (
          <>
            <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-ink lg:mt-0 sm:text-4xl">
              {mode === "register" ? "Create account" : "Sign in"}
            </h1>

            <div className="mt-5 grid grid-cols-2 gap-1 rounded-lg border border-line bg-bg p-1" role="tablist" aria-label="Account mode">
              {(["register", "signin"] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="tab"
                  aria-selected={mode === m}
                  onClick={() => switchMode(m)}
                  className={`min-h-[2.5rem] rounded-md text-sm font-bold transition-colors ${
                    mode === m ? "bg-surface text-ink shadow-panel" : "text-muted hover:text-ink"
                  }`}
                >
                  {m === "register" ? "Create account" : "Sign in"}
                </button>
              ))}
            </div>

            <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
              {mode === "register" && (
                <div>
                  <label htmlFor="auth-name" className="eyebrow mb-1.5 block">
                    Name <span className="normal-case tracking-normal text-faint">(optional)</span>
                  </label>
                  <input
                    id="auth-name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    autoComplete="name"
                    placeholder="Your full name"
                    className="input"
                  />
                </div>
              )}
              <div>
                <label htmlFor="auth-email" className="eyebrow mb-1.5 block">
                  Email
                </label>
                <input
                  id="auth-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, email: true }))}
                  autoComplete="email"
                  placeholder="you@example.com"
                  className="input"
                  aria-invalid={Boolean(touched.email && emailError)}
                  aria-describedby={touched.email && emailError ? "auth-email-error" : undefined}
                />
                {touched.email && emailError && (
                  <p id="auth-email-error" className="mt-1.5 text-xs text-danger">
                    {emailError}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="auth-password" className="eyebrow mb-1.5 block">
                  Password
                </label>
                <input
                  id="auth-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onBlur={() => setTouched((t) => ({ ...t, password: true }))}
                  autoComplete={mode === "register" ? "new-password" : "current-password"}
                  placeholder={mode === "register" ? "At least 6 characters" : "Your password"}
                  className="input"
                  aria-invalid={Boolean(touched.password && passwordError)}
                  aria-describedby={touched.password && passwordError ? "auth-password-error" : undefined}
                />
                {touched.password && passwordError && (
                  <p id="auth-password-error" className="mt-1.5 text-xs text-danger">
                    {passwordError}
                  </p>
                )}
              </div>

              {error && (
                <p role="alert" className="rounded-lg border border-danger/30 bg-danger/5 px-3 py-2 text-sm text-danger">
                  {error}
                </p>
              )}

              <button type="submit" className="btn-primary w-full" disabled={submitting}>
                {submitting ? <Spinner /> : null}
                {submitting ? "Working…" : mode === "register" ? "Create account" : "Sign in"}
              </button>
            </form>

            <p className="mt-4 text-center text-xs text-muted">
              {mode === "register" ? "Already have an account?" : "New to Paradox?"}{" "}
              <button
                type="button"
                onClick={() => switchMode(mode === "register" ? "signin" : "register")}
                className="font-medium text-accent-ink hover:underline"
              >
                {mode === "register" ? "Sign in instead" : "Create one"}
              </button>
            </p>
          </>
        )}
      </section>
    </div>
  );
}
