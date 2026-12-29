import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import AdminDashboard from "./dashboard";
import api, { logoutAdmin } from "../../services/api";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
  },
  logoutAdmin: jest.fn(),
}));

const dashboardData = {
  admin: {
    username: "Portfolio Admin",
    email: "admin@example.com",
    role: "admin",
  },
  stats: {
    totalMessages: 8,
    unreadNotifications: 2,
    hasResume: true,
    latestMessageAt: "2026-12-29T10:00:00.000Z",
  },
  recentMessages: [
    {
      id: "message-1",
      notificationId: "notification-1",
      name: "Recent Visitor",
      email: "visitor@example.com",
      message: "Please contact me about my project.",
      submittedAt: "2026-12-29T10:00:00.000Z",
      status: "unread",
    },
  ],
};

describe("AdminDashboard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.get.mockImplementation((path) => {
      if (path === "/api/admin/dashboard") {
        return Promise.resolve({ data: dashboardData });
      }
      if (path === "/notifications/count") {
        return Promise.resolve({ data: { unreadCount: 2 } });
      }
      if (path === "/api/admin/resume") {
        return Promise.resolve({ data: { resume: null } });
      }
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.patch.mockResolvedValue({ data: {} });
    logoutAdmin.mockResolvedValue();
  });

  it("renders backend-backed overview data and navigates to dashboard sections", async () => {
    render(
      <MemoryRouter>
        <AdminDashboard />
      </MemoryRouter>
    );

    expect(
      await screen.findByRole("heading", {
        name: "Welcome back, Portfolio Admin",
      })
    ).toBeInTheDocument();
    expect(screen.getByText("Total contact messages")).toBeInTheDocument();
    expect(screen.getByText("8")).toBeInTheDocument();
    expect(screen.getByText("Recent Visitor")).toBeInTheDocument();
    expect(screen.getByText("visitor@example.com")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Manage Resume" }));
    expect(
      await screen.findByRole("heading", { name: "Resume Management" })
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Messages" }));
    expect(
      await screen.findByRole("heading", { name: "Recent messages" })
    ).toBeInTheDocument();
    expect(screen.getByText("Please contact me about my project.")).toBeInTheDocument();
  });
});
