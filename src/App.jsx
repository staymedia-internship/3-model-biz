import { lazy, Suspense } from "react";
import { BrowserRouter, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AuthProvider, useAuth } from "./context/AuthContext";
import Home from "./features/home/HomePage";
import ScrollManager from "./components/ScrollManager";
import ErrorBoundary from "./components/ErrorBoundary";
import AnalyticsTracker from "./components/AnalyticsTracker";
import CookieBanner from "./components/CookieBanner";
import Seo from "./components/Seo";
import { PageSkeleton } from "./components/Skeleton";
import { IS_MOCK } from "./services/api";
import NotFound from "./features/info/NotFoundPage";

// Code splitting: each page below is downloaded only when someone opens it, so the first visit loads faster.
// (Home and NotFound stay in the main file because they are the most common first pages.)
const Restaurant = lazy(() => import("./features/restaurant/RestaurantPage"));
const Hotel = lazy(() => import("./features/hotel/HotelPage"));
const Club = lazy(() => import("./features/club/ClubPage"));
const Privacy = lazy(() => import("./features/info/PrivacyPage"));
const Terms = lazy(() => import("./features/info/TermsPage"));
const Faq = lazy(() => import("./features/info/FaqPage"));
const BlogList = lazy(() => import("./features/info/BlogListPage"));
const BlogPost = lazy(() => import("./features/info/BlogPostPage"));
const AboutPage = lazy(() => import("./features/info/AboutPage"));
const ContactPage = lazy(() => import("./features/info/ContactPage"));
const GalleryPage = lazy(() => import("./features/info/GalleryPage"));
const AccountLayout = lazy(() => import("./features/account/AccountLayout"));
const BookingsPage = lazy(() => import("./features/account/BookingsPage"));
const BookingDetailPage = lazy(() => import("./features/account/BookingDetailPage"));
const AdminLayout = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/AdminLayout")) : null;
const AdminDashboard = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/DashboardPage")) : null;
const AdminBookings = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/BookingsAdminPage")) : null;
const AdminPayments = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/PaymentsAdminPage")) : null;
const AdminCustomers = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/CustomersAdminPage")) : null;
const AdminCustomerDetail = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/CustomerDetailPage")) : null;
const AdminMenuDetail = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/MenuItemDetailPage")) : null;
const AdminRoomDetail = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/RoomDetailPage")) : null;
const AdminEventDetail = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/EventDetailPage")) : null;
const AdminReports = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/ReportsPage")) : null;
const AdminContent = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/ContentPage")) : null;
const AdminSite = __ADMIN_ENABLED__ ? lazy(() => import("./features/admin/SiteInfoPage")) : null;
const OverviewPage = lazy(() => import("./features/account/OverviewPage"));
const PaymentsPage = lazy(() => import("./features/account/PaymentsPage"));
const NotificationsPage = lazy(() => import("./features/account/NotificationsPage"));
const ProfilePage = lazy(() => import("./features/account/ProfilePage"));
const PaymentCallbackPage = lazy(() => import("./features/account/PaymentCallbackPage"));
const EmailPreviewPage = lazy(() => import("./features/emails/EmailPreviewPage"));
const Login = lazy(() => import("./features/auth/LoginPage"));
const Register = lazy(() => import("./features/auth/RegisterPage"));
const ForgotPassword = lazy(() => import("./features/auth/ForgotPasswordPage"));
const VerifyOtp = lazy(() => import("./features/auth/VerifyOtpPage"));
const ResetPassword = lazy(() => import("./features/auth/ResetPasswordPage"));
const MenuPage = lazy(() => import("./features/restaurant/MenuPage"));
const MenuItemPage = lazy(() => import("./features/restaurant/MenuItemPage"));
const RoomPage = lazy(() => import("./features/hotel/RoomPage"));
const EventPage = lazy(() => import("./features/club/EventPage"));
const FacilitiesPage = lazy(() => import("./features/facilities/FacilitiesPage"));
const EnquiryPage = lazy(() => import("./features/enquiry/EnquiryPage"));
const BookingLookupPage = lazy(() => import("./features/booking/BookingLookupPage"));
const VerifyEmail = lazy(() => import("./features/auth/VerifyEmailPage"));

// Page titles for the account pages. They are kept out of search results (noindex).
const AUTH_TITLES = {
  "/login": "Log in",
  "/register": "Create account",
  "/forgot-password": "Forgot password",
  "/verify-otp": "Verify code",
  "/reset-password": "Reset password",
  "/verify-email": "Verify email",
};

