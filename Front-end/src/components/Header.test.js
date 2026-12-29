import React from "react";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, within } from "@testing-library/react";
import Header from "./Header";
import { PUBLIC_RESUME_DOWNLOAD_URL } from "../services/api";

jest.mock("../services/api", () => ({
  __esModule: true,
  default: {},
  PUBLIC_RESUME_DOWNLOAD_URL: "/api/public/resume/download",
}));

test("shows the public resume download link and keeps navigation available on mobile", () => {
  render(<Header />);

  const resumeLinks = screen.getAllByRole("link", { name: "Download Resume" });
  expect(resumeLinks[0]).toHaveAttribute("href", PUBLIC_RESUME_DOWNLOAD_URL);
  expect(resumeLinks[0]).toHaveAttribute("download", "Kefyalew_Kindie_Resume.pdf");
  expect(
    within(screen.getByRole("navigation", { name: "Primary" })).getByRole(
      "link",
      { name: "About" }
    )
  ).toHaveAttribute("href", "#about");

  fireEvent.click(screen.getByRole("button", { name: "Open menu" }));
  const mobileNavigation = screen.getByRole("navigation", { name: "Mobile" });
  expect(
    within(mobileNavigation).getByRole("link", { name: "Download Resume" })
  ).toHaveAttribute("download", "Kefyalew_Kindie_Resume.pdf");
  expect(
    within(mobileNavigation).getByRole("link", { name: "Projects" })
  ).toHaveAttribute("href", "#projects");
});
