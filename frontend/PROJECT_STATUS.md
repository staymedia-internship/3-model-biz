# Project status (updated 1 Dec 2026 - v14)

## Done (frontend, working in mock mode, automated tests passing)
- Homepage showing the 3 businesses first; one navbar/footer; About, Contact (with subject prefill), FAQ, Blog, Gallery, Privacy, Terms, 404
- One login for all three businesses: login, register, forgot/verify/reset password
- Restaurant: overview, menu (categories, food details pop-up), facilities, opening hours, reviews, reservation, enquiry link
- Hotel: room list, availability search, room details, booking flow with deposit/full payment choice (test payment screen)
- Club: events with filters, table reservation with deposit/full payment choice, facilities, house rules, gallery
- Customer portal (/account): My Bookings (upcoming/past/cancelled, filter by business), booking detail, pay balance, cancel (48h rule), print, profile and change password
- Customer portal now also has: Overview (welcome, upcoming/previous bookings, balances, notifications), Payments history, Notifications (unread badge, mark read)
- ADMIN DASHBOARD (/admin, test login admin@test.com): Dashboard (KPIs, charts), Bookings (filter by business/status/payment, details, change status, desk payments, notes, CSV), Payments (successful/failed, references), Customers (profiles, history, deactivate), Restaurant (menu items with sizes/extras/photos, categories, hours, facilities, services), Hotel (rooms + photos, availability blocks, facilities, rules), Club (events, tables, facilities, rules), Website (site info + homepage text, gallery, blog, testimonials, FAQs, legal pages, about timeline/team), Reports (booking, payment, customer, business activity; CSV + print)
- v14: separate Restaurant / Hotel / Club booking pages, staff can create (walk-in/phone) and delete bookings, add and delete customers, and standalone detail pages for customer, menu item, room and club event
- Everything the admin edits shows on the public site (shared test database in mock mode)
- Payment return page (/payment/callback): success, failed, error states
- 7 confirmation email templates (emails/ folder, preview at /dev/emails in test mode)
- Booking rule: only logged-in customers can book (log-in box shown otherwise, returns to the form after login)
- SEO (titles, descriptions, structured data, sitemap, robots), cookie banner + Google Analytics / Meta Pixel switches, WhatsApp button, skip link, lazy-loaded pages
- Naira everywhere; mobile layout checked; code split into one folder per business; API_CONTRACT.md for the backend developer

## Not done yet
- Change/modify a booking (dates, guests) from the portal - only cancel exists so far
- Real payment: choose gateway (Paystack / Flutterwave) and connect it (the return page and screens are ready); refunds
- Sending the emails (backend: templates are ready in emails/)
- Admin dashboard works in test mode only: the PHP backend must build the routes in API_CONTRACT.md sections 24-26 (and check role=admin on the server); admin user management/roles, audit log, bulk actions
- Backend (PHP + JSON): everything in API_CONTRACT.md; connect with `VITE_USE_MOCK=false`
- Real content: brand name, logo, photos (restaurant, rooms, club), menu, prices, events, legal text, address, WhatsApp number, Google Analytics / Pixel IDs, domain name in `SITE.url`, `sitemap.xml`, `robots.txt`
- Client decisions: cancellation/refund policy, deposit percentage (30% is a placeholder), Clerk vs own auth
- Phase 0 documents (sitemap, user flows, ER plan, task breakdown), deployment/hosting, final cross-browser and real-phone testing

## v18 changes
- Menu, room and event pop-ups removed: `/menu`, `/menu/:id`, `/hotel/rooms/:id`, `/club/events/:id` are real pages.
- Navbar: Home, Business (Restaurant / Hotel / Club dropdown with sub-pages), Gallery, Blog, FAQs; account shown as an avatar.
- Slim footer; facilities strip on each business page + full facilities pages; per-business enquiry forms.
- Guests can reserve without logging in; "Find my booking" page (`/booking-lookup`).
- More gallery photos (see `public/images/gallery/README.txt`).
- Payments on hold. New design-system colours applied.
- Tests: 6 non-admin suites + 2 admin suites updated to the new UI.
