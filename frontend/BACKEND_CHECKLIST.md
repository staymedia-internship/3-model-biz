# Backend developer checklist

The React frontend is finished and tested against sample data. This list is everything the backend (PHP + database) must provide so the frontend can switch from sample data to the real API.

**Source of truth:** `API_CONTRACT.md` (every route, request and response). **Sample records:** `src/services/seeds.js` (the exact fields each record has, usable as starting data). If something here disagrees with the contract, the contract wins, and tell the frontend developer so one of them is fixed.

## 0. How to connect the frontend
1. In the frontend's `.env`: `VITE_USE_MOCK=false` and `VITE_API_URL=<your backend address>`; restart `npm run dev`.
2. Every response is `{ "success": true|false, "message": "...", "data": { ... } }`. Errors use HTTP status codes (400, 401, 403, 404, 409, 422, 500) and a `message`; validation errors also send `errors: { field: "message" }`.
3. Logged-in requests send `Authorization: Bearer <token>`. The login/register response returns `{ token, user: { id, name, email, phone, role } }` (`role` is `customer`).
4. Allow the frontend's address in CORS (local `http://localhost:5173` and the live site), and serve everything over HTTPS when live.

## 1. Decide / confirm first
- [ ] Database design agreed (suggested tables below) and who owns the admin side. **The admin dashboard is being built separately**, so sections 26 (Admin API) of the contract are only needed if that admin uses them. The **public** parts (sections 24 and 25) are always needed.
- [ ] Payment gateway chosen (Paystack or Flutterwave) and test keys available.
- [ ] Email provider chosen (SMTP, Brevo, Mailgun, etc.) and a sending address/domain set up.
- [ ] Refund and cancellation policy confirmed (frontend currently assumes: customers cancel online up to 48 hours before; deposit is 30%; both numbers come from `siteInfo`).

## 2. Suggested tables
users (id, name, email unique, phone, password_hash, role, active, created_at) · password_resets (user, otp_hash, expires_at, attempts) · bookings (reference unique, unit, user_id, room_id/event_id, title, start_date, end_date, time, guests, total, amount_paid, status, payment_status, requests, admin_note, details json, customer name/email/phone snapshot, created_at) · payments (id, reference unique, booking_ref, amount, status, method, gateway_data, created_at) · notifications (user_id, type, title, text, link, read, created_at) · menu_categories · menu_items (incl. sizes/extras as json or child tables) · rooms · room_blocks · events · club_tables · facilities and rules (restaurant, hotel, club) · opening_hours · gallery · posts · reviews · faqs · pages · timeline · team · site_info (one row) · newsletter_subscribers · enquiries (contact form).

## 3. Authentication (contract sections 1-6)
- [ ] Register, login, logout, current user (`me`), forgot password -> OTP by email -> verify OTP -> reset password, change password, update profile.
- [ ] Passwords hashed with `password_hash()` (bcrypt/argon2). Never store or log plain passwords or OTPs (store an OTP hash with expiry, e.g. 10 minutes, and a limit on attempts).
- [ ] Rate-limit login, register and OTP requests. Return the same message for wrong email and wrong password.
- [ ] A user with `active = false` cannot log in (`403`, "This account has been deactivated.").
- [ ] Token/session expires; a bad or expired token returns `401` (the frontend then logs the user out).

## 4. Public content (sections 8-12 and 24)
- [ ] `GET /api/content/{name}` for every name listed in section 24. Only return public records (not hidden, not drafts, not inactive events).
- [ ] `GET /api/menu` (category counts calculated from the dishes), `GET /api/menu/{id}`, `GET /api/hotel/rooms`, `GET /api/hotel/availability`, `GET /api/club/events`.
- [ ] Availability: a room is sold out when a `room_blocks` row overlaps the dates (end date inclusive) **or** non-cancelled bookings for that room overlapping the dates reach the room's `roomsTotal`. Check the guest limit too.
- [ ] Contact form, newsletter subscribe (store, avoid duplicates, send a confirmation).
- [ ] If the other admin edits content in the database, these endpoints must read from the same tables.

