import React, { useEffect, useRef, useState } from "react";
import { MessageCircle, Send, X } from "lucide-react";

const CHATBOT_URL = (
  process.env.REACT_APP_CHATBOT_URL || "https://portfolio-2-3tot.onrender.com"
).replace(/\/$/, "");
const CHAT_ENDPOINT = `${CHATBOT_URL}/chat`;
const CHAT_TIMEOUT_MS = 35_000;

const ChatBot = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([
    {
      id: 0,
      role: "bot",
      text: "Hi! I'm the AI assistant for Kefyalew Kindie. Ask me about his experience or contact info!",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const [isReceiving, setIsReceiving] = useState(false);
  const scrollRef = useRef(null);
  const requestInFlight = useRef(false);
  const activeRequestController = useRef(null);
  const mounted = useRef(true);
  const nextMessageId = useRef(1);

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      activeRequestController.current?.abort();
    };
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollIntoView?.({ behavior: "smooth" });
  }, [messages, isTyping]);

  const closeChat = () => {
    activeRequestController.current?.abort();
    setIsOpen(false);
  };

  const handleSend = async () => {
    const message = input.trim();
    if (!message || requestInFlight.current) return;

    requestInFlight.current = true;
    const previousTurns = messages.slice(1).map((item) => ({
      role: item.role === "bot" ? "assistant" : "user",
      content: item.text,
    }));
    if (previousTurns[previousTurns.length - 1]?.role === "user") {
      previousTurns.pop();
    }

    const userMessageId = nextMessageId.current++;
    const assistantMessageId = nextMessageId.current++;
    setMessages((prev) => [
      ...prev,
      { id: userMessageId, role: "user", text: message },
      { id: assistantMessageId, role: "bot", text: "" },
    ]);
    setInput("");
    setIsTyping(true);
    setIsReceiving(false);

    const controller = new AbortController();
    activeRequestController.current = controller;
    const startedAt = performance.now();
    let firstTokenMs = null;
    let responseHeadersMs = null;
    let requestId = null;
    let timedOut = false;
    let reader = null;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, CHAT_TIMEOUT_MS);

    const updateAssistantText = (text) => {
      setMessages((prev) =>
        prev.map((item) =>
          item.id === assistantMessageId ? { ...item, text } : item
        )
      );
    };

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/x-ndjson, application/json",
        },
        body: JSON.stringify({
          message,
          history: previousTurns.slice(-10).filter(
            (turn, index) => index !== 0 || turn.role === "user"
          ),
        }),
        signal: controller.signal,
      });
      responseHeadersMs = performance.now() - startedAt;
      requestId = response.headers.get("x-request-id");

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        const error = new Error(
          response.status === 405
            ? "The assistant service is outdated. It must be redeployed with POST /chat support."
            : data.detail ||
                `The assistant is temporarily unavailable (HTTP ${response.status}).`
        );
        error.status = response.status;
        throw error;
      }

      if (response.headers.get("content-type")?.includes("application/json")) {
        const data = await response.json();
        if (typeof data.reply !== "string" || !data.reply.trim()) {
          throw new Error("The assistant returned an empty reply. Please try again.");
        }
        firstTokenMs = performance.now() - startedAt;
        updateAssistantText(data.reply);
        return;
      }

      if (!response.body) {
        throw new Error("The assistant response stream is unavailable. Please try again.");
      }

      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let pending = "";
      let finished = false;
      let streamedText = "";

      const processLine = (line) => {
        if (!line.trim()) return;
        const event = JSON.parse(line);
        if (event.type === "token" && typeof event.text === "string") {
          if (firstTokenMs === null) {
            firstTokenMs = performance.now() - startedAt;
            setIsReceiving(true);
          }
          streamedText += event.text;
          updateAssistantText(streamedText);
        } else if (event.type === "error") {
          throw new Error(event.message || "The assistant could not finish its reply.");
        } else if (event.type === "done") {
          finished = true;
        }
      };

      while (!finished) {
        const { done, value } = await reader.read();
        pending += decoder.decode(value || new Uint8Array(), { stream: !done });
        const lines = pending.split("\n");
        pending = lines.pop();
        lines.forEach(processLine);
        if (done) break;
      }
      if (pending.trim()) processLine(pending);
      if (!finished || !streamedText.trim()) {
        throw new Error("The assistant connection ended before the reply was complete.");
      }
    } catch (error) {
      if (controller.signal.aborted && !timedOut) {
        if (mounted.current) {
          setMessages((prev) =>
            prev.filter(
              (item) => item.id !== assistantMessageId || item.text.trim()
            )
          );
        }
        return;
      }

      const message = timedOut
        ? "The assistant is taking longer than expected. Please try again."
        : error.message === "Failed to fetch"
          ? "I could not connect to the assistant. Please try again shortly."
          : error.message ||
            "I could not connect to the assistant. Please try again shortly.";
      if (mounted.current) {
        setMessages((prev) =>
          prev.map((item) =>
            item.id === assistantMessageId
              ? { ...item, text: item.text ? `${item.text}\n${message}` : message }
              : item
          )
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      if (reader) reader.releaseLock();
      if (activeRequestController.current === controller) {
        activeRequestController.current = null;
      }
      requestInFlight.current = false;
      if (mounted.current) {
        setIsTyping(false);
        setIsReceiving(false);
        console.info("Chatbot response timing", {
          request_id: requestId,
          response_headers_ms:
            responseHeadersMs === null ? null : Math.round(responseHeadersMs),
          time_to_first_token_ms:
            firstTokenMs === null ? null : Math.round(firstTokenMs),
          total_ms: Math.round(performance.now() - startedAt),
        });
      }
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] font-sans">
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          aria-label="Open chat with Kefyalew's AI assistant"
          className="bg-ink hover:bg-black text-white p-4 rounded-full shadow-lg transition-all transform hover:scale-105"
        >
          <MessageCircle size={23} />
        </button>
      )}

      {isOpen && (
        <div className="bg-white w-64 sm:w-96 h-[440px] rounded-2xl shadow-2xl flex flex-col border border-line overflow-hidden">
          <div className="bg-ink p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="font-semibold">Chat with my AI</span>
            </div>
            <button onClick={closeChat} aria-label="Close chat">
              <X size={20} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            {messages.map((item) => (
              <div
                key={item.id}
                className={`flex ${item.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  aria-live={item.id === messages[messages.length - 1]?.id ? "polite" : undefined}
                  className={`max-w-[80%] p-3 rounded-2xl text-xs sm:text-sm whitespace-pre-line ${
                    item.role === "user"
                      ? "bg-ink text-white rounded-tr-none"
                      : "bg-paper text-ink rounded-tl-none"
                  }`}
                >
                  {item.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div
                  role="status"
                  className="bg-paper p-3 rounded-2xl animate-pulse text-xs text-mute"
                >
                  {isReceiving ? "AI is responding..." : "AI is thinking..."}
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>

          <div className="p-4 border-t border-line flex gap-2">
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              onKeyDown={(event) =>
                event.key === "Enter" && !isTyping && handleSend()
              }
              disabled={isTyping}
              maxLength={2000}
              placeholder="Ask me something..."
              className="flex-1 bg-paper text-ink border border-line rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-violet outline-none"
            />
            <button
              onClick={handleSend}
              disabled={isTyping || !input.trim()}
              aria-label="Send message"
              className="bg-ink text-white p-2 rounded-lg hover:bg-black transition-colors disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ChatBot;