function AuthSeo() {
  const { pathname } = useLocation();
  const title = AUTH_TITLES[pathname];
  return title ? <Seo title={title} path={pathname} noindex /> : null;
}

// Pages only for visitors who are NOT logged in (login, register...).
// A logged-in customer who opens /login is sent to the homepage instead.
// Pages only for LOGGED-IN customers (the portal). Booking and paying never need an account. Others are sent to log in, then back here.
function RequireAuth({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  return isAuthenticated ? children : <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
}

function GuestRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  // If they came from a booking form, send them back there after logging in.
  return isAuthenticated ? <Navigate to={location.state?.from ?? "/"} replace /> : children;
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <ScrollManager />
          <AnalyticsTracker />
          <AuthSeo />
          <Suspense fallback={<PageSkeleton />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/restaurant" element={<Restaurant />} />
            <Route path="/restaurant/facilities" element={<FacilitiesPage unit="restaurant" />} />
            <Route path="/hotel/facilities" element={<FacilitiesPage unit="hotel" />} />
            <Route path="/club/facilities" element={<FacilitiesPage unit="club" />} />
            <Route path="/restaurant/enquiry" element={<EnquiryPage unit="restaurant" />} />
            <Route path="/hotel/enquiry" element={<EnquiryPage unit="hotel" />} />
            <Route path="/club/enquiry" element={<EnquiryPage unit="club" />} />
            <Route path="/booking-lookup" element={<BookingLookupPage />} />
            <Route path="/menu" element={<MenuPage />} />
            <Route path="/menu/:id" element={<MenuItemPage />} />
            <Route path="/hotel" element={<Hotel />} />
            <Route path="/hotel/rooms/:id" element={<RoomPage />} />
            <Route path="/club" element={<Club />} />
            <Route path="/club/events/:id" element={<EventPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/gallery" element={<GalleryPage />} />
          <Route path="/account" element={<RequireAuth><AccountLayout /></RequireAuth>}>
            <Route index element={<OverviewPage />} />
            <Route path="bookings" element={<BookingsPage />} />
            <Route path="bookings/:reference" element={<BookingDetailPage />} />
            <Route path="payments" element={<PaymentsPage />} />
            <Route path="notifications" element={<NotificationsPage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          {__ADMIN_ENABLED__ && (
          <Route path="/admin" element={<AdminLayout />}>
            <Route index element={<AdminDashboard />} />
            <Route path="bookings" element={<AdminBookings key="all" />} />
            <Route path="restaurant-bookings" element={<AdminBookings key="restaurant" unit="restaurant" />} />
            <Route path="hotel-bookings" element={<AdminBookings key="hotel" unit="hotel" />} />
            <Route path="club-bookings" element={<AdminBookings key="club" unit="club" />} />
            <Route path="payments" element={<AdminPayments />} />
            <Route path="customers" element={<AdminCustomers />} />
            <Route path="customers/:id" element={<AdminCustomerDetail />} />
            <Route path="menu/:id" element={<AdminMenuDetail />} />
            <Route path="rooms/:id" element={<AdminRoomDetail />} />
            <Route path="events/:id" element={<AdminEventDetail />} />
            <Route path="reports" element={<AdminReports />} />
            <Route path="site" element={<AdminSite />} />
            <Route path="content/:section" element={<AdminContent />} />
          </Route>
          )}
          <Route path="/payment/callback" element={<PaymentCallbackPage />} />
          {IS_MOCK && <Route path="/dev/emails" element={<EmailPreviewPage />} />}
            <Route path="/blog" element={<BlogList />} />
            <Route path="/blog/:slug" element={<BlogPost />} />
            <Route path="/faq" element={<Faq />} />
            <Route path="/privacy" element={<Privacy />} />
            <Route path="/terms" element={<Terms />} />

            <Route
              path="/login"
              element={
                <GuestRoute>
                  <Login />
                </GuestRoute>
              }
            />
            <Route
              path="/register"
              element={
                <GuestRoute>
                  <Register />
                </GuestRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <GuestRoute>
                  <ForgotPassword />
                </GuestRoute>
              }
            />
            <Route
              path="/verify-otp"
              element={
                <GuestRoute>
                  <VerifyOtp />
                </GuestRoute>
              }
            />
            <Route
              path="/reset-password"
              element={
                <GuestRoute>
                  <ResetPassword />
                </GuestRoute>
              }
            />

            <Route path="/verify-email" element={<VerifyEmail />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          <CookieBanner />
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
