"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ApiError, Reservation, api } from "../../lib/api";

export default function ReservationsPage() {
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  async function load() {
    setReservations(await api("/reservations"));
  }

  useEffect(() => {
    load().catch((err: unknown) =>
      setError(err instanceof Error ? err.message : "Failed to load reservations."),
    );
  }, []);

  async function changeStatus(id: string, status: string) {
    setError("");
    setNotice("");
    try {
      await api(`/reservations/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      });
      await load();
      setNotice("Reservation status updated.");
    } catch (err: unknown) {
      if (err instanceof ApiError && err.status === 401) {
        setError("Your session expired. Please sign in again.");
        return;
      }
      setError(err instanceof Error ? err.message : "Failed to update status.");
    }
  }

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">RESERVATIONS</p>
          <h1>Reservations</h1>
          <p className="sub">Guest bookings across your properties.</p>
        </div>
        <Link className="btn" href="/booking">New booking</Link>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="success">{notice}</div>}
      <section className="panel">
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
                    <td>
                      <select
                        key={`${r.id}-${r.status}`}
                        aria-label="Update reservation status"
                        defaultValue=""
                        onChange={(e) => {
                          if (e.target.value) changeStatus(r.id, e.target.value);
                        }}
                      >
                        <option value="" disabled>Update…</option>
                        {(r.status === "PENDING"
                          ? ["CONFIRMED", "CANCELLED"]
                          : r.status === "CONFIRMED"
                            ? ["CHECKED_IN", "CANCELLED", "NO_SHOW"]
                            : r.status === "CHECKED_IN"
                              ? ["CHECKED_OUT"]
                              : []
                        ).map((s) => (
                          <option key={s} value={s}>{s}</option>
                        ))}
                      </select>
                    </td>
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
