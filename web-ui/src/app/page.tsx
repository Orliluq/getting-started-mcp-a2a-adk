"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

type Message = {
  id: string;
  role: "assistant" | "user";
  text: string;
};

const suggestions = [
  "What's the weather in London and how much is 200 EUR in GBP?",
  "Plan a weekend in Tokyo with a travel budget.",
  "Help me prepare for a trip to Paris.",
];

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      text: "¡Hola! Soy Alpi 🦙, tu compañera de aventuras. Puedo ayudarte con el clima, las divisas y tus próximos viajes. ¿A dónde vamos?",
    },
  ]);

  const [input, setInput] = useState("");
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [contextId, setContextId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/chat")
      .then(async (response) => {
        const data = await response.json();
        setConnected(response.ok && data.connected === true);
      })
      .catch(() => setConnected(false));
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  async function sendMessage(text: string) {
    const message = text.trim();
    if (!message || sending) return;

    setMessages((old) => [
      ...old,
      { id: crypto.randomUUID(), role: "user", text: message },
    ]);
    setInput("");
    setSending(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message, contextId }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "The agent is unavailable.");
      }

      if (data.contextId) setContextId(data.contextId);

      setMessages((old) => [
        ...old,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: data.text || "I received an empty response.",
        },
      ]);
    } catch (error) {
      setMessages((old) => [
        ...old,
        {
          id: crypto.randomUUID(),
          role: "assistant",
          text: error instanceof Error ? error.message : "Something went wrong.",
        },
      ]);
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(input);
  }

  return (
    <main className="app">
      <header className="topbar">
        <a className="brand" href="#">
          <span className="brand-icon">A</span>
          <span>
            <strong>alpi<span>travel</span></strong>
            <small>AI TRAVEL LAB</small>
          </span>
        </a>

        <div className="event-label">✦ DEVFEST CARACAS 2026</div>

        <div className={`connection ${connected ? "online" : "offline"}`}>
          <span className="dot" />
          {connected ? "AGENT ONLINE" : "CONNECTING"}
        </div>
      </header>

      <section className="hero">
        <div>
          <div className="eyebrow">YOUR NEXT ADVENTURE STARTS HERE</div>
          <h1>Travel more.<br /><em>Worry less.</em></h1>
          <p>
            One conversation. Multiple AI agents.
            Let&apos;s plan your next adventure together.
          </p>
          <div className="tags">
            <span>MCP</span><span>A2A</span>
            <span>Google ADK</span><span>Cloud Run</span>
          </div>
        </div>

        <div className="alpaca">
          <span className="sun">✳</span>
          <div className="alpaca-emoji">🦙</div>
          <strong>Hola, soy Alpi!</strong>
          <small>Your AI travel buddy</small>
        </div>
      </section>

      <section className="workspace">
        <div className="chat-card">
          <div className="chat-header">
            <div className="avatar">🦙</div>
            <div className="chat-title">
              <strong>Alpi Travel Assistant</strong>
              <small>Powered by Google ADK · Gemini</small>
            </div>
            <span className={connected ? "live" : "waiting"}>
              {connected ? "● LIVE" : "● WAITING"}
            </span>
          </div>

          <div className="messages">
            {messages.map((message) => (
              <div className={`message ${message.role}`} key={message.id}>
                {message.role === "assistant" && <span className="bubble-avatar">🦙</span>}
                <div className="message-body">
                  <small>{message.role === "assistant" ? "ALPI" : "YOU"}</small>
                  <div className="bubble">{message.text}</div>
                </div>
              </div>
            ))}

            {sending && (
              <div className="message assistant">
                <span className="bubble-avatar">🦙</span>
                <div className="message-body">
                  <small>ALPI IS THINKING</small>
                  <div className="bubble">Planning your adventure...</div>
                </div>
              </div>
            )}
            <div ref={endRef} />
          </div>

          {messages.length === 1 && (
            <div className="suggestions">
              <small>NEED SOME INSPIRATION?</small>
              {suggestions.map((item) => (
                <button
                  key={item}
                  disabled={!connected || sending}
                  onClick={() => void sendMessage(item)}
                >
                  ✦ {item} <span>↗</span>
                </button>
              ))}
            </div>
          )}

          <form className="composer" onSubmit={submit}>
            <textarea
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask Alpi about your next adventure..."
              rows={2}
              maxLength={4000}
              disabled={!connected || sending}
            />
            <div className="composer-footer">
              <small>✦ Different agents. Shared purpose.</small>
              <button disabled={!connected || sending || !input.trim()}>
                {sending ? "Thinking..." : "Send ↗"}
              </button>
            </div>
          </form>
        </div>

        <aside className="sidebar">
          <section className="side-card">
            <div className="eyebrow">BEHIND THE MAGIC</div>
            <h2>Meet the crew</h2>
            <p>Specialized agents working together for your journey.</p>

            <div className="agent main-agent">
              <span>🦙</span>
              <div><strong>Travel Agent</strong><small>Orchestrator · ADK</small></div>
              <b>LIVE</b>
            </div>

            <div className="branches">
              <div className="agent">
                <span>☀️</span>
                <div><strong>Weather Agent</strong><small>Local specialist</small></div>
              </div>
              <div className="agent">
                <span>💱</span>
                <div><strong>Currency Agent</strong><small>Remote · A2A</small></div>
              </div>
            </div>

            <div className="mcp">
              <span>↳</span>
              <div><strong>Currency MCP Server</strong><small>Exchange rate tool</small></div>
            </div>
          </section>

          <section className="side-card">
            <div className="eyebrow">POWERED BY</div>
            <h2>Our technology stack</h2>
            <div className="stack">
              <span>Google ADK</span>
              <span>Gemini</span>
              <span>Model Context Protocol</span>
              <span>Agent2Agent</span>
              <span>Google Cloud Run</span>
            </div>
          </section>

          <section className="quote">
            <div>“</div>
            Different agents. Shared purpose. Better adventures.
            <small>BUILDING IN DEVFEST MODE ✦</small>
          </section>
        </aside>
      </section>

      <footer>
        <span>CODE WITH HEART — CREATE WITH SOUL</span>
        <span>Built for DevFest Caracas 2026 · 🦙</span>
      </footer>
    </main>
  );
}
