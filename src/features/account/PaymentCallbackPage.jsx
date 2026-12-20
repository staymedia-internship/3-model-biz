import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FaCircleCheck, FaCircleXmark, FaSpinner } from "react-icons/fa6";
import SiteLayout from "../../layouts/SiteLayout";
import Seo from "../../components/Seo";
import Button from "../../components/Button";
import { bookingsApi, IS_MOCK } from "../../services/api";
import { useAuth } from "../../context/AuthContext";
import { trackEvent } from "../../utils/analytics";
import { formatPrice } from "../../utils/format";
import { balanceOf, whenText } from "./utils";

/*
  PAGE THE PAYMENT GATEWAY SENDS THE CUSTOMER BACK TO:  /payment/callback?reference=HTL-1042
  (Paystack/Flutterwave add their own parameters; we only need our booking `reference`.)
  The page never decides by itself whether the payment worked - it asks the server (which asks the gateway).
  In mock mode our test payment screen sends the customer here too, so you can see the real flow.
  Test the failure screen in mock mode with:  /payment/callback?reference=HTL-2041&demo=failed
*/
export default function PaymentCallbackPage() {
  const [params] = useSearchParams();
  const { isAuthenticated } = useAuth();
  // Guests have no account pages: send them to "Find my booking" instead.
  const bookingLink = (ref) => (isAuthenticated ? `/account/bookings/${ref}` : "/booking-lookup");
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  const demoFailed = IS_MOCK && params.get("demo") === "failed";
  const [state, setState] = useState(() =>
    reference
      ? { status: "checking", booking: null, message: "" }
      : { status: "error", booking: null, message: "We could not tell which booking this payment is for." },
  );

  useEffect(() => {
    let cancelled = false;
    if (!reference) return undefined;
    bookingsApi
      .verifyPayment(reference)
      .then((data) => {
        if (cancelled) return;
        const ok = data.paid && !demoFailed;
        if (ok) trackEvent("booking_confirmed", { business_unit: data.booking.unit, paid: true });
        setState({ status: ok ? "success" : "failed", booking: data.booking, message: "" });
      })
      .catch((err) => {
        if (!cancelled) setState({ status: "error", booking: null, message: err.message ?? "We could not check your payment." });
      });
    return () => {
      cancelled = true;
    };
  }, [reference, demoFailed]);

  const { status, booking, message } = state;
  const balance = booking ? balanceOf(booking) : 0;

  return (
    <SiteLayout>
      <Seo title="Payment" path="/payment/callback" noindex />
      <section className="bg-sand py-20">
        <div className="container-x">
          <div className="mx-auto max-w-xl rounded-3xl bg-white p-8 text-center shadow-xl shadow-black/5 sm:p-10" role="status" aria-live="polite">
            {status === "checking" && (
              <>
                <FaSpinner aria-hidden="true" className="mx-auto animate-spin text-4xl text-brand" />
                <h1 className="mt-5 font-heading text-2xl font-bold">Confirming your payment...</h1>
                <p className="mt-2 text-sm text-gray-500">Please do not close this page.</p>
              </>
            )}

            {status === "success" && booking && (
              <>
                <FaCircleCheck aria-hidden="true" className="mx-auto text-6xl text-green-600" />
                <h1 className="mt-5 font-heading text-3xl font-bold">Payment successful</h1>
                <p className="mt-2 text-sm text-gray-500">
                  Thank you! Your booking <b className="text-ink">{booking.reference}</b> is {booking.status === "confirmed" ? "confirmed" : "being processed"}.
                </p>
                <dl className="mt-6 divide-y divide-gray-100 rounded-2xl bg-sand px-5 text-left text-sm">
                  {[
                    [booking.title, whenText(booking)],
                    ["Total", formatPrice(booking.total)],
                    ["Paid", formatPrice(booking.amountPaid)],
                    ["Balance still to pay", formatPrice(balance)],
                  ].map(([label, value]) => (
                    <div key={label} className="flex justify-between gap-6 py-3">
                      <dt className="text-gray-500">{label}</dt>
                      <dd className="text-right font-semibold text-ink">{value}</dd>
                    </div>
                  ))}
                </dl>
                <p className="mt-4 text-sm text-gray-500">A receipt was sent to <b className="text-ink">{booking.customer.email}</b>.</p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link to={bookingLink(booking.reference)}><Button fullWidth={false} className="w-full rounded-full sm:w-auto">{isAuthenticated ? "View my booking" : "Find my booking"}</Button></Link>
                  <Link to="/"><Button variant="outline" fullWidth={false} className="w-full rounded-full sm:w-auto">Back to home</Button></Link>
                </div>
              </>
            )}

            {status === "failed" && (
              <>
                <FaCircleXmark aria-hidden="true" className="mx-auto text-6xl text-red-500" />
                <h1 className="mt-5 font-heading text-3xl font-bold">Payment not completed</h1>
                <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
                  We have not received your payment, so no money was taken. If you were charged, please contact us with reference <b className="text-ink">{reference}</b>.
                </p>
                <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
                  <Link to={bookingLink(reference)}><Button fullWidth={false} className="w-full rounded-full sm:w-auto">Try paying again</Button></Link>
                  <Link to="/contact"><Button variant="outline" fullWidth={false} className="w-full rounded-full sm:w-auto">Contact us</Button></Link>
                </div>
              </>
            )}

            {status === "error" && (
              <>
                <FaCircleXmark aria-hidden="true" className="mx-auto text-6xl text-red-500" />
                <h1 className="mt-5 font-heading text-3xl font-bold">We could not check your payment</h1>
                <p className="mt-2 text-sm text-gray-500">{message}</p>
                <Link to={isAuthenticated ? "/account/bookings" : "/booking-lookup"} className="mt-6 inline-block font-semibold text-brand hover:underline">{isAuthenticated ? "Go to my bookings" : "Find my booking"}</Link>
              </>
            )}
          </div>
        </div>
      </section>
    </SiteLayout>
  );
}
