"use client";

import { FormEvent, useEffect, useState } from "react";

const API = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";
type Property = {
  id: string;
  name: string;
  slug: string;
  countryCode: string;
  currencyCode: string;
  timeZone: string;
};
type Room = {
  id: string;
  roomNumber: string;
  floor?: string;
  roomType: { name: string; maxGuests: number; description?: string };
};

async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.message || "Request failed.");
  return data;
}

export default function BookingPage() {
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertyId, setPropertyId] = useState("");
  const [checkInDate, setCheckInDate] = useState("");
  const [checkOutDate, setCheckOutDate] = useState("");
  const [guests, setGuests] = useState(2);
  const [rooms, setRooms] = useState<Record<string, Room[]>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState<any>(null);
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);

  useEffect(() => {
    api("/public/properties")
      .then((items: Property[]) => {
        setProperties(items);
        if (items[0]) setPropertyId(items[0].id);
      })
      .catch((e: any) => setError(e.message));
  }, []);

  async function search(e: FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setConfirmation(null);
    setSelectedRoom(null);
    setRooms({});
    try {
      if (!propertyId || !checkInDate || !checkOutDate)
        throw new Error("Choose a property and both stay dates.");
      const available = await api(
        `/public/availability?propertyId=${encodeURIComponent(propertyId)}&checkInDate=${checkInDate}&checkOutDate=${checkOutDate}&guests=${guests}`,
      );
      setRooms({ [propertyId]: available });
      if (!available.length)
        setError(
          "No rooms match those dates and guest requirements. Try different dates or another property.",
        );
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  async function book(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedRoom) return;
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    try {
      const result = await api("/public/reservations", {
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
          phone: form.get("phone"),
        }),
      });
      setConfirmation(result);
      setSelectedRoom(null);
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="page">
      <nav>
        <strong>
          HOSPITALITY<span>OS</span>
        </strong>
        <a href="#discover">DISCOVER STAYS</a>
      </nav>
      <section className="hero" id="discover">
        <p className="eyebrow">A MORE CONSIDERED WAY TO STAY</p>
        <h1>
          Find a place
          <br />
          to feel at home.
        </h1>
        <p>
          Discover independently managed stays and book directly with the people
          who make them special.
        </p>
        <form className="searchbox" onSubmit={search}>
          <div className="field">
            <label>PROPERTY</label>
            <select
              value={propertyId}
              onChange={(e) => setPropertyId(e.target.value)}
              required
            >
              <option value="">Choose a property</option>
              {properties.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {p.countryCode}
                </option>
              ))}
            </select>
          </div>
          <div className="field">
            <label>CHECK-IN</label>
            <input
              type="date"
              value={checkInDate}
              min={new Date().toISOString().slice(0, 10)}
              onChange={(e) => setCheckInDate(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>CHECK-OUT</label>
            <input
              type="date"
              value={checkOutDate}
              min={
                checkInDate
                  ? new Date(
                      new Date(`${checkInDate}T00:00:00Z`).getTime() +
                        24 * 60 * 60 * 1000,
                    )
                    .toISOString()
                    .slice(0, 10)
                  : new Date().toISOString().slice(0, 10)
              }
              onChange={(e) => setCheckOutDate(e.target.value)}
              required
            />
          </div>
          <div className="field">
            <label>GUESTS</label>
            <select
              value={guests}
              onChange={(e) => setGuests(Number(e.target.value))}
            >
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </div>
          <button className="btn" disabled={loading || !properties.length}>
            {loading ? "Searching…" : "Find a stay"}
          </button>
        </form>
        {error && <div className="error">{error}</div>}
        {confirmation && (
          <div className="notice">
            <strong>Booking request received.</strong>
            <br />
            Your reference is {confirmation.reference}. The property will review
            your request and contact you using the email provided.
          </div>
        )}
      </section>
      <section className="results">
        <h2>
          {Object.keys(rooms).length
            ? "Available rooms"
            : "Discover properties"}
        </h2>
        {Object.keys(rooms).length ? (
          <div className="property-grid">
            {properties
              .filter((p) => p.id === propertyId)
              .map((p) => (
                <article className="property" key={p.id}>
                  <h3>{p.name}</h3>
                  <p className="muted">
                    {p.countryCode} · Local time zone: {p.timeZone}
                  </p>
                  {rooms[p.id]?.map((room) => (
                    <div className="room" key={room.id}>
                      <div>
                        <strong>{room.roomType.name}</strong>
                        <div className="muted">
                          Room {room.roomNumber} · Up to{" "}
                          {room.roomType.maxGuests} guests
                        </div>
                      </div>
                      <button
                        className="btn"
                        onClick={() => setSelectedRoom(room)}
                      >
                        Reserve
                      </button>
                    </div>
                  ))}
                </article>
              ))}
          </div>
        ) : (
          <div className="property-grid">
            {properties.map((p) => (
              <article className="property" key={p.id}>
                <h3>{p.name}</h3>
                <p className="muted">
                  {p.countryCode} · {p.currencyCode}
                </p>
                <p className="muted">
                  Select this property in the search above to check
                  availability.
                </p>
                <button
                  className="btn"
                  onClick={() => {
                    setPropertyId(p.id);
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                >
                  Check availability
                </button>
              </article>
            ))}
          </div>
        )}
        {selectedRoom && (
          <article className="property" style={{ marginTop: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}>
              <h3>Guest details · {selectedRoom.roomType.name}</h3>
              <button className="btn" onClick={() => setSelectedRoom(null)}>
                Close
              </button>
            </div>
            <form className="booking-form" onSubmit={book}>
              <div className="field">
                <label>FIRST NAME</label>
                <input name="firstName" required />
              </div>
              <div className="field">
                <label>LAST NAME</label>
                <input name="lastName" required />
              </div>
              <div className="field">
                <label>EMAIL</label>
                <input name="email" type="email" required />
              </div>
              <div className="field">
                <label>PHONE (OPTIONAL)</label>
                <input name="phone" type="tel" />
              </div>
              <div className="field full">
                <button className="btn" disabled={loading}>
                  {loading ? "Submitting…" : "Request booking"}
                </button>
              </div>
            </form>
          </article>
        )}
      </section>
      <footer>
        <span>HOSPITALITY OS</span>
        <span>Thoughtful stays. Simpler booking.</span>
      </footer>
    </main>
  );
}
