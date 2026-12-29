import React from "react";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom";
import ResumeManagement from "./resumeManagement";
import api, { PUBLIC_RESUME_DOWNLOAD_URL } from "../../services/api";

jest.mock("../../services/api", () => ({
  __esModule: true,
  default: {
    get: jest.fn(),
    post: jest.fn(),
    delete: jest.fn(),
  },
  PUBLIC_RESUME_DOWNLOAD_URL: "/api/public/resume/download",
}));

const existingResume = {
  filename: "Kefyalew_Kindie_Resume.pdf",
  mimeType: "application/pdf",
  size: 2048,
  uploadedAt: "2026-12-29T10:00:00.000Z",
};

describe("ResumeManagement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    api.get.mockResolvedValue({ data: { resume: existingResume } });
  });

  it("shows stored resume metadata and provides the public download", async () => {
    render(<ResumeManagement />);

    expect(await screen.findByText(existingResume.filename)).toBeInTheDocument();
    expect(screen.getByText(/Uploaded/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Download" })).toHaveAttribute(
      "href",
      PUBLIC_RESUME_DOWNLOAD_URL
    );
    expect(api.get).toHaveBeenCalledWith("/api/admin/resume");
  });

  it("uploads a selected PDF and updates its displayed metadata", async () => {
    api.get.mockResolvedValueOnce({ data: { resume: null } });
    api.post.mockResolvedValue({
      data: {
        resume: { ...existingResume, size: 4096 },
      },
    });
    render(<ResumeManagement />);

    const file = new File(["pdf bytes"], "new-resume.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(file, "slice", {
      value: () => ({ text: async () => "%PDF-1.7" }),
    });
    fireEvent.change(screen.getByLabelText("Choose resume PDF"), {
      target: { files: [file] },
    });
    expect(await screen.findByText("new-resume.pdf")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Upload Resume" }));
    await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1));
    expect(api.post.mock.calls[0][0]).toBe("/api/admin/resume");
    expect(api.post.mock.calls[0][1].get("resume")).toBe(file);
    expect(await screen.findByText(existingResume.filename)).toBeInTheDocument();
    expect(
      await screen.findByText(/uploaded successfully/i)
    ).toBeInTheDocument();
  });

  it("rejects a PDF-named file without a PDF signature", async () => {
    api.get.mockResolvedValueOnce({ data: { resume: null } });
    render(<ResumeManagement />);

    const file = new File(["not pdf content"], "fake.pdf", {
      type: "application/pdf",
    });
    Object.defineProperty(file, "slice", {
      value: () => ({ text: async () => "not a PDF" }),
    });
    fireEvent.change(screen.getByLabelText("Choose resume PDF"), {
      target: { files: [file] },
    });

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "The selected file is not a valid PDF."
    );
    expect(screen.getByRole("button", { name: "Upload Resume" })).toBeDisabled();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("requires confirmation before deleting the active resume", async () => {
    const confirm = jest.spyOn(window, "confirm").mockReturnValue(true);
    api.delete.mockResolvedValue({ data: { message: "Resume deleted successfully" } });
    render(<ResumeManagement />);

    await screen.findByText(existingResume.filename);
    fireEvent.click(screen.getByRole("button", { name: "Delete" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/api/admin/resume"));
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(await screen.findByText(/no resume has been uploaded/i)).toBeInTheDocument();
    confirm.mockRestore();
  });
});
