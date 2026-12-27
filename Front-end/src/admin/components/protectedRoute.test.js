import React from "react";
import "@testing-library/jest-dom";
import { render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import ProtectedRoute from "./protectedRoute";
import api, {
  clearStoredToken,
  getStoredToken,
} from "../../services/api";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: { get: jest.fn() },
  clearStoredToken: jest.fn(),
  getStoredToken: jest.fn(),
}));

const renderProtectedRoute = () =>
  render(
    <MemoryRouter initialEntries={["/admin/dashboard"]}>
      <Routes>
        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute>
              <div>Private dashboard</div>
            </ProtectedRoute>
          }
        />
        <Route path="/admin/login" element={<div>Admin login page</div>} />
      </Routes>
    </MemoryRouter>
  );

describe("ProtectedRoute", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    getStoredToken.mockReturnValue(null);
  });

  it("redirects when no administrator token is stored", async () => {
    renderProtectedRoute();

    expect(await screen.findByText("Admin login page")).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("verifies the stored token before rendering the dashboard", async () => {
    getStoredToken.mockReturnValue("signed-admin-token");
    api.get.mockResolvedValue({ data: { admin: { role: "admin" } } });

    renderProtectedRoute();

    expect(await screen.findByText("Private dashboard")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/api/auth/me");
  });

  it("clears an invalid token and redirects to administrator login", async () => {
    getStoredToken.mockReturnValue("expired-admin-token");
    api.get.mockRejectedValue({ response: { status: 401 } });

    renderProtectedRoute();

    expect(await screen.findByText("Admin login page")).toBeInTheDocument();
    expect(clearStoredToken).toHaveBeenCalledTimes(1);
  });
});
