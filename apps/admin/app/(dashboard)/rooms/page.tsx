"use client";

import { FormEvent, useEffect, useState } from "react";
import { Property, api } from "../../lib/api";

type Room = {
  id: string;
  roomNumber: string;
  floor?: string | null;
  isActive: boolean;
  roomType: { name: string; maxGuests: number };
};

export default function RoomsPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [selectedProperty, setSelectedProperty] = useState("");
  const [rooms, setRooms] = useState<Room[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  useEffect(() => {
    api("/properties")
      .then((p: Property[]) => {
        setProperties(p);
        setSelectedProperty((current) =>
          p.some((item) => item.id === current) ? current : (p[0]?.id ?? ""),
        );
      })
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load properties."),
      );
  }, []);

  useEffect(() => {
    if (!selectedProperty) {
      setRooms([]);
      return;
    }
    api(`/properties/${selectedProperty}/rooms`)
      .then(setRooms)
      .catch((err: unknown) =>
        setError(err instanceof Error ? err.message : "Failed to load rooms."),
      );
  }, [selectedProperty]);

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
      setRooms(await api(`/properties/${selectedProperty}/rooms`));
      setNotice("Room type and room created.");
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Failed to create room.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">ROOMS & INVENTORY</p>
          <h1>Room inventory</h1>
          <p className="sub">Add a room type and its first room.</p>
        </div>
      </div>
      {error && <div className="error">{error}</div>}
      {notice && <div className="success">{notice}</div>}
      <section className="panel">
        {properties.length ? (
          <form className="form" onSubmit={createRoomType}>
            <div className="field full">
              <label>PROPERTY</label>
              <select value={selectedProperty} onChange={(e) => setSelectedProperty(e.target.value)}>
                {properties.map((p) => (
                  <option value={p.id} key={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>ROOM TYPE</label>
              <input name="name" required placeholder="Deluxe King" />
            </div>
            <div className="field">
              <label>MAXIMUM GUESTS</label>
              <input name="maxGuests" type="number" min="1" max="20" defaultValue="2" required />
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
              <input name="description" placeholder="Spacious room with a king bed" />
            </div>
            <div className="field full">
              <button className="btn" disabled={busy}>{busy ? "Saving…" : "Create room type and room"}</button>
            </div>
          </form>
        ) : (
          <div className="empty">Create a property before adding room inventory.</div>
        )}
      </section>

      <section className="panel" style={{ marginTop: 22 }}>
        <div className="panel-head">
          <div>
            <h2>Rooms</h2>
            <p className="muted">Rooms in the selected property.</p>
          </div>
        </div>
        {rooms.length ? (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>ROOM</th>
                  <th>TYPE</th>
                  <th>MAX GUESTS</th>
                  <th>FLOOR</th>
                  <th>STATUS</th>
                </tr>
              </thead>
              <tbody>
                {rooms.map((room) => (
                  <tr key={room.id}>
                    <td><strong>{room.roomNumber}</strong></td>
                    <td>{room.roomType.name}</td>
                    <td>{room.roomType.maxGuests}</td>
                    <td>{room.floor || "—"}</td>
                    <td><span className="pill">{room.isActive ? "ACTIVE" : "INACTIVE"}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty">No rooms yet for this property.</div>
        )}
      </section>
    </>
  );
}
