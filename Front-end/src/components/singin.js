import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { useNavigate } from "react-router-dom";
import axios from 'axios';
import { ClipLoader } from 'react-spinners';

const uri = process.env.REACT_APP_BACKEND_URL;

const SingInForms = ({ visible, onClose }) => {
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false); // State for loading
  const { register, handleSubmit, formState: { errors } } = useForm();
  const navigate = useNavigate();

  const onSubmit = async (data) => {
    setLoading(true); // Set loading to true when the form is submitted
    const url = isSignUp ? `${uri}/api/signup` : `${uri}/api/signin`;

    try {
      const response = await axios.post(url, data, {
        headers: {
          "Content-Type": "application/json",
        },
      });
      
      if (!isSignUp) {
        localStorage.setItem('token', response.data.token);
        navigate("/admin/dashboard");
      }
      
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong');
    } finally {
      setLoading(false); // Set loading to false once the request is finished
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
          {isSignUp ? "Sign Up" : "Sign In"}
        </h2>
        <form onSubmit={handleSubmit(onSubmit)}>
          {isSignUp && (
            <div className="mb-4">
              <label className="block mb-1 font-medium" htmlFor="username">
                UserName
              </label>
              <input
                type="text"
                id="username"
                {...register("username", { required: "Username is required" })}
                className={`w-full rounded-xl border bg-white px-3 py-2 ${errors.username ? "border-red-500" : "border-line"}`}
                placeholder="Your name"
              />
              {errors.username && (
                <p className="text-red-500 text-sm mt-1">
                  {errors.username.message}
                </p>
              )}
            </div>
          )}
          <div className="mb-4">
            <label className="block mb-1 font-medium" htmlFor="email">
              Email
            </label>
            <input
              type="email"
              id="email"
              {...register("email", {
                required: "Email is required",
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
            <input
              type="password"
              id="password"
              {...register("password", {
                required: "Password is required",
                minLength: {
                  value: 6,
                  message: "Password must be at least 6 characters long",
                },
              })}
              className={`w-full rounded-xl border bg-white px-3 py-2 ${errors.password ? "border-red-500" : "border-line"}`}
              placeholder="Your Password"
            />
            {errors.password && (
              <p className="text-red-500 text-sm mt-1">
                {errors.password.message}
              </p>
            )}
          </div>
          <button
            type="submit"
            className="w-full rounded-full bg-ink py-2.5 text-sm font-medium text-white disabled:cursor-not-allowed disabled:bg-[#C8C2BA]"
            disabled={loading} // Disable the button while loading
          >
            {
              loading ? (
                <ClipLoader color="#fff" loading={loading} size={20} /> // Display the loader when loading
              ) : isSignUp ? (
                "Sign Up"
              ) : (
                "Sign In"
              ) // Show text when not loading
            }
          </button>
          {error && <p className="text-red-500 text-sm mt-2">{error}</p>}
        </form>
        <p className="mt-4 text-center">
          {isSignUp ? (
            <>
              <p style={{ color: "red" }}>
                Sorry, you can't sign up right now.
              </p>
              <small>Already have an account?</small>
            </>
          ) : (
            <>
              <small>Don't have an account?</small>
            </>
          )}
          <button
            onClick={() => setIsSignUp(!isSignUp)}
            className="text-violet hover:underline"
          >
            {isSignUp ? " Sign In" : " Sign Up"}
          </button>
        </p>
      </div>
    </div>
  );
};

export default SingInForms;
