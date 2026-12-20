import { Link, useLocation } from "react-router-dom";
import { FaLock } from "react-icons/fa6";
import { useAuth } from "../context/AuthContext";
import Button from "./Button";

// Booking rule from the client: only logged-in customers can book.
// Wrap any booking form in <RequireLogin action="reserve a table"> ... </RequireLogin>.
// Logged out -> a friendly box with Log in / Create account. After logging in the customer lands back right here
// (we pass the current page in `state.from`, and the login/register pages send them back to it).
export default function RequireLogin({ action = "book", children }) {
  const { isAuthenticated } = useAuth();
  const { pathname, hash } = useLocation();
  if (isAuthenticated) return children;

  const state = { from: pathname + hash };
  return (
    <div className="mx-auto max-w-3xl rounded-3xl bg-white p-8 text-center shadow-xl shadow-black/5 sm:p-10" data-testid="login-gate">
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-xl text-brand">
        <FaLock aria-hidden="true" />
      </span>
      <h3 className="mt-5 font-heading text-2xl font-bold">Log in to {action}</h3>
      <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
        You need an account to make a booking, so we can send your confirmation and keep all your bookings in one place.
        One account works for our restaurant, hotel and club.
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <Link to="/login" state={state}><Button fullWidth={false} className="w-full rounded-full sm:w-auto">Log in</Button></Link>
        <Link to="/register" state={state}><Button variant="outline" fullWidth={false} className="w-full rounded-full sm:w-auto">Create account</Button></Link>
      </div>
    </div>
  );
}
