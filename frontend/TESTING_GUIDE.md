# How to test the whole site by hand

## 1. Start it
```
npm install
copy .env.example to .env     (keep VITE_USE_MOCK=true  -> fake data, no backend needed)
npm run dev                   -> open http://localhost:5173
```
Mock data lives in the browser (localStorage). To start fresh: open **/dev/emails** and press "Reset test bookings and emails", or clear the site data in the browser.

## 2. Test details (mock mode)
| What | Use this | Expected |
|---|---|---|
| Log in | any valid email + any password (e.g. `ada@test.com` / `Secret123`) | logged in as "Demo Customer" |
| Log in error | password `wrong` | "Invalid email or password." |
| Register | any new email, phone like `803 123 4567`, password with 8+ chars, a letter and a number | account created and logged in |
| Register error | email `taken@test.com` | "This email is already registered." under the field |
| Forgot password code | any email, then code `1234` | goes to reset page; another code = error |
| Newsletter error | email `fail@test.com` | error message |
| Change password error | current password `wrong` | "Incorrect password." |
| Hotel sold out | stay that includes 24-31 December | Executive Room "Sold out for these dates" |
| Hotel too small | 4+ guests | Standard, Deluxe, Executive "Too small for your group" |
| Payment | any booking, press Pay | always succeeds (test mode, no real money) |
| Payment failed screen | `/payment/callback?reference=HTL-2041&demo=failed` | "Payment not completed" |
| Deposit | 30% of the total, rounded to the nearest N100 | e.g. N130,000 -> N39,000 now |
| Cancel rule | cancel more than 48 hours before the start | allowed; closer than that, "Online cancellation closes 48 hours before" |
| Sample bookings | log in, open My Bookings | 3 upcoming, 1 past, 1 cancelled already there |
| Emails | `/dev/emails` | all 7 templates + the emails your test actions "sent" |

## 3. Checklist (tick as you go)
**Public site**
- [ ] Home: 3 business cards open Restaurant, Hotel, Club. Navbar highlights the current page. Mobile menu opens/closes.
- [ ] About, Contact (pick a subject, send), FAQ (open/close), Blog list + post, Gallery (filters, big photo view), Privacy, Terms, wrong address shows the 404 page.
- [ ] Footer links all work. WhatsApp button opens a chat. Back-to-top button appears when scrolling.
- [ ] Press Tab on any page: first stop is "Skip to content".
- [ ] Cookie banner: appears only if VITE_GA_ID or VITE_META_PIXEL_ID is set in `.env`.

**Accounts**
- [ ] Register, log in, log out, forgot password (code 1234), reset password. A logged-in visitor opening /login is sent away.
- [ ] After "Log in to book" from a booking form, you come back to the same form.

**Restaurant** `/restaurant`
- [ ] Menu categories, "View Details" pop-up (sizes, extras), Show All Dishes.
- [ ] Reservation: logged out shows the log-in box; logged in, errors for empty/past date/bad phone, review step, edit, confirm, reference BKG-####.

**Hotel** `/hotel`
- [ ] Dates validation, availability results, room details pop-up, Book needs dates first.
- [ ] Booking: details, review, deposit vs full choice, test payment, return page, booking visible in My Bookings.

**Club** `/club`
- [ ] Event filters, Reserve fills the form, table limits (guests vs table), deposit/full, free-entry night skips payment.

**Customer portal** `/account`
- [ ] Tabs Upcoming/Past/Cancelled, business filter, booking detail, pay balance, cancel (dialog), print.
- [ ] Profile: save name (navbar greeting changes), change password.

**Emails** `/dev/emails`
- [ ] Each template reads well. After testing, the "Sent in this browser" list shows what was triggered.

**Phone/tablet**
- [ ] Open every page at phone width (browser dev tools, 390px): nothing scrolls sideways, buttons are tappable.

## 4. Automated tests (optional, needs Playwright)
`npm run build`, `npx vite preview --port 4173`, then run the scripts in the e2e folder (test_site, test_home, test_flow, test_hotel, test_club, test_account).

## 5. Admin dashboard and customer portal extras (mock mode)
- Log in with `admin@test.com` (any password except `wrong`), then open the **Admin** link in the top bar or go to `/admin`. Any other login is a customer.
- Customer test account `demo@sarab.test` has 5 bookings, 3 payments and 3 notifications. Other sample customers (Chioma Eze, Tunde Bakare, Amaka Obi, Ibrahim Musa, Folake Adeyemi (deactivated), Emeka Nwosu) only show in the admin.
- Things to try: confirm booking `BKG-3310` as admin, then log in as `demo@sarab.test` and see the notification; record a desk payment on `HTL-2110`; block a room's dates under Hotel > Room availability and search those dates on the Hotel page; add a menu item and find it on the Restaurant page; edit the phone under Site info and see it in the top bar; deactivate a customer and try to log in as them.
- Everything you change is saved in this browser only. **Reset test data** (admin top bar) puts the sample data back.
- Registering a new account creates an empty customer (no bookings), as it will in real life.

## 6. Admin pages added in v14
- Separate booking pages: **Restaurant > Table reservations** (`/admin/restaurant-bookings`), **Hotel > Room bookings** (`/admin/hotel-bookings`), **Club > Club reservations** (`/admin/club-bookings`). `/admin/bookings` still shows all.
- **+ New booking** (on any of those pages): book for a walk-in or phone customer. Try a blocked room date (Executive Room, 25-27 December) and a customer email that already exists.
- Open a booking and use **Delete this booking record**. A booking with payments (e.g. `CLB-5120`) refuses.
- **Customers > + Add customer**; click a name to open the customer's own page (`/admin/customers/<id>`). Customers with bookings can't be deleted, only deactivated.
- Detail pages: click a dish name (`/admin/menu/<id>`), a room name (`/admin/rooms/<id>`) or an event title (`/admin/events/<id>`) in the lists.
