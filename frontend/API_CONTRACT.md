# Sarab Restaurant - API Contract

**For the backend (PHP) developer.** The React interface is already built to this contract
(`src/services/api.js`). If something here is hard to build, tell the frontend developer and
we'll change the interface instead - route names live in ONE place (`ENDPOINTS` in `api.js`).

## Conventions

- Base URL: set in the frontend `.env` as `VITE_API_URL` (e.g. `http://localhost:8000`)
- All requests and responses are JSON (`Content-Type: application/json`)
- **Success** responses (HTTP 200/201):
  ```json
  { "success": true, "message": "Human readable text", "data": { } }
  ```
- **Error** responses (HTTP 4xx/5xx):
  ```json
  { "success": false, "message": "Text shown to the user", "errors": { "email": "Field-specific text" } }
  ```
  `errors` is optional. When present, each key is a form field name (`name`, `email`, `phone`, `password`)
  and the text is shown directly under that field. Use HTTP **422** for validation errors, **401** for bad
  login, **400** for other bad input.
- After login/register the frontend sends `Authorization: Bearer <token>` on every request.
- **CORS:** allow origin `http://localhost:5173` (and the live domain later), methods `GET, POST, PUT, DELETE, OPTIONS`,
  headers `Content-Type, Authorization`. The browser sends an `OPTIONS` preflight first - it must return 200/204.

## The user object (returned by login and register)

```json
{ "id": 12, "name": "Aramide Opoola", "email": "aramide@example.com", "phone": "+2348031234567", "role": "customer" }
```

`role` is one of `customer`, `admin`, `management`. One login endpoint serves everyone; the frontend
will send admins to the admin dashboard later based on `role`.

---

## 1. Register - `POST /api/auth/register`

Request:
```json
{ "name": "Aramide Opoola", "email": "aramide@example.com", "phone": "+2348031234567", "password": "Secret123" }
```
Success `201`:
```json
{ "success": true, "message": "Account created.", "data": { "token": "<string>", "user": { } } }
```
Errors: `422` with `errors` (e.g. `{ "email": "This email is already registered." }`).

Rules (the frontend checks these too, but the server must re-check):
name >= 2 chars; valid email, unique; phone = `+234` followed by exactly 10 digits; password >= 8 chars with at least one letter and one number.
Store passwords with `password_hash()` - never plain text.

## 2. Login - `POST /api/auth/login`

