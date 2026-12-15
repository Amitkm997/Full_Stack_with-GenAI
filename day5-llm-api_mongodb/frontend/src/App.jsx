import { useEffect, useRef, useState } from "react";

import "./App.css";

const API_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:5000/api"
).replace(/\/$/, "");

async function request(path, options) {
  const response = await fetch(API_URL + path, options);
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const detail = data?.error ?? data?.message;
    throw new Error(typeof detail === "string" ? detail : `Request failed (${response.status}).`);
  }

  if (data === null) throw new Error("The server did not return JSON.");
  return data;
}

export default function App() {
  
  const [chats, setChats] = useState([]);
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [question, setQuestion] = useState("");
  const [pending, setPending] = useState("");
  const [streamingAnswer, setStreamingAnswer] = useState("");
  const [activity, setActivity] = useState("history");
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [historyOpen, setHistoryOpen] = useState(false);
  const panel = useRef(null);
  const busy = Boolean(activity);
  const title = chats.find((chat) => chat._id === activeId)?.title || "Untitled chat";

  useEffect(() => {
    const controller = new AbortController();
    refreshHistory(controller.signal).finally(() => {
      if (!controller.signal.aborted) setActivity("");
    });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (panel.current) panel.current.scrollTop = panel.current.scrollHeight;
  }, [messages, pending, streamingAnswer]);

  async function refreshHistory(signal) {
    setHistoryError("");
    try {
      const list = await request("/conversations", { signal });
      if (!signal?.aborted) setChats(list);
    } catch (err) {
      if (!signal?.aborted) setHistoryError(err.message);
    }
  }

  async function run(label, action) {
    if (busy) return;
    setActivity(label);
    setError("");
    try {
      await action();
    } catch (err) {
      setError(err.message);
    } finally {
      setActivity("");
    }
  }

  function createChat() {
    return run("creating", async () => {
      const chat = await request("/conversation", { method: "POST" });
      setChats((previous) => [chat, ...previous]);
      setActiveId(chat._id);
      setMessages([]);
      setQuestion("");
      setHistoryOpen(false);
    });
  }

  function openChat(id) {
    return run("opening", async () => {
      setHistoryOpen(false);
      const history = await request(`/conversations/${encodeURIComponent(id)}/messages`);
      setActiveId(id);
      setMessages(history);
      if (id !== activeId) setQuestion("");
    });
  }

  async function sendQuestion(event) {
    event.preventDefault();
    const text = question.trim();
    if (!activeId || !text || busy) return;
    const conversationId = activeId;

    return run("sending", async () => {
      setQuestion("");
      setPending(text);
      setStreamingAnswer("");

      let reader;
      let buffer = "";
      let completed = false;
      let userMessage;
      let assistantMessage;

      try {
        const response = await fetch(`${API_URL}/chat/stream`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream"
          },
          body: JSON.stringify({ conversationId, question: text })
        });

        if (!response.ok) {
          const data = await response.json().catch(() => null);
          throw new Error(data?.error || data?.message || `Request failed (${response.status})`);
        }
        if (!response.body || !response.headers.get("content-type")?.includes("text/event-stream")) {
          throw new Error("Invalid streaming response");
        }

        reader = response.body.getReader();
        const decoder = new TextDecoder();

        function processEvents() {
          let index;
          while ((index = buffer.indexOf("\n\n")) !== -1) {
            const block = buffer.slice(0, index);
            buffer = buffer.slice(index + 2);
            const lines = block.split("\n").filter(line => line.startsWith("data:"));
            if (!lines.length) continue;
            const data = JSON.parse(lines.map(line => line.slice(5).replace(/^ /, "")).join("\n"));

            if (data.type === "start") {
              userMessage = data.userMessage;
            } else if (data.type === "delta") {
              if (typeof data.text !== "string") throw new Error("Invalid text chunk");
              setStreamingAnswer(previous => previous + data.text);
            } else if (data.type === "done") {
              assistantMessage = data.assistantMessage;
              completed = true;
            } else if (data.type === "error") {
              throw new Error(data.message || "Streaming failed");
            }
          }
        }

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          processEvents();
        }
        buffer += decoder.decode();
        processEvents();
        if (!completed || buffer.trim()) throw new Error("Stream ended unexpectedly");
        if (!userMessage?._id || !assistantMessage?._id) {
          throw new Error("Streaming controller did not return saved messages");
        }

        // Replace temporary messages with the actual MongoDB documents.
        setMessages(previous => {
          const ids = new Set(previous.map(message => message._id));
          return [...previous, ...[userMessage, assistantMessage].filter(message => !ids.has(message._id))];
        });
        setPending("");
        setStreamingAnswer("");
        setActivity("refreshing");
        await refreshHistory();
      } catch (err) {
        setQuestion(text);
        throw new Error(`${err.message}. Reopen the chat before resending.`);
      } finally {
        if (reader) {
          try { await reader.cancel(); } catch { /* Already closed */ }
          reader.releaseLock();
        }
        setPending("");
        setStreamingAnswer("");
      }
    });
  }

  return (
    <div className={`code-chat ${historyOpen ? "code-chat--history-open" : ""}`}>
      <aside className="chat-sidebar" id="chat-history" aria-label="Chat history">
        <div className="chat-brand"><span aria-hidden="true">&lt;/&gt;</span> Code Chat</div>
        <button className="chat-new" type="button" disabled={busy} onClick={createChat}>
          {activity === "creating" ? "Creating chat…" : "+ New chat"}
        </button>
        <nav className="chat-history" aria-label="Conversations">
          <h2>Conversations</h2>
          {activity === "history" && <p role="status">Loading conversations…</p>}
          {historyError && (
            <>
              <p role="alert">{historyError}</p>
              <button type="button" disabled={busy} onClick={() => run("history", () => refreshHistory())}>
                Retry
              </button>
            </>
          )}
          {!historyError && activity !== "history" && chats.length === 0 && <p>No conversations yet.</p>}
          {chats.map((chat) => (
            <button
              key={chat._id}
              type="button"
              className="chat-history-item"
              onClick={() => openChat(chat._id)}
              disabled={busy}
              aria-current={chat._id === activeId ? "true" : undefined}
              title={chat.title || "Untitled chat"}
            >
              {chat.title || "Untitled chat"}
            </button>
          ))}
        </nav>
      </aside>

      <main className="chat-main">
        <header className="chat-header">
          <button
            className="chat-toggle"
            type="button"
            onClick={() => setHistoryOpen((open) => !open)}
            aria-expanded={historyOpen}
            aria-controls="chat-history"
          >
            {historyOpen ? "Hide chats" : "Chats"}
          </button>
          <div>
            <h1>AI Programming Assistant</h1>
            {activeId && <p>{title}</p>}
          </div>
        </header>

        <section className="chat-scroll" ref={panel} aria-label="Messages" role="log">
          <div className="chat-thread">
            {messages.length === 0 && !pending && (
              <div className="chat-empty">
                <h2>{activeId ? "What are you working on?" : "Start a conversation"}</h2>
                <p>{activeId ? "Ask a question or paste a code snippet." : "Create a new chat or choose one from your history."}</p>
                {!activeId && (
                  <button className="chat-primary" type="button" disabled={busy} onClick={createChat}>
                    {activity === "creating" ? "Creating chat…" : "New chat"}
                  </button>
                )}
              </div>
            )}
            {messages.map(message => <Message key={message._id} {...message} />)}
            {pending && <Message role="user" content={pending} />}
            {streamingAnswer && (
              <article className="chat-message">
                <strong>Assistant</strong>
                <p className="streaming-text">
                  {streamingAnswer}<span className="streaming-cursor">▍</span>
                </p>
              </article>
            )}
            {activity === "sending" && !streamingAnswer && (
              <p className="chat-status" role="status">Generating a reply…</p>
            )}
            {activity === "opening" && (
              <p className="chat-status" role="status">Opening conversation…</p>
            )}
          </div>
        </section>

        <form className="chat-composer" onSubmit={sendQuestion}>
          {error && <p className="chat-error" role="alert">{error}</p>}
          <label htmlFor="chat-question">Your message</label>
          <div className="chat-input">
            <textarea
              id="chat-question"
              rows={2}
              maxLength={400}
              value={question}
              placeholder={activeId ? "Ask a programming question…" : "Open or create a chat first"}
              disabled={!activeId}
              readOnly={busy}
              onChange={(event) => setQuestion(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
            />
            <button className="chat-primary" type="submit" disabled={!activeId || !question.trim() || busy}>
              {activity === "sending" ? "Sending…" : "Send ↑"}
            </button>
          </div>
          <p className="chat-hint">Enter to send · Shift + Enter for a new line</p>
        </form>
      </main>
    </div>
  );
}

function Message({ role, content }) {
  const isUser = role === "user";
  const text = typeof content === "string" ? content : "";
  const trimmed = text.trim();
  const fencedHtml = trimmed.match(/^```html[^\S\r\n]*\r?\n([\s\S]*?)\r?\n```$/i);
  const html = fencedHtml?.[1] ?? trimmed;
  const startsWithHtml =
    /^(?:<!doctype\s+html\b|<(?:html|head|body|div|section|article|main|h[1-6]|p|ul|ol|table)\b)/i;
  const showPreview = !isUser && Boolean(fencedHtml || startsWithHtml.test(html));

  let className = "chat-message";
  if (isUser) className += " chat-message--user";
  if (showPreview) className += " chat-message--html";

  return (
    <article className={className}>
      <strong>{isUser ? "You" : "Assistant"}</strong>
      {showPreview ? (
        <iframe
          className="chat-html-preview"
          title="Assistant HTML preview"
          sandbox=""
          srcDoc={`<!doctype html>
            <meta charset="utf-8">
            <meta http-equiv="Content-Security-Policy"
                  content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
            <style>
              body { margin: 12px; font: 15px/1.5 system-ui, sans-serif; }
              img { max-width: 100%; }
              pre { overflow: auto; }
            </style>
            ${html}`}
        />
      ) : (
        <p>{text}</p>
      )}
    </article>
  );
}
