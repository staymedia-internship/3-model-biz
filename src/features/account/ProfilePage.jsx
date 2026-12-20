import { useState } from "react";
import Input from "../../components/Input";
import PasswordInput from "../../components/PasswordInput";
import Button from "../../components/Button";
import Alert from "../../components/Alert";
import useFormState from "../../hooks/useFormState";
import { useAuth } from "../../context/AuthContext";
import { accountApi } from "../../services/api";
import { validatePassword } from "../../utils/validators";

function ProfileForm() {
  const { user, updateUser } = useAuth();
  const { form, errors, setErrors, handleChange } = useFormState({ name: user?.name ?? "", phone: user?.phone ?? "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const submit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });
    const found = {};
    if (form.name.trim().length < 2) found.name = "Enter your full name.";
    const digits = form.phone.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) found.phone = "Enter a valid phone number.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      const data = await accountApi.updateProfile({ name: form.name.trim(), phone: form.phone.trim() });
      updateUser({ name: data.user?.name ?? form.name.trim(), phone: data.user?.phone ?? form.phone.trim() });
      setMessage({ type: "success", text: "Your profile was saved." });
    } catch (error) {
      setMessage({ type: "error", text: error.message ?? "Could not save your profile." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Profile" className="rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-2xl font-bold">Your details</h2>
      <p className="mt-1 text-sm text-gray-500">These are used to pre-fill your bookings.</p>
      <div className="mt-5"><Alert type={message.type || "error"}>{message.text}</Alert></div>
      <div className="mt-2 grid gap-5 sm:grid-cols-2">
        <Input label="Full Name *" name="name" autoComplete="name" value={form.name} onChange={handleChange} error={errors.name} />
        <Input label="Phone Number *" name="phone" type="tel" autoComplete="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
        <Input label="Email Address" name="email" value={user?.email ?? ""} readOnly disabled className="sm:col-span-2" />
      </div>
      <Button type="submit" loading={loading} fullWidth={false} className="mt-6 rounded-full px-8">{loading ? "Saving..." : "Save changes"}</Button>
    </form>
  );
}

function PasswordForm() {
  const { form, errors, setErrors, handleChange, reset } = useFormState({ currentPassword: "", newPassword: "", confirmPassword: "" });
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const submit = async (event) => {
    event.preventDefault();
    setMessage({ type: "", text: "" });
    const found = {};
    if (!form.currentPassword) found.currentPassword = "Enter your current password.";
    const problem = validatePassword(form.newPassword);
    if (problem) found.newPassword = problem;
    if (form.confirmPassword !== form.newPassword) found.confirmPassword = "The passwords do not match.";
    setErrors(found);
    if (Object.keys(found).length) return;
    setLoading(true);
    try {
      await accountApi.changePassword({ currentPassword: form.currentPassword, newPassword: form.newPassword });
      reset();
      setMessage({ type: "success", text: "Your password was changed." });
    } catch (error) {
      setErrors((current) => ({ ...current, ...(error.fieldErrors ?? {}) }));
      setMessage({ type: "error", text: error.message ?? "Could not change your password." });
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={submit} noValidate aria-label="Change password" className="mt-6 rounded-3xl bg-white p-6 shadow-sm sm:p-8">
      <h2 className="font-heading text-2xl font-bold">Change password</h2>
      <div className="mt-5"><Alert type={message.type || "error"}>{message.text}</Alert></div>
      <div className="mt-2 space-y-5">
        <PasswordInput label="Current password *" name="currentPassword" id="current-password" autoComplete="current-password" value={form.currentPassword} onChange={handleChange} error={errors.currentPassword} />
        <PasswordInput label="New password *" name="newPassword" id="new-password" autoComplete="new-password" value={form.newPassword} onChange={handleChange} error={errors.newPassword} />
        <PasswordInput label="Confirm new password *" name="confirmPassword" id="confirm-password" autoComplete="new-password" value={form.confirmPassword} onChange={handleChange} error={errors.confirmPassword} />
      </div>
      <Button type="submit" loading={loading} fullWidth={false} className="mt-6 rounded-full px-8">{loading ? "Changing..." : "Change password"}</Button>
    </form>
  );
}

export default function ProfilePage() {
  return (
    <div>
      <ProfileForm />
      <PasswordForm />
    </div>
  );
}
