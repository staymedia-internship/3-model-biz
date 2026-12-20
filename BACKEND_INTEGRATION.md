# Frontend <-> Backend integration (API docs v1.1, "STAY MEDIA API")

## Done in the frontend (real mode, VITE_USE_MOCK=false)
- Session cookie login: axios `withCredentials: true` (no token in localStorage).
- CSRF: token fetched from `GET /api/security/csrf.php`, sent as `X-CSRF-Token` on POST/PATCH/DELETE, refetched after login/logout and retried once on a 403.
- Auth endpoints use the documented `.php` paths: register, verify-email, resend-verification, login, me, logout, forgot-password, reset-password, profile (GET/PATCH), change-password.
- `first_name`/`last_name` <-> our single `name` (converted in api.js only). Register now needs a first AND last name.
- Register no longer logs in: customer is sent to Login with "check your email". New page `/verify-email?token=...`; Login offers "Resend verification email".
- Password reset is an e-mail link: `/reset-password?token=...` (no OTP screen in real mode; mock keeps the OTP flow).
- On load, `me.php` confirms the session; any 401 logs the customer out locally.

## NOT available in the backend yet (frontend stays on mock for these)
Rooms, availability, events, restaurant reservations/bookings, payments, notifications, public content, menu items, contact, newsletter.
Menu categories + business units exist but need the **Bearer secret**, which must never be in React.

## Questions for the backend developer
1. Public (no secret) read endpoints for menu, menu categories, rooms, events, content.
2. Exact CSRF response key (we accept `csrf_token`, `token`, or under `data`).
3. Validation error shape (we read `errors: { field: "msg" }`).
4. Verification/reset e-mail links must point to `https://<site>/verify-email?token=` and `/reset-password?token=`.
5. CORS: allow the site origin with credentials; cookie `SameSite=None; Secure` if the API is on another domain (needs HTTPS). Simplest: one domain or a Vercel rewrite `/backend/*`.
6. Phone format: we send local `0XXXXXXXXXX`.
7. The production backend URL (docs only give localhost).

---

# v18 additions (what the frontend now expects from the backend)

## Page changes that need data
| Page | Route | Needs from backend |
|---|---|---|
| Full menu | `/menu`, `/menu?category=pizza` | Public menu categories + items (all items, with `category`). |
| One dish | `/menu/:id` | Item with several image URLs, sizes/prices, ingredients, allergens, extras, prep time, calories, spice. Today it comes from the list; a `GET /api/menu/items/{id}` is a nice-to-have. |
| One room | `/hotel/rooms/:id` | Room with `images[]`, amenities, bed, size, max guests, long description. |
| One event | `/club/events/:id` | Event with `images[]`, date/time, price or free entry, description, type. |
| Facilities | `/restaurant/facilities`, `/hotel/facilities`, `/club/facilities` | Facilities (+ services, house rules for hotel) per business unit. |
| Enquiries | `/restaurant/enquiry`, `/hotel/enquiry`, `/club/enquiry` | `POST /api/enquiries` accepting `unit` (restaurant/hotel/club), common fields (name, email, phone, message) and a `details` object whose keys depend on the unit (see `src/data/enquiryFields.js`). |
| Gallery | `/gallery` | Photos with a `unit` field and a `category`. |

## Guest bookings (login no longer required to reserve)
- Restaurant, hotel and club bookings can be created by a visitor who is not logged in. Send name, phone and email with the booking.
- If a session exists, attach `user_id`; otherwise `user_id = null`.
- New "Find my booking" page (`/booking-lookup`): `POST /api/bookings/lookup` with `{ reference, email }` returns the booking only when both match. Guests cancel with `reference + email` too.
- Backend must rate-limit lookup and never return a booking on an e-mail mismatch (don't reveal whether the reference exists).

## Payments: ON HOLD
Hotel/club flows still show the deposit/full choice and a mock payment screen. Do not build payment endpoints until the client confirms the provider. Frontend calls stay isolated in `paymentsApi`.

## Images before the database exists
- Now: put files in `public/images/gallery/` (see the README there). They deploy with the site on Vercel.
- Later: upload from the admin to Cloudinary (or the backend's uploads folder) and store only the URL in MySQL; the frontend just reads `image` URLs.
