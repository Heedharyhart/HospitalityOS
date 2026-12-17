export type CurrencyCode = string & { readonly __brand: "CurrencyCode" };
export type ReservationStatus =
  | "DRAFT"
  | "PENDING"
  | "CONFIRMED"
  | "CHECKED_IN"
  | "CHECKED_OUT"
  | "CANCELLED"
  | "NO_SHOW";
