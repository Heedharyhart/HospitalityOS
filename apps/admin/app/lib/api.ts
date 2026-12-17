export const API =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

export type UserSession = {
  user: { id: string; email: string; firstName?: string | null; lastName?: string | null };
  organisation: { id: string; name: string; slug: string } | null;
  role: string;
};

export type Property = {
  id: string;
  name: string;
  countryCode: string;
  currencyCode: string;
  timeZone: string;
  _count?: { rooms: number; reservations: number };
};

export type Reservation = {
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

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function api(path: string, options: RequestInit = {}) {
  const response = await fetch(`${API}${path}`, {
    ...options,
    credentials: "include",
    headers: { "Content-Type": "application/json", ...options.headers },
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok)
    throw new ApiError(response.status, errorMessage(data, "Something went wrong."));
  return data;
}
