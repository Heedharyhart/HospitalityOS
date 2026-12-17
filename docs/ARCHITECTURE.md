# Hospitality OS V1 Architecture

## Applications

- `apps/admin`: private Next.js management workspace.
- `apps/booking`: public Next.js discovery and booking portal.
- `apps/api`: NestJS API shared by both frontends.

The browser clients never connect directly to PostgreSQL. Domain rules and access checks live in the API.

## Tenant model

An organisation owns properties. The registering user receives an active organisation membership with the `OWNER` role. Every private API request resolves the session, verifies membership, and scopes data queries to the authenticated organisation. Property operations additionally verify that the property belongs to that organisation.

## V1 domain modules

- Authentication and sessions
- Organisation and property management
- Room types and rooms
- Public discovery and availability
- Reservations and reservation status

## Reservation consistency

A public availability search is advisory. Reservation creation rechecks the requested room and date range inside a database transaction. The API uses a Serializable transaction and an in-transaction overlap recheck. A dedicated allocation table with a GiST exclusion constraint is documented as a future hardening option. A transaction is retried by the client with another room if a concurrent booking wins.

## Security baseline

- Passwords are hashed with bcrypt.
- Session tokens are random, stored only as SHA-256 hashes, and sent in HttpOnly cookies.
- Session cookie is SameSite=Lax and Secure in production.
- Authenticated API routes require a valid session and active organisation membership.
- Organisation and property IDs from the client are never treated as proof of access.
- DTO validation rejects unknown fields.
- Public booking endpoints accept only explicitly whitelisted fields.

## Money and dates

Prices are integer minor units with explicit ISO currency codes. Reservation stay dates use SQL `DATE`; they represent property-local calendar dates, not UTC instants. Properties store an IANA time-zone identifier.

## Known V1 boundaries

Payment gateway integrations, refund processing, invoicing, tax calculation, subscriptions, advanced RBAC, staff invitation, operational task modules and production observability are future milestones.