Request:
```json
{ "email": "aramide@example.com", "password": "Secret123", "remember": true }
```
Success `200`: same `data` shape as register (`token` + `user`).
`remember: true` means the user ticked "Remember me for 30 days" - use a longer token lifetime.
Error `401`: `{ "success": false, "message": "Invalid email or password." }` (don't reveal which one was wrong).

## 3. Forgot password - `POST /api/auth/forgot-password`

Request: `{ "email": "aramide@example.com" }`

Behaviour: generate a **4-digit** code, email it, expire it after ~10 minutes.
Success `200`: `{ "success": true, "message": "If that email exists, a code has been sent.", "data": {} }`
**Always return 200 even if the email isn't registered** (prevents people discovering who has an account).
Also used by the "Resend code" button - rate-limit it (e.g. 1 request / 30 seconds per email).

## 4. Verify code - `POST /api/auth/verify-otp`

Request: `{ "email": "aramide@example.com", "otp": "1234" }`

Success `200`: `{ "success": true, "message": "Code verified.", "data": { "resetToken": "<random string>" } }`
Error `400`: `{ "success": false, "message": "That code is incorrect or has expired." }`
Limit attempts (e.g. 5 wrong tries invalidates the code). `resetToken` should be single-use and short-lived (~15 min).

## 5. Reset password - `POST /api/auth/reset-password`

Request: `{ "email": "aramide@example.com", "resetToken": "<from step 4>", "password": "NewSecret123" }`

Success `200`: `{ "success": true, "message": "Password updated.", "data": {} }`
Error `400`: invalid/expired token. Error `422`: password breaks the rules above (`errors.password`).
Invalidate the `resetToken` after use.

## 6. Logout - `POST /api/auth/logout`

Headers: `Authorization: Bearer <token>` - Body: `{}`
Success `200`: `{ "success": true, "message": "Logged out.", "data": {} }`
(Optional to invalidate the token server-side; the frontend always clears its own copy.)

---

## Open questions for the backend developer

1. Token style: a JWT, or a random string stored in the database? (Either works with this contract.)
   If you prefer PHP **sessions/cookies**, tell us - the frontend change is small.
2. Can you email the 4-digit code from the first version, or should we plan for a delay?
3. Final route names, if you want anything other than `/api/auth/...`.

---

# Restaurant homepage endpoints

Same conventions as above (`{success,message,data}` / `{success:false,message,errors}`). These need no login
(guests can use them); if a Bearer token is sent, link the record to that user.

## 6. Menu - `GET /api/menu` (the list)

Success `200` `data`:
```json
{
  "totalItems": 99,
  "categories": [
    { "id": "pizza", "name": "Pizza", "pill": "Pizza", "count": 18, "image": "https://.../pizza.jpg", "hidden": false }
  ],
  "items": [
    { "id": 2, "name": "Margherita Royale", "category": "pizza",
      "description": "Short text for the card", "price": 8500, "priceFrom": true, "oldPrice": 10500,
      "rating": 4.9, "reviews": 95, "badge": "New", "image": "https://.../x.jpg" }
  ]
}
```
- `category` on an item = the `id` of a category. `oldPrice`, `badge`, `image` may be `null`.
- `hidden: true` categories are not shown as a card on the page (their dishes still appear under "All").
- `price` is a number in Naira, no decimals (6500 = N6,500). Currency is set on the frontend (`SITE.currency`).
- `priceFrom: true` means the dish has several sizes and `price` is the SMALLEST size price (card shows "From").
- Categories on the restaurant today: Burgers, Pizza, Fried Chicken, Wraps, Desserts, Fast Food, Pasta.

## 6b. One dish in full - `GET /api/menu/{id}`

Called when a customer taps "View Details". Returns ALL the list fields above PLUS the detail fields.
Full spec, example JSON and suggested database tables: see **BACKEND_FOOD_DETAILS.md**.
Errors: `404` `{ "success": false, "message": "This dish could not be found." }`

## 7. Create a booking - `POST /api/bookings`

ONE endpoint for all three businesses (the site is a single platform with one login). `businessUnit` says which one.
Restaurant and hotel send bookings today (hotel: section 12); club will use the same endpoint later with its own fields.

Request (restaurant):
```json
{ "businessUnit": "restaurant", "name": "Aramide", "phone": "+2348031234567", "email": "a@b.com", "guests": "2",
  "date": "2026-12-05", "time": "19:30", "requests": "Window seat please" }
```
- `businessUnit` is one of `restaurant`, `hotel`, `club`.
- `date` is `YYYY-MM-DD` (must not be in the past), `time` is `HH:mm` (24h), `requests` optional.
- Please store a `status` on every booking (`pending`, `confirmed`, `cancelled`) - the customer portal and admin dashboard will use it.
Success `201`: `{ "success": true, "message": "Booking received.", "data": { "reference": "BKG-1042" } }`
Errors: `422` with field `errors` (`name, phone, email, guests, date, time`). Return `409` with a message if the slot is full.

## 7b. One account for everything

Login/register (sections 1-2) serve the restaurant, hotel and club alike. A logged-in customer's token is sent on
booking requests; link the booking to that user so one portal can list bookings from every business.

## 8. Contact message - `POST /api/contact`

Request: `{ "name": "...", "email": "...", "phone": "" , "subject": "general", "message": "..." }`
`subject` is one of the values in `SUBJECT_OPTIONS` (`src/data/content.js`). `phone` optional.
Success `201`: `{ "success": true, "message": "Message sent." }`

## 9. Newsletter - `POST /api/newsletter`

Request: `{ "email": "a@b.com" }`
Success `201`: `{ "success": true, "message": "Subscribed." }`. Duplicate email -> `422` with `errors.email`.

# Hotel endpoints

## 10. Rooms - `GET /api/hotel/rooms`

Success `200`:
```json
{ "success": true, "data": { "rooms": [
  { "id": "deluxe", "name": "Deluxe Room", "pricePerNight": 65000, "maxGuests": 3, "sizeSqm": 30, "bed": "1 King bed",
    "roomsTotal": 4, "badge": "Popular", "images": ["https://.../deluxe-1.jpg"],
    "description": "short text for the card", "longDescription": "full text for the pop-up window",
    "amenities": ["ac", "wifi", "tv", "bath", "breakfast", "minibar", "kettle"] }
] } }
```
- `pricePerNight` is a whole number in naira. `images` may be empty (the site shows a placeholder). `badge` may be `null`.
- `amenities` are short words; the allowed list and labels are in `src/features/hotel/data/rooms.js` (`AMENITY_LABELS`).
  Tell us if you want to add more and we add the icon.

## 11. Availability - `GET /api/hotel/availability?checkIn=2026-12-06&checkOut=2026-12-08&guests=2`

Dates are `YYYY-MM-DD`. `checkOut` must be after `checkIn` (else `422` with `errors.checkOut`). Success `200`:
```json
{ "success": true, "data": { "checkIn": "2026-12-06", "checkOut": "2026-12-08", "nights": 2, "rooms": [
  { "id": "deluxe", "available": true,  "reason": null,              "roomsLeft": 3, "nights": 2, "totalPrice": 130000 },
  { "id": "suite",  "available": false, "reason": "sold_out",        "roomsLeft": 0, "nights": 2, "totalPrice": 360000 },
  { "id": "standard","available": false,"reason": "too_many_guests", "roomsLeft": 0, "nights": 2, "totalPrice": 90000 }
] } }
```
- Return ALL rooms, with `available` true/false. `reason` is `null`, `sold_out` or `too_many_guests` (guests > `maxGuests`).
- `totalPrice` = `pricePerNight x nights`. The site recalculates it for display, but the server's price is the truth.

## 12. Book a room - `POST /api/bookings` with `businessUnit: "hotel"`

Same endpoint as section 7. Request:
```json
{ "businessUnit": "hotel", "roomId": "deluxe", "checkIn": "2026-12-06", "checkOut": "2026-12-08", "guests": "2",
  "name": "Ada Obi", "phone": "+2348030000000", "email": "ada@example.com", "requests": "Late arrival" }
```
Success `201`: `{ "success": true, "message": "Booking received.", "data": { "reference": "HTL-1042", "nights": 2, "totalPrice": 130000 } }`
- Check availability again on the server when saving (two people may book the last room). If it is gone, return `409` with a message.
- Store `status` = `pending`. The hotel confirms it later (customer portal and admin dashboard will show the status).
- The site shows "Pending confirmation" and promises a confirmation email, so please send one.

# Club endpoints

## 13. Events - `GET /api/club/events`

Upcoming events only (date today or later), soonest first. Success `200`:
```json
{ "success": true, "data": { "events": [
  { "id": "afro-friday", "title": "Afrobeats Friday", "type": "DJ Night", "date": "2026-12-04", "time": "10:00 PM",
    "lineup": "DJ Spinall & guests", "entryFee": 5000, "description": "...", "image": "https://.../afro.jpg" }
] } }
```
- `type` is one of `DJ Night`, `Live Music`, `Special` (the filter chips on the site; tell us if you add more).
- `entryFee` is naira, `0` means free entry. `image` may be `null` (placeholder shown).

## 14. Reserve a table - `POST /api/bookings` with `businessUnit: "club"`

Request:
```json
{ "businessUnit": "club", "eventId": "afro-friday", "date": "2026-12-04", "tableType": "vip", "guests": "4",
  "name": "Ada Obi", "phone": "+2348030000000", "email": "ada@example.com", "requests": "Birthday" }
```
- `tableType` is `entry`, `standard`, `vip` or `booth`. Table limits (max guests) and minimum spend are in `src/features/club/data/club.js`
  (`TABLE_TYPES`); please enforce the same limits (`422` with `errors.guests`).
Success `201`: `{ "success": true, "message": "Booking received.", "data": { "reference": "CLB-1042" } }`
- Store `status` = `pending`; return `409` if the tables for that night are full; send a confirmation email when the club confirms.

# Booking rules and payments

## 15. Only logged-in customers can book (client decision)

`POST /api/bookings` (sections 7, 12, 14) must require the customer's token. No token / expired token -> `401`.
The site already hides every booking form from logged-out visitors, but the server must enforce it too.

## 16. Payment options: deposit or full amount (client decision)

Every booking that costs money sends `paymentOption`: `"deposit"` or `"full"`.
- Hotel: total = `pricePerNight x nights`.
- Club: total = the table's minimum spend, or (entry fee x guests) for "entry only". Free-entry nights with no table cost nothing (no payment step).
- Restaurant: table reservations are free (no payment).
- Deposit = `depositPercent` of the total (currently **30%**, a setting in `src/data/site.js`, rounded to the nearest N100); full = 100%.
  The server must recalculate the amount itself and never trust an amount sent by the browser.

Success `201` for a booking that needs payment:
```json
{ "success": true, "data": { "reference": "HTL-1042", "amountDue": 39000, "balance": 91000,
  "paymentUrl": "https://checkout.paystack.com/xxxx" } }
```
The site redirects the customer to `paymentUrl` (Paystack or Flutterwave). When the gateway confirms the payment (webhook),
set the booking `paymentStatus` to `deposit_paid` or `paid` and send the confirmation email.
After paying, the gateway sends the customer back to `/payment/callback?reference=HTL-1042` - **this return page is not built yet**
(frontend task once the gateway is chosen). In mock mode the site shows its own test payment screen instead.
Suggested booking fields: `status` (`pending|confirmed|cancelled`), `paymentStatus` (`unpaid|deposit_paid|paid|refunded`), `amountPaid`, `balanceDue`.

# Customer portal, payment return page and emails

All endpoints below need the customer's token (`401` without it). A customer only ever sees their OWN bookings.

## 17. My bookings - `GET /api/bookings/mine`
```json
{ "success": true, "data": { "bookings": [ {
  "reference": "HTL-2041", "unit": "hotel", "title": "Deluxe Room",
  "startDate": "2026-12-14", "endDate": "2026-12-16", "time": null, "guests": 2,
  "total": 130000, "amountPaid": 39000,
  "status": "confirmed", "paymentStatus": "deposit_paid",
  "details": [["Nights", "2"], ["Bed", "1 King bed"]], "requests": "Late arrival",
  "customer": { "name": "Ada Obi", "email": "ada@example.com", "phone": "+2348030000000" }, "createdAt": "2026-11-27T10:00:00" } ] } }
```
- `unit`: `restaurant | hotel | club`. `endDate` only for hotel stays (else `null`). `time` for restaurant/club (else `null`).
- `status`: `pending | confirmed | completed | cancelled`. `paymentStatus`: `not_required | unpaid | deposit_paid | paid | refund_pending | refunded`.
- `title`: room name / event name / "Table for 4". `details`: list of `[label, value]` pairs shown as extra rows (room bed, table type, seating...).
- All money is whole naira. The site works out "completed" for past dates itself; you may also send `completed`.

## 18. One booking - `GET /api/bookings/{reference}`
Same object as above. `404` if it does not exist or belongs to someone else.

## 19. Cancel - `POST /api/bookings/{reference}/cancel`
Allowed only while status is `pending`/`confirmed` AND the start is at least `cancelHoursBefore` (48, a placeholder in `src/data/site.js`) away; else `409` with a message.
Returns the updated booking. If money was paid, set `paymentStatus` = `refund_pending` (refund policy still to be decided by the client). Send the "booking_cancelled" email.

## 20. Pay the remaining balance - `POST /api/bookings/{reference}/pay-balance`
Returns `{ "paymentUrl": "https://checkout.paystack.com/..." }`. The site redirects the customer there.

## 21. Payment return page - `GET /api/payments/verify?reference=HTL-2041`
The gateway sends the customer to `https://yoursite/payment/callback?reference=HTL-2041` (set this as the gateway's callback/redirect URL).
That page calls this endpoint; the SERVER must ask the gateway whether the payment really succeeded (never trust the URL).
Returns `{ "booking": { ...same object as section 18... }, "paid": true }`. `paid` is false when no successful payment exists yet. `404` for an unknown reference.

## 22. Profile - `POST /api/account/profile` and `POST /api/account/change-password`
- Profile: `{ "name": "...", "phone": "..." }` -> `{ "user": { id, name, email, phone } }`.
- Password: `{ "currentPassword": "...", "newPassword": "..." }`. Wrong current password -> `422` with `errors.currentPassword`. New password rule: 8+ characters, at least one letter and one number.

## 23. E-mails the backend must send
The wording and design of all 7 emails are in the `emails/` folder (HTML files + README listing when each is sent):
welcome, otp (password reset code), booking_received, payment_received (the receipt), booking_confirmed, booking_cancelled, reminder (24h before, scheduled job).
Edit wording in `src/features/emails/templates.js` and run `npm run export:emails` to regenerate. Replace the sample values (Ada Obi, HTL-2041...) with real data and HTML-escape them.

## 24. Public content (what the admin edits) - `GET /api/content/{name}`
Returns `{ "items": [ ... ] }`. Public, no login. The site reads these on page load. `{name}` is one of:
`menuCategories, menuItems, rooms, roomBlocks*, events, clubTables, clubFacilities, clubRules, hotelFacilities, hotelRules, restaurantFacilities, restaurantServices, openingHours, gallery, posts, reviews, faqs, timeline, team, pages, siteInfo` (*roomBlocks is admin-only).
Record shapes = the objects in `src/services/seeds.js` (the starting sample data is the contract). Notes:
- Only return what should be public: skip `hidden: true` rooms/dishes, `published: false` posts/reviews, `active: false` events.
- `GET /api/menu`, `/api/hotel/rooms`, `/api/club/events` (sections 8-12) stay as they are; they must reflect the same data. `/api/menu` computes each category `count` from its dishes.
- `/api/hotel/availability` must treat a room as sold out when (a) a `roomBlocks` row overlaps the dates (end date inclusive) or (b) the number of non-cancelled bookings of that room overlapping the dates is >= `roomsTotal`.
- `siteInfo` (one record): name, tagline, phone, email, whatsapp, address, fullAddress, hours, promo, description, homeHeading, homeText, depositPercent, cancelHoursBefore. The server must use `depositPercent` and `cancelHoursBefore` itself when pricing and cancelling.
- Blog `body` and legal-page `text` are plain text (blank line = new paragraph; `## Heading` starts a legal section).

## 25. Customer portal extras
- `GET /api/notifications` -> `{ "notifications": [{ id, type: "booking"|"payment", title, text, link, read, createdAt }], "unread": 2 }` (only the logged-in customer's). `POST /api/notifications/{id}/read`, `POST /api/notifications/read-all`.
- `GET /api/payments/mine` -> `{ "payments": [{ id, reference, bookingRef, unit, amount, status: "success"|"failed"|"pending", method, createdAt }] }`.
- Create a notification when: a booking is received, a payment succeeds, the admin changes a booking's status, a booking is cancelled.
- `GET /api/bookings/mine` must return ONLY the logged-in customer's bookings.

## 26. Admin API - every route requires a logged-in user whose `role` is `admin` (else `403`)
Hiding the pages in the browser is NOT security. Check the role on the server for every request.
| Route | What it does |
|---|---|
| `GET /api/admin/overview` | `{ totals:{bookings,pending,revenue,revenueThisMonth,customers,outstanding,todayArrivals}, byUnit:[{unit,bookings,revenue}], byStatus:[{status,count}], daily:[{date,bookings,revenue}] (last 14 days), recent:[booking x6] }` |
| `GET /api/admin/bookings?unit=&status=&payment=&q=&from=&to=` | `{ bookings: [...] }` all customers' bookings, newest first (`from`/`to` filter the booking-created date) |
| `GET /api/admin/bookings/{ref}` | `{ booking, payments:[...] }` |
| `PUT /api/admin/bookings/{ref}` | body any of `{ status, paymentStatus, adminNote }`. Changing status notifies the customer (notification + e-mail: booking_confirmed / booking_cancelled) |
| `POST /api/admin/bookings/{ref}/payments` | `{ amount, method: "cash"\|"bank transfer"\|"pos" }` desk payment. `422` if amount <= 0 or > balance. Updates amountPaid / paymentStatus, confirms a pending booking |
| `POST /api/admin/bookings/{ref}/refund` | marks `paymentStatus: "refunded"` |
| `GET /api/admin/payments?status=&unit=&q=&from=&to=` | `{ payments: [...] }` incl. failed attempts |
| `POST /api/admin/bookings` | staff create a booking for a customer (walk-in / phone). Body: `{ unit, customerId` OR `name,email,phone, guests, status: "confirmed"\|"pending", requests, amountReceived?, method?` + restaurant: `date, time, seating` / hotel: `roomId, checkIn, checkOut` / club: `eventId, tableType }`. Same rules as public booking (availability, room/table capacity) -> `422` with `errors{}`, `409` if the room is not available. Total is calculated by the server. Creates the customer when `customerId` is absent (email must be unique). Returns `{ booking }` and notifies the customer |
| `DELETE /api/admin/bookings/{ref}` | only when no money was taken (`amountPaid` is 0 or the booking was refunded); otherwise `409` (cancel and refund instead) |
| `GET /api/admin/bookings` also accepts `roomId=` and `eventId=` | used by the room and event detail pages |
| `GET /api/admin/content/{name}/{id}` | one record -> `{ item }` (`404` if missing) |
| `POST /api/admin/customers` | `{ name, email, phone }` -> `{ customer }`; `422` if the email exists |
| `DELETE /api/admin/customers/{id}` | `409` if the customer has any bookings (deactivate instead) |
| `GET /api/admin/customers?q=` | `{ customers: [{ id,name,email,phone,active,createdAt,bookingCount,totalSpent }] }` |
| `GET /api/admin/customers/{id}` / `PUT` | `{ customer, bookings }` / body `{ name, phone, active }`. `active:false` must block login (`403`) |
| `GET /api/admin/content/{name}` | `{ items }` incl. hidden ones |
| `POST /api/admin/content/{name}` / `PUT .../{id}` / `DELETE .../{id}` | create / update / delete a record. Return `{ item }` |
| `POST /api/admin/uploads` | multipart field `file` (JPG/PNG/WebP, max 8 MB, validate the real file type) -> `{ url }`. Store files outside the code folder |
| `GET /api/admin/reports/{bookings\|payments\|customers\|activity}?from=&to=` | `{ summary:[[label,value]], columns:[...], rows:[[...]] }` |

Login for the test admin in mock mode: `admin@test.com` + any password. In real mode the user object from login must include `role: "admin"` and admin accounts must be created by hand in the database (never by public registration).
