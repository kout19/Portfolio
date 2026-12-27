import React, { useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import { Eye, EyeOff } from "lucide-react";
import { ClipLoader } from "react-spinners";
import api from "../services/api";

const SingInForms = ({ visible, onClose }) => {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const loginInFlight = useRef(false);
  const { register, handleSubmit, formState: { errors } } = useForm();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    if (loginInFlight.current) return;
    loginInFlight.current = true;
    setError("");
    setLoading(true);

    try {
      const response = await api.post("/api/auth/login", data);
      if (!response.data?.token || !response.data?.admin?.id) {
        throw new Error("The server returned an invalid login response.");
      }
      window.sessionStorage.setItem("token", response.data.token);
      navigate("/admin/dashboard");
    } catch (err) {
      setError(
        err.response?.status === 401
          ? "The email or password is incorrect."
          : err.response?.data?.error ||
              err.message ||
              "Unable to sign in. Please try again."
      );
    } finally {
      loginInFlight.current = false;
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 px-4">
      <div className="relative w-full max-w-md rounded-3xl border border-line bg-paper p-6 text-ink shadow-card">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 text-sm text-mute hover:text-ink"
          aria-label="Close sign in"
        >
          Close
        </button>
        <h2 className="mb-4 text-center text-xl font-semibold tracking-tight">
          Administrator sign in
        </h2>
        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="mb-4">
            <label className="block mb-1 font-medium" htmlFor="email">
              Email
            </label>
            <input
              type="email"
              id="email"
              {...register("email", {
                required: "Email is required",
                maxLength: { value: 254, message: "Email address is too long" },
                pattern: {
                  value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                  message: "Invalid email address",
                },
              })}
              className={`w-full rounded-xl border bg-white px-3 py-2 ${errors.email ? "border-red-500" : "border-line"}`}
              placeholder="Your Email"
            />
            {errors.email && (
              <p className="text-red-500 text-sm mt-1">
                {errors.email.message}
              </p>
            )}
          </div>
          <div className="mb-4">
            <label className="block mb-1 font-medium" htmlFor="password">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                {...register("password", {
                  required: "Password is required",
                  maxLength: {
                    value: 72,
                    message: "Password is too long",
                  },
                })}
                className={`w-full rounded-xl border bg-white px-3 py-2 pr-11 ${errors.password ? "border-red-500" : "border-line"}`}
                placeholder="Your Password"
                autoComplete="current-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute inset-y-0 right-3 flex items-center text-mute hover:text-ink"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">
                {errors.password.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#C8C2BA]"
            disabled={loading}
          >
            {loading ? (
              <ClipLoader color="#fff" loading={loading} size={20} />
            ) : (
              "Sign In"
            )}
          </button>
          {error && (
            <p className="text-red-500 text-sm mt-2" role="alert">
              {error}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};

export default SingInForms;