## 5. Bookings (sections 13-17)
- [ ] **Login required** to create any booking (`401` otherwise). There is no guest booking.
- [ ] **The server calculates every price.** Never trust a price, total or deposit sent by the browser. Hotel: price x nights. Club: table minimum spend, or entry fee x guests when there is no table. Restaurant: free.
- [ ] Re-check availability and capacity at the moment of booking, inside a database transaction, so two people can't book the last room.
- [ ] Reference numbers: `BKG-`, `HTL-`, `CLB-` + unique number.
- [ ] Payment choice: `deposit` = `depositPercent` of the total (rounded to the nearest 100 naira), or `full`. Read `depositPercent` and `cancelHoursBefore` from `site_info`, not constants.
- [ ] `GET /api/bookings/mine` returns **only the logged-in customer's** bookings. `GET /api/bookings/{ref}` must refuse (`404`) someone else's booking.
- [ ] Cancel: only the owner, only if more than `cancelHoursBefore` hours remain and the status allows it. If money was paid, set `payment_status` to `refund_pending`.
- [ ] Pay balance on an existing booking.
- [ ] Statuses: `pending | confirmed | completed | cancelled`. Payment statuses: `not_required | unpaid | deposit_paid | paid | refund_pending | refunded`.

## 6. Payments (sections 18-20)
- [ ] Create a payment with the gateway on the server and return `paymentUrl`; the frontend redirects to it and comes back to `/payment/callback?reference=...`.
- [ ] `GET /api/payments/verify?reference=` must **verify with the gateway** (server to server) and check the paid amount and currency match what was due. Never mark a booking paid because the browser says so.
- [ ] Add a gateway **webhook** too (people close the tab before returning). Verify its signature. Make everything **idempotent** (the same payment confirmed twice must not be added twice).
- [ ] A successful payment updates `amount_paid` and `payment_status`, confirms a pending booking, records the payment, creates a notification and sends the email.
- [ ] Keep failed attempts as payment rows with status `failed`.
- [ ] `GET /api/payments/mine` (customer payment history).
- [ ] Gateway secret keys live only in server environment variables.

## 7. Notifications and email (sections 21-25)
- [ ] Notifications: list (with `unread` count), mark one read, mark all read, own records only. Create one when a booking is received, a payment succeeds, a booking is cancelled, or staff change a status.
- [ ] Send the 7 emails; ready-made HTML is in `emails/` (welcome, otp, booking_received, payment_received, booking_confirmed, booking_cancelled, reminder). Wording and variables are in `emails/README.md`.
- [ ] Reminder email 24 hours before a booking: a scheduled job (cron).
- [ ] A failed email must never make a booking or payment fail; log it and retry.

## 8. Security (non-negotiable)
- [ ] All database access through prepared statements (PDO) - no string-built SQL.
- [ ] Validate and sanitise every input on the server. The frontend checks are only for convenience.
- [ ] A customer can only read or change their own data (check the owner on every route).
- [ ] If file uploads exist: check the real file type, limit size (8 MB), rename files, store outside the code folder.
- [ ] Secrets (database, gateway, email) only in server environment variables, never in Git.
- [ ] HTTPS only, secure headers, error messages that never leak stack traces or SQL.
- [ ] Admin routes (if used) check `role = admin` on the server for every request.

## 9. Done means
- [ ] Each route tested (Postman or similar) for success, validation error, unauthorised and not-found.
- [ ] Frontend run with `VITE_USE_MOCK=false` and every flow passes by hand: register, login, forgot password, book restaurant/hotel/club, pay deposit, pay balance, pay in full, cancel, notifications, payment history, profile.
- [ ] A booking made by one customer is invisible to another; two people can't take the last room; a repeated payment confirmation doesn't double-count.
