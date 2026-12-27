import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import api, {
  clearStoredToken,
  getStoredToken,
} from "../../services/api";

const ProtectedRoute = ({children}) => {
  const [status, setStatus] = useState("checking");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    if (!getStoredToken()) {
      setStatus("unauthenticated");
      return () => {
        active = false;
      };
    }

    api.get("/api/auth/me")
      .then(() => {
        if (active) setStatus("authenticated");
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401 || error.response?.status === 403) {
          clearStoredToken();
          setStatus("unauthenticated");
          return;
        }
        setStatus("error");
      });

    return () => {
      active = false;
    };
  }, [attempt]);

  if (status === "checking") {
    return (
      <main className="p-8 text-center text-mute">
        Verifying administrator session…
      </main>
    );
  }
  if (status === "unauthenticated") {
    return <Navigate to="/admin/login" replace />;
  }
  if (status === "error") {
    return (
      <main className="mx-auto max-w-lg p-8 text-center">
        <p role="alert" className="text-sm text-violet">
          Could not verify your administrator session. Check your connection and try again.
        </p>
        <button
          type="button"
          onClick={() => {
            setStatus("checking");
            setAttempt((value) => value + 1);
          }}
          className="mt-4 rounded-full bg-ink px-4 py-2 text-sm text-white"
        >
          Retry
        </button>
      </main>
    );
  }
  return status === "authenticated" ? children : null;
}

export default ProtectedRoute;