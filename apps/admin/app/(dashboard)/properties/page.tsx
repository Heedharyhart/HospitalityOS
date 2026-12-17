"use client";

import { FormEvent, useEffect, useState } from "react";
import { Property, api } from "../../lib/api";

export default function PropertiesPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setProperties(await api("/properties"));
  }

  useEffect(() => {
    load().catch((err: unknown) =>
      setError(err instanceof Error ? err.message : "Failed to load properties."),
    );
  }, []);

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
      await load();
      setNotice("Property created successfully.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create property.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">PROPERTIES</p>
          <h1>Your properties</h1>
          <p className="sub">Create and manage properties under this organisation.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="success">{notice}</div>}
      <section className="panel">
        {properties.length ? (
          <div className="grid">
            {properties.map((p) => (
              <div className="card" key={p.id}>
                <h3>{p.name}</h3>
                <p className="muted">{p.countryCode} · {p.currencyCode} · {p.timeZone}</p>
                <div className="stack">
                  <span className="pill">{p._count?.rooms ?? 0} rooms</span>
                  <span className="pill">{p._count?.reservations ?? 0} reservations</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">No properties yet. Create your first property below.</div>
        )}
        <form className="form" onSubmit={createProperty} style={{ marginTop: 22 }}>
          <div className="field">
            <label>PROPERTY NAME</label>
            <input name="name" required placeholder="The Meridian Hotel" />
          </div>
          <div className="field">
            <label>COUNTRY CODE (ISO 3166-1 ALPHA-2)</label>
            <input name="countryCode" required minLength={2} maxLength={2} placeholder="NG" />
          </div>
          <div className="field">
            <label>CURRENCY (ISO 4217)</label>
            <input name="currencyCode" required minLength={3} maxLength={3} placeholder="NGN" />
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
            <button className="btn" disabled={busy}>{busy ? "Saving…" : "Add property"}</button>
          </div>
        </form>
      </section>
    </>
  );
}
