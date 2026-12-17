"use client";

import { FormEvent, useEffect, useState } from "react";

declare const process: {
  env: { NEXT_PUBLIC_API_URL?: string };
};

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type Property = {
  id: string;
  name: string;
  countryCode: string;
  currencyCode: string;
  timeZone: string;
  _count?: { rooms: number; reservations: number };
};
type Reservation = {
  id: string;
  reference: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  property: { name: string };
  guests: { guest: { firstName: string; lastName: string; email?: string } }[];
  rooms: { room: { roomNumber: string; roomType: { name: string } } }[];
};

function errorMessage(data: any, fallback: string) {
  if (typeof data?.message === "string") return data.message;
  if (Array.isArray(data?.message)) return data.message.join(", ");
  return fallback;
}

class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(
      response.status,
      errorMessage(data, "Something went wrong."),
    );
  return data;
}

export default function AdminPage() {
  const [user, setUser] = useState<any>(null);
  const [properties, setProperties] = useState<Property[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [selectedProperty, setSelectedProperty] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [authMode, setAuthMode] = useState<"login" | "register">("register");

  async function refresh() {
    const me = await api("/auth/me");
    setUser(me);
    const [p, r] = await Promise.all([
      api("/properties"),
      api("/reservations"),
    ]);
    setProperties(p);
    setReservations(r);
    setSelectedProperty((current) =>
      p.some((item: Property) => item.id === current) ? current : (p[0]?.id ?? ""),
    );
  }
  useEffect(() => {
    refresh().catch((err: unknown) => {
      if (err instanceof Error && !(err instanceof ApiError && err.status === 401))
        setError(err.message);
      setUser(null);
      setProperties([]);
      setReservations([]);
      setSelectedProperty("");
    });
  }, []);

  function handleActionError(err: unknown) {
    if (err instanceof ApiError && err.status === 401) {
      setUser(null);
      setProperties([]);
      setReservations([]);
      setSelectedProperty("");
      setError("Your session expired. Please sign in again.");
      return;
    }
    setError(err instanceof Error ? err.message : "Something went wrong.");
  }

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
      await refresh();
    } catch (err: unknown) {
      handleActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function createProperty(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      await api("/properties", {
        method: "POST",
        body: JSON.stringify({
          name: data.get("name"),
          countryCode: data.get("countryCode"),
          currencyCode: data.get("currencyCode"),
          timeZone: data.get("timeZone"),
          defaultLocale: data.get("defaultLocale"),
        }),
      });
      form.reset();
      await refresh();
      setNotice("Property created successfully.");
    } catch (err: unknown) {
      handleActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function createRoomType(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedProperty) return;
    setBusy(true);
    setError("");
    setNotice("");
    const form = e.currentTarget;
    const data = new FormData(form);
    try {
      await api(`/properties/${selectedProperty}/room-types-with-room`, {
        method: "POST",
        body: JSON.stringify({
          name: data.get("name"),
          maxGuests: Number(data.get("maxGuests")),
          description: data.get("description"),
          roomNumber: data.get("roomNumber"),
          floor: data.get("floor"),
        }),
      });
      form.reset();
      setNotice("Room type and room created.");
      await refresh();
    } catch (err: unknown) {
      handleActionError(err);
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus(id: string, status: string) {
    setError("");
    try {
      await api(`/reservations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await refresh();
    } catch (err: unknown) {
      handleActionError(err);
    }
  }

  async function logout() {
    try {
      await api("/auth/logout", { method: "POST" });
    } finally {
      setUser(null);
      setProperties([]);
      setReservations([]);
      setSelectedProperty("");
      setError("");
      setNotice("");
    }
  }

  if (!user)
    return (
      <main className="auth-wrap">
        <section className="auth-card">
          <div className="brand" style={{ color: "#1d2b24" }}>
            HOSPITALITY<span>OS</span>
          </div>
          <p className="eyebrow" style={{ marginTop: 28 }}>
            PROPERTY MANAGEMENT WORKSPACE
          </p>
          <h1>
            {authMode === "register" ? "Create your workspace" : "Welcome back"}
          </h1>
          <p className="sub">
            Manage your properties, rooms and guest reservations.
          </p>
          {error && <div className="error">{error}</div>}
          <form onSubmit={submitAuth}>
            {authMode === "register" && (
              <div className="field">
                <label>ORGANISATION NAME</label>
                <input
                  name="organisationName"
                  required
                  minLength={2}
                  placeholder="e.g. Northstar Hospitality"
                />
              </div>
            )}
            <div className="field">
              <label>EMAIL ADDRESS</label>
              <input
                name="email"
                type="email"
                required
                placeholder="you@company.com"
              />
            </div>
            <div className="field">
              <label>PASSWORD (MINIMUM 10 CHARACTERS)</label>
              <input
                name="password"
                type="password"
                required
                minLength={10}
                placeholder="Enter a strong password"
              />
            </div>
            <button className="btn" disabled={busy}>
              {busy
                ? "Please wait…"
                : authMode === "register"
                  ? "Create organisation"
                  : "Sign in"}
            </button>
          </form>
          <p className="muted" style={{ marginTop: 20 }}>
            {authMode === "register"
              ? "Already have an account?"
              : "New to Hospitality OS?"}{" "}
            <button
              className="btn secondary"
              onClick={() =>
                setAuthMode(authMode === "register" ? "login" : "register")
              }
            >
              {authMode === "register" ? "Sign in" : "Create account"}
            </button>
          </p>
        </section>
      </main>
    );

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          HOSPITALITY<span>OS</span>
        </div>
        <div>
          <p className="side-label">WORKSPACE</p>
          <a className="navitem active" href="#overview">
            Overview
          </a>
          <a className="navitem" href="#properties">
            Properties
          </a>
          <a className="navitem" href="#rooms">
            Rooms & inventory
          </a>
          <a className="navitem" href="#reservations">
            Reservations
          </a>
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
        <main className="content">
          <div className="heading">
            <div>
              <p className="eyebrow">OVERVIEW</p>
              <h1>Good to have you here.</h1>
              <p className="sub">A live view of your hospitality operation.</p>
            </div>
            <span className="pill">{user.role}</span>
          </div>
          {error && <div className="error">{error}</div>}
          {notice && <div className="success">{notice}</div>}
          <section className="grid" id="overview">
            <div className="card">
              <span className="muted">PROPERTIES</span>
              <div className="metric">{properties.length}</div>
              <span className="muted">In this organisation</span>
            </div>
            <div className="card">
              <span className="muted">RESERVATIONS</span>
              <div className="metric">{reservations.length}</div>
              <span className="muted">Latest 100 reservations</span>
            </div>
            <div className="card">
              <span className="muted">CONFIRMED BOOKINGS</span>
              <div className="metric">
                {reservations.filter((r) => r.status === "CONFIRMED").length}
              </div>
              <span className="muted">Awaiting guest arrival</span>
            </div>
          </section>
          <section className="panel" id="properties">
            <div className="panel-head">
              <div>
                <h2>Your properties</h2>
                <p className="muted">
                  Create and manage properties under this organisation.
                </p>
              </div>
            </div>
            {properties.length ? (
              <div className="grid">
                {properties.map((p) => (
                  <div className="card" key={p.id}>
                    <h3>{p.name}</h3>
                    <p className="muted">
                      {p.countryCode} · {p.currencyCode} · {p.timeZone}
                    </p>
                    <div className="stack">
                      <span className="pill">{p._count?.rooms ?? 0} rooms</span>
                      <span className="pill">
                        {p._count?.reservations ?? 0} reservations
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="empty">
                No properties yet. Create your first property below.
              </div>
            )}
            <form
              className="form"
              onSubmit={createProperty}
              style={{ marginTop: 22 }}
            >
              <div className="field">
                <label>PROPERTY NAME</label>
                <input name="name" required placeholder="The Meridian Hotel" />
              </div>
              <div className="field">
                <label>COUNTRY CODE (ISO 3166-1 ALPHA-2)</label>
                <input
                  name="countryCode"
                  required
                  minLength={2}
                  maxLength={2}
                  placeholder="NG"
                />
              </div>
              <div className="field">
                <label>CURRENCY (ISO 4217)</label>
                <input
                  name="currencyCode"
                  required
                  minLength={3}
                  maxLength={3}
                  placeholder="NGN"
                />
              </div>
              <div className="field">
                <label>IANA TIME ZONE</label>
                <input name="timeZone" required placeholder="Africa/Lagos" />
              </div>
              <div className="field">
                <label>DEFAULT LOCALE</label>
                <input name="defaultLocale" defaultValue="en" />
              </div>
              <div className="field" style={{ justifyContent: "end" }}>
                <button className="btn" disabled={busy}>
                  Add property
                </button>
              </div>
            </form>
          </section>
          <section className="panel" id="rooms">
            <div className="panel-head">
              <div>
                <h2>Room inventory</h2>
                <p className="muted">Add a room type and its first room.</p>
              </div>
            </div>
            {properties.length ? (
              <form className="form" onSubmit={createRoomType}>
                <div className="field full">
                  <label>PROPERTY</label>
                  <select
                    value={selectedProperty}
                    onChange={(e) => setSelectedProperty(e.target.value)}
                  >
                    {properties.map((p) => (
                      <option value={p.id} key={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>ROOM TYPE</label>
                  <input name="name" required placeholder="Deluxe King" />
                </div>
                <div className="field">
                  <label>MAXIMUM GUESTS</label>
                  <input
                    name="maxGuests"
                    type="number"
                    min="1"
                    max="20"
                    defaultValue="2"
                    required
                  />
                </div>
                <div className="field">
                  <label>FIRST ROOM NUMBER</label>
                  <input name="roomNumber" required placeholder="101" />
                </div>
                <div className="field">
                  <label>FLOOR (OPTIONAL)</label>
                  <input name="floor" placeholder="1" />
                </div>
                <div className="field full">
                  <label>DESCRIPTION (OPTIONAL)</label>
                  <input
                    name="description"
                    placeholder="Spacious room with a king bed"
                  />
                </div>
                <div className="field full">
                  <button className="btn" disabled={busy}>
                    Create room type and room
                  </button>
                </div>
              </form>
            ) : (
              <div className="empty">
                Create a property before adding room inventory.
              </div>
            )}
          </section>
          <section className="panel" id="reservations">
            <div className="panel-head">
              <div>
                <h2>Recent reservations</h2>
                <p className="muted">Guest bookings across your properties.</p>
              </div>
            </div>
            {reservations.length ? (
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>REFERENCE</th>
                      <th>GUEST</th>
                      <th>PROPERTY / ROOM</th>
                      <th>STAY</th>
                      <th>STATUS</th>
                      <th>ACTION</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reservations.map((r) => (
                      <tr key={r.id}>
                        <td>
                          <strong>{r.reference}</strong>
                        </td>
                        <td>
                          {r.guests[0]?.guest.firstName}{" "}
                          {r.guests[0]?.guest.lastName}
                          <br />
                          <span className="muted">
                            {r.guests[0]?.guest.email}
                          </span>
                        </td>
                        <td>
                          {r.property.name}
                          <br />
                          <span className="muted">
                            {r.rooms[0]?.room.roomType.name} ·{" "}
                            {r.rooms[0]?.room.roomNumber}
                          </span>
                        </td>
                        <td>
                          {r.checkInDate.slice(0, 10)} –{" "}
                          {r.checkOutDate.slice(0, 10)}
                        </td>
                        <td>
                          <span className="pill">{r.status}</span>
                        </td>
                        <td>
                          <select
                            key={`${r.id}-${r.status}`}
                            aria-label="Update reservation status"
                            defaultValue=""
                            onChange={(e) => {
                              if (e.target.value)
                                changeStatus(r.id, e.target.value);
                            }}
                          >
                            <option value="" disabled>
                              Update…
                            </option>
                            {(r.status === "PENDING"
                              ? ["CONFIRMED", "CANCELLED"]
                              : r.status === "CONFIRMED"
                                ? ["CHECKED_IN", "CANCELLED", "NO_SHOW"]
                                : r.status === "CHECKED_IN"
                                  ? ["CHECKED_OUT"]
                                  : []
                            ).map((s) => (
                              <option key={s}>{s}</option>
                            ))}
                          </select>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty">
                No reservations yet. Guest bookings will appear here.
              </div>
            )}
          </section>
        </main>
      </div>
    </div>
  );
}
