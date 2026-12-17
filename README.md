# Hospitality OS V1

An original multi-property hospitality management MVP with a private management workspace and a public guest booking portal.
- Admin portal live url: https://hospitalityos-admin.netlify.app
- Booking portal live url: https://hospitalityos-booking.netlify.app
- API portal live url (backend, via tunnel): https://valves-beer-boys-fails.trycloudflare.com/api/v1/health

## Included in V1

- Organisation owner registration and login
- Opaque, server-managed sessions in secure HTTP-only cookies
- Organisation-scoped properties
- Property-scoped room types and rooms
- Public property discovery
- Availability search
- Guest booking requests are created as pending reservations; staff must confirm them in the management workspace. Reservation creation uses a Serializable transaction and an in-transaction overlap recheck
- Admin reservation list and status updates
- Guest-facing booking confirmation
- PostgreSQL + Prisma

## Not yet included

This is a functional MVP foundation, not a production-complete hotel platform. V1 does not yet include payment gateway integrations, refunds, invoices, tax rules, subscriptions, staff invitation flows, full granular permission management, housekeeping, maintenance, email/SMS delivery, rate plans, or a complete audit/event pipeline. Do not collect or store card details.

## Requirements

- Node.js 22+
- pnpm 10+
- Docker Desktop / Docker Engine with Compose

## Setup

1. Extract the ZIP and open the `hospitality-os-v1` folder in WebStorm.
2. Install dependencies:

   ```bash
   pnpm install
   ```
3. Create your environment file:

   ```bash
   cp .env.example .env
   ```
4. Start PostgreSQL:

   ```bash
   docker compose up -d
   ```
5. Generate Prisma Client and run migrations:

   ```bash
   pnpm --filter @hospitality/api prisma:generate
   pnpm --filter @hospitality/api prisma:migrate
   ```
6. Start all three apps:

   ```bash
   pnpm dev
   ```

## Local URLs

- Management app: http://localhost:3000
- Guest booking portal: http://localhost:3001
- API health: http://localhost:4000/api/v1/health

## First use

1. Open the management app.
2. Register an organisation owner account.
3. Create a property with an ISO currency code and IANA time zone.
4. Create a room type and add rooms.
5. Open the guest portal in a second tab.
6. Find your property, search dates and reserve an available room.
7. Return to the management app to view and update the reservation.

## Notes

- The API is the authority for tenant and property access. Frontend route visibility is not an access-control boundary.
- All money fields are stored in minor units with an explicit currency code.
- Property check-in/check-out dates are calendar dates. Production integrations should continue to use the property's IANA time zone for date interpretation.
- Configure HTTPS and set `SESSION_COOKIE_SECURE=true` before any production deployment.
- Use a strong random `SESSION_SECRET`; never commit `.env`.
- Review migrations and security configuration before production use.
