import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import Notifications from "./notifications";
import api from "../../services/api";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    patch: jest.fn(),
  },
}));

const unreadNotification = {
  _id: "notification-1",
  message: "New contact message from Visitor",
  type: "info",
  status: "unread",
  createdAt: "2026-12-29T10:00:00.000Z",
};

describe("Notifications", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.get.mockImplementation((path) => {
      if (path === "/notifications/count") {
        return Promise.resolve({ data: { unreadCount: 1 } });
      }
      if (path === "/notifications") {
        return Promise.resolve({ data: [unreadNotification] });
      }
      return Promise.reject(new Error(`Unexpected request: ${path}`));
    });
    api.patch.mockResolvedValue({
      data: { data: { ...unreadNotification, status: "read" } },
    });
  });

  it("fetches and displays notifications, then marks an unread item as read", async () => {
    render(<Notifications />);

    const notificationsButton = await screen.findByRole("button", {
      name: "Notifications(1)",
    });
    fireEvent.click(notificationsButton);
    expect(
      await screen.findByText("New contact message from Visitor")
    ).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Mark as read" }));
    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "/notifications/messages/notification-1/read"
      )
    );
    expect(
      await screen.findByRole("button", { name: "Notifications(0)" })
    ).toBeInTheDocument();
    expect(screen.getByText("read")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Mark as read" })
    ).not.toBeInTheDocument();
  });
});
