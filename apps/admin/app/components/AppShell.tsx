"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormEvent, createContext, useContext, useEffect, useState } from "react";
import { ApiError, UserSession, api } from "../lib/api";

type ShellContextValue = {
  user: UserSession;
  refreshUser: () => Promise<void>;
};

const ShellContext = createContext<ShellContextValue | null>(null);

export function useShell() {
  const value = useContext(ShellContext);
  if (!value) throw new Error("useShell must be used inside AppShell");
  return value;
}

const navItems = [
  { href: "/", label: "Overview" },
  { href: "/properties", label: "Properties" },
  { href: "/rooms", label: "Rooms & inventory" },
  { href: "/booking", label: "New booking" },
  { href: "/reservations", label: "Reservations" },
];

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [user, setUser] = useState<UserSession | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("register");

  async function refreshUser() {
    const me = (await api("/auth/me")) as UserSession;
    setUser(me);
  }

  useEffect(() => {
    refreshUser()
      .catch(() => setUser(null))
      .finally(() => setChecking(false));
  }, []);

  async function submitAuth(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      await api(`/auth/${authMode}`, {
        method: "POST",
        body: JSON.stringify({
          email: form.get("email"),
          password: form.get("password"),
          ...(authMode === "register"
            ? { organisationName: form.get("organisationName") }
            : {}),
        }),
      });
      await refreshUser();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setError("");
    }
  }

  if (checking) {
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <p className="muted">Loading workspace…</p>
        </section>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <div className="brand" style={{ color: "#1d2b24" }}>
            HOSPITALITY<span>OS</span>
          </div>
          <p className="eyebrow" style={{ marginTop: 28 }}>
            PROPERTY MANAGEMENT WORKSPACE
          </p>
          <h1>{authMode === "register" ? "Create your workspace" : "Welcome back"}</h1>
          <p className="sub">Manage your properties, rooms and guest reservations.</p>
          {error && <div className="error">{error}</div>}
          <form onSubmit={submitAuth}>
            {authMode === "register" && (
              <div className="field">
                <label>ORGANISATION NAME</label>
                <input name="organisationName" required minLength={2} placeholder="e.g. Northstar Hospitality" />
              </div>
            )}
            <div className="field">
              <label>EMAIL ADDRESS</label>
              <input name="email" type="email" required placeholder="you@company.com" />
            </div>
            <div className="field">
              <label>PASSWORD (MINIMUM 10 CHARACTERS)</label>
              <input name="password" type="password" required minLength={10} placeholder="Enter a strong password" />
            </div>
            <button className="btn" disabled={busy}>
              {busy ? "Please wait…" : authMode === "register" ? "Create organisation" : "Sign in"}
            </button>
          </form>
          <p className="muted" style={{ marginTop: 20 }}>
            {authMode === "register" ? "Already have an account?" : "New to Hospitality OS?"}{" "}
            <button className="btn secondary" onClick={() => setAuthMode(authMode === "register" ? "login" : "register")}>
              {authMode === "register" ? "Sign in" : "Create account"}
            </button>
          </p>
        </section>
      </main>
    );
  }

  return (
    <ShellContext.Provider value={{ user, refreshUser }}>
      <div className="layout">
        <aside className="sidebar">
          <div className="brand">
            HOSPITALITY<span>OS</span>
          </div>
          <div>
            <p className="side-label">WORKSPACE</p>
            {navItems.map((item) => {
              const active = item.href === "/" ? pathname === "/" : pathname.startsWith(item.href);
              return (
                <Link key={item.href} className={`navitem${active ? " active" : ""}`} href={item.href}>
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="side-foot">
            INTERNATIONAL HOSPITALITY
            <br />
            OPERATIONS PLATFORM
            <br />
            <br />
            VERSION 1.0.0
          </div>
        </aside>
        <div className="main">
          <header className="topbar">
            <div>
              <strong>{user.organisation?.name}</strong>
              <br />
              <small>Management workspace</small>
            </div>
            <div className="stack">
              <small>{user.user?.email}</small>
              <button className="btn secondary" onClick={logout}>
                Sign out
              </button>
            </div>
          </header>
          <main className="content">{children}</main>
        </div>
      </div>
    </ShellContext.Provider>
  );
}
