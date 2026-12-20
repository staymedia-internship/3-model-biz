import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FiMail } from "react-icons/fi";
import AuthCardLayout from "../../layouts/AuthCardLayout";
import Alert from "../../components/Alert";
import { authApi } from "../../services/api";

/*
  The link in the verification e-mail opens /verify-email?token=XXXX.
  This page reads the token, sends it to the backend once, and shows the result.
*/
export default function VerifyEmail() {
  const [params] = useSearchParams();
  const token = params.get("token");
  const [state, setState] = useState(token ? { status: "loading" } : { status: "error", message: "This verification link is missing its token." });

  useEffect(() => {
    if (!token) return undefined;
    let active = true;
    authApi
      .verifyEmail({ token })
      .then(() => active && setState({ status: "ok" }))
      .catch((error) => active && setState({ status: "error", message: error.message }));
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <AuthCardLayout icon={FiMail} title="Verify Email" subtitle="Confirming your email address." backTo="/login">
      {state.status === "loading" && <p className="text-center text-sm text-gray-500">Verifying...</p>}
      <Alert type="success">{state.status === "ok" ? "Email verified successfully. You can now log in." : ""}</Alert>
      <Alert type="error">{state.status === "error" ? state.message : ""}</Alert>
      {state.status !== "loading" && (
        <p className="mt-6 text-center text-sm">
          <Link to="/login" className="font-semibold text-brand hover:underline">
            Go to login
          </Link>
        </p>
      )}
    </AuthCardLayout>
  );
}
