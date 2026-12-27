import React, { useState, useEffect, useRef } from "react";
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
      role: "bot",
      text: "Hi! I'm the AI assistant for Kefyalew. Ask me about his experience or contact info!",
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);
  const scrollRef = useRef(null);
  const requestInFlight = useRef(false);

  // Auto-scroll to bottom of chat
  useEffect(() => {
    scrollRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isTyping]);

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

    const userMsg = { role: "user", text: message };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setIsTyping(true);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(
      () => controller.abort(),
      CHAT_TIMEOUT_MS
    );

    try {
      const response = await fetch(CHAT_ENDPOINT, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          history: previousTurns.slice(-10).filter((turn, index) =>
            index !== 0 || turn.role === "user"
          ),
        }),
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const error = new Error(
          response.status === 405
            ? "The assistant service is outdated. It must be redeployed with POST /chat support."
            : data.detail ||
                `The assistant is temporarily unavailable (HTTP ${response.status}).`
        );
        error.status = response.status;
        throw error;
      }
      if (typeof data.reply !== "string" || !data.reply.trim()) {
        throw new Error("The assistant returned an empty reply. Please try again.");
      }
      setMessages((prev) => [...prev, { role: "bot", text: data.reply }]);
    } catch (error) {
      console.error("Chatbot POST failed", {
        url: CHAT_ENDPOINT,
        status: error.status || null,
        message: error.message,
      });
      const message = controller.signal.aborted
        ? "The assistant is taking longer than expected. Please try again."
        : error.message === "Failed to fetch"
          ? "I could not connect to the assistant. Please try again shortly."
          : error.message ||
            "I could not connect to the assistant. Please try again shortly.";
      setMessages((prev) => [
        ...prev,
        { role: "bot", text: message },
      ]);
    } finally {
      window.clearTimeout(timeoutId);
      requestInFlight.current = false;
      setIsTyping(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-[9999] font-sans">
      {/* Toggle Button */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="bg-ink hover:bg-black text-white p-4 rounded-full shadow-lg transition-all transform hover:scale-105"
        >
          <MessageCircle size={23} />
        </button>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div className="bg-white w-64 sm:w-96 h-[440px] rounded-2xl shadow-2xl flex flex-col border border-line overflow-hidden">
          {/* Header */}
          <div className="bg-ink p-4 text-white flex justify-between items-center">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="font-semibold">Chat with my AI</span>
            </div>
            <button onClick={() => setIsOpen(false)}>
              <X size={20} />
            </button>
          </div>

          {/* Messages Area */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
            {messages.map((m, i) => (
              <div
                key={i}
                className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-2xl text-xs  sm:text-sm ${
                    m.role === "user"
                      ? "bg-ink text-white rounded-tr-none"
                      : "bg-paper text-ink rounded-tl-none"
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-paper p-3 rounded-2xl animate-pulse text-xs text-mute">
                  AI is thinking...
                </div>
              </div>
            )}
            <div ref={scrollRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 border-t border-line flex gap-2">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && !isTyping && handleSend()}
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
