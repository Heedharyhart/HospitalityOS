"use client";

import { useEffect, useState } from "react";
import { Property, Reservation, api } from "../lib/api";
import { useShell } from "../components/AppShell";

export default function OverviewPage() {
  const { user } = useShell();
  const [properties, setProperties] = useState<Property[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([api("/properties"), api("/reservations")])
      .then(([p, r]) => {
        setProperties(p);
        setReservations(r);
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load overview."),
      );
  }, []);

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Good to have you here.</h1>
          <p className="sub">A live view of your hospitality operation.</p>
        </div>
        <span className="pill">{user.role}</span>
      </div>
      {error && <div className="error">{error}</div>}
      <section className="grid">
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
      <section className="panel" style={{ marginTop: 22 }}>
        <div className="panel-head">
          <div>
            <h2>Recent reservations</h2>
            <p className="muted">Latest activity across your properties.</p>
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
                </tr>
              </thead>
              <tbody>
                {reservations.slice(0, 8).map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.reference}</strong></td>
                    <td>
                      {r.guests[0]?.guest.firstName} {r.guests[0]?.guest.lastName}
                      <br />
                      <span className="muted">{r.guests[0]?.guest.email}</span>
                    </td>
                    <td>
                      {r.property.name}
                      <br />
                      <span className="muted">
                        {r.rooms[0]?.room.roomType.name} · {r.rooms[0]?.room.roomNumber}
                      </span>
                    </td>
                    <td>{r.checkInDate.slice(0, 10)} – {r.checkOutDate.slice(0, 10)}</td>
                    <td><span className="pill">{r.status}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">No reservations yet. Guest bookings will appear here.</div>
        )}
      </section>
    </>
  );
}
