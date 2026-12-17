"use client";

import { FormEvent, useEffect, useState } from "react";
import { Property, api, API } from "../../lib/api";

type Room = {
  id: string;
  roomNumber: string;
  floor?: string | null;
  roomType: { name: string; maxGuests: number; description?: string | null };
};

type BookingResult = {
  id: string;
  reference: string;
  status: string;
  checkInDate: string;
  checkOutDate: string;
  guestCount: number;
  property: { name: string; currencyCode: string };
  rooms: { room: { roomNumber: string; roomType: { name: string } } }[];
  guests: { guest: { firstName: string; lastName: string; email?: string | null } }[];
};

async function publicApi(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error((data as any).message || "Request failed.");
  return data;
}

export default function BookingPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [result, setResult] = useState<BookingResult | null>(null);
  const [searched, setSearched] = useState(false);

  useEffect(() => {
    api("/properties")
      .then((items: Property[]) => {
        setProperties(items);
        if (items[0]) setPropertyId(items[0].id);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "Failed to load properties."));
  }, []);

  const selectedProperty = properties.find((p) => p.id === propertyId);

  async function searchAvailability(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setNotice("");
    setResult(null);
    setSelectedRoom(null);
    setRooms([]);
    setSearched(false);
    try {
      const available = await publicApi(
        `/public/availability?propertyId=${encodeURIComponent(propertyId)}&checkInDate=${checkInDate}&checkOutDate=${checkOutDate}&guests=${guests}`,
      );
      setRooms(available);
      setSearched(true);
      if (!available.length) setNotice("No rooms match those dates. Try different dates or guest count.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to search availability.");
    } finally {
      setLoading(false);
    }
  }

  async function createReservation(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedRoom) return;
    setLoading(true);
    setError("");
    setNotice("");
    const form = new FormData(e.currentTarget);
    try {
      const booking = await publicApi("/public/reservations", {
        method: "POST",
        body: JSON.stringify({
          propertyId,
          roomId: selectedRoom.id,
          checkInDate,
          checkOutDate,
          guests,
          firstName: form.get("firstName"),
          lastName: form.get("lastName"),
          email: form.get("email"),
          phone: form.get("phone") || undefined,
        }),
      });
      setResult(booking);
      setSelectedRoom(null);
      setRooms([]);
      setSearched(false);
      setNotice("Reservation created successfully.");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to create reservation.");
    } finally {
      setLoading(false);
    }
  }

  function resetFlow() {
    setResult(null);
    setRooms([]);
    setSelectedRoom(null);
    setSearched(false);
    setError("");
    setNotice("");
  }

  return (
    <>
      <div className="heading">
        <div>
          <p className="eyebrow">NEW BOOKING</p>
          <h1>Create a reservation</h1>
          <p className="sub">Check availability, select a room, and record the guest booking.</p>
        </div>
        {result && (
          <button className="btn secondary" onClick={resetFlow}>New booking</button>
        )}
      </div>

      {error && <div className="error">{error}</div>}
      {notice && !error && <div className="success">{notice}</div>}

      {result ? (
        <section className="panel">
          <div className="panel-head">
            <div>
              <h2>Reservation confirmed in system</h2>
              <p className="muted">The booking request has been recorded as pending.</p>
            </div>
            <span className="pill">{result.status}</span>
          </div>
          <div className="grid">
            <div className="card">
              <span className="muted">REFERENCE</span>
              <h3 style={{ marginTop: 8 }}>{result.reference}</h3>
              <p className="muted">{result.property.name}</p>
            </div>
            <div className="card">
              <span className="muted">GUEST</span>
              <h3 style={{ marginTop: 8 }}>
                {result.guests[0]?.guest.firstName} {result.guests[0]?.guest.lastName}
              </h3>
              <p className="muted">{result.guests[0]?.guest.email}</p>
            </div>
            <div className="card">
              <span className="muted">STAY</span>
              <h3 style={{ marginTop: 8 }}>{result.checkInDate.slice(0, 10)} – {result.checkOutDate.slice(0, 10)}</h3>
              <p className="muted">
                {result.rooms[0]?.room.roomType.name} · Room {result.rooms[0]?.room.roomNumber} · {result.guestCount} guest(s)
              </p>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="panel">
            <div className="panel-head">
              <div>
                <h2>1. Find availability</h2>
                <p className="muted">Choose a property and stay dates to see available rooms.</p>
              </div>
            </div>
            {properties.length ? (
              <form className="form" onSubmit={searchAvailability}>
                <div className="field">
                  <label>PROPERTY</label>
                  <select value={propertyId} onChange={(e) => setPropertyId(e.target.value)} required>
                    {properties.map((p) => (
                      <option key={p.id} value={p.id}>{p.name} ({p.currencyCode})</option>
                    ))}
                  </select>
                </div>
                <div className="field">
                  <label>GUESTS</label>
                  <input type="number" min={1} max={20} value={guests} onChange={(e) => setGuests(Number(e.target.value))} required />
                </div>
                <div className="field">
                  <label>CHECK-IN</label>
                  <input type="date" value={checkInDate} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setCheckInDate(e.target.value)} required />
                </div>
                <div className="field">
                  <label>CHECK-OUT</label>
                  <input
                    type="date"
                    value={checkOutDate}
                    min={
                      checkInDate
                        ? new Date(new Date(`${checkInDate}T00:00:00Z`).getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
                        : new Date().toISOString().slice(0, 10)
                    }
                    onChange={(e) => setCheckOutDate(e.target.value)}
                    required
                  />
                </div>
                <div className="field" style={{ justifyContent: "end" }}>
                  <button className="btn" disabled={loading}>{loading ? "Searching…" : "Find available rooms"}</button>
                </div>
              </form>
            ) : (
              <div className="empty">Create a property and rooms first.</div>
            )}
          </section>

          {searched && (
            <section className="panel" style={{ marginTop: 22 }}>
              <div className="panel-head">
                <div>
                  <h2>2. Select a room</h2>
                  <p className="muted">
                    {selectedProperty?.name} · {checkInDate} to {checkOutDate} · {guests} guest(s)
                  </p>
                </div>
              </div>
              {rooms.length ? (
                <div className="grid">
                  {rooms.map((room) => (
                    <div className="card" key={room.id} style={selectedRoom?.id === room.id ? { borderColor: "#234b38", boxShadow: "inset 0 0 0 1px #234b38" } : undefined}>
                      <h3>{room.roomType.name}</h3>
                      <p className="muted">Room {room.roomNumber}{room.floor ? ` · Floor ${room.floor}` : ""}</p>
                      <p className="muted">Up to {room.roomType.maxGuests} guests</p>
                      {room.roomType.description && <p className="muted">{room.roomType.description}</p>}
                      <div style={{ marginTop: 14 }}>
                        <button className="btn secondary" onClick={() => setSelectedRoom(room)}>
                          {selectedRoom?.id === room.id ? "Selected" : "Select room"}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">No available rooms for the selected dates.</div>
              )}
            </section>
          )}

          {selectedRoom && (
            <section className="panel" style={{ marginTop: 22 }}>
              <div className="panel-head">
                <div>
                  <h2>3. Guest details</h2>
                  <p className="muted">
                    Booking {selectedRoom.roomType.name} (Room {selectedRoom.roomNumber}) at {selectedProperty?.name}.
                  </p>
                </div>
              </div>
              <form className="form" onSubmit={createReservation}>
                <div className="field">
                  <label>FIRST NAME</label>
                  <input name="firstName" required placeholder="Ada" />
                </div>
                <div className="field">
                  <label>LAST NAME</label>
                  <input name="lastName" required placeholder="Lovelace" />
                </div>
                <div className="field">
                  <label>EMAIL</label>
                  <input name="email" type="email" required placeholder="guest@example.com" />
                </div>
                <div className="field">
                  <label>PHONE (OPTIONAL)</label>
                  <input name="phone" type="tel" placeholder="+234..." />
                </div>
                <div className="field full" style={{ display: "flex", gap: 10, alignItems: "end" }}>
                  <button className="btn" disabled={loading}>{loading ? "Creating reservation…" : "Create reservation"}</button>
                  <button type="button" className="btn secondary" onClick={() => setSelectedRoom(null)}>Cancel</button>
                </div>
              </form>
            </section>
          )}
        </>
      )}
    </>
  );
}
