import React from "react";
import { TextDecoder, TextEncoder } from "util";
import "@testing-library/jest-dom";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import ChatBot from "./Chatbot";

global.TextDecoder = TextDecoder;
global.TextEncoder = TextEncoder;

const encode = (value) => new TextEncoder().encode(value);

describe("ChatBot", () => {
  beforeEach(() => {
    global.fetch = jest.fn();
    jest.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  test("renders streamed text before the response is complete and prevents duplicates", async () => {
    let finishStream;
    const read = jest
      .fn()
      .mockResolvedValueOnce({
        done: false,
        value: encode('{"type":"token","text":"Here "}\n'),
      })
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            finishStream = resolve;
          })
      );
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => "application/x-ndjson" },
      body: { getReader: () => ({ read, releaseLock: jest.fn() }) },
    });

    render(<ChatBot />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Open chat with Kefyalew's AI assistant",
      })
    );
    fireEvent.change(screen.getByPlaceholderText("Ask me something..."), {
      target: { value: "What does Kefyalew build?" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    await waitFor(() => expect(screen.getByText(/^Here/)).toBeInTheDocument());
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));
    expect(global.fetch).toHaveBeenCalledTimes(1);

    finishStream({
      done: false,
      value: encode(
        '{"type":"token","text":"streamed."}\n{"type":"done"}\n'
      ),
    });
    await waitFor(() =>
      expect(screen.getByText("Here streamed.")).toBeInTheDocument()
    );
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
  });

  test("shows sanitized server errors", async () => {
    global.fetch.mockResolvedValue({
      ok: false,
      status: 502,
      headers: { get: () => null },
      json: async () => ({
        detail: "The assistant could not generate a reply right now.",
      }),
    });

    render(<ChatBot />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Open chat with Kefyalew's AI assistant",
      })
    );
    fireEvent.change(screen.getByPlaceholderText("Ask me something..."), {
      target: { value: "Hello" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(
      await screen.findByText("The assistant could not generate a reply right now.")
    ).toBeInTheDocument();
  });

  test("accepts the existing JSON response from older chatbot deployments", async () => {
    global.fetch.mockResolvedValue({
      ok: true,
      headers: { get: () => "application/json" },
      json: async () => ({ reply: "Kefyalew builds useful applications." }),
    });

    render(<ChatBot />);
    fireEvent.click(
      screen.getByRole("button", {
        name: "Open chat with Kefyalew's AI assistant",
      })
    );
    fireEvent.change(screen.getByPlaceholderText("Ask me something..."), {
      target: { value: "Hello" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Send message" }));

    expect(
      await screen.findByText("Kefyalew builds useful applications.")
    ).toBeInTheDocument();
  });
});
