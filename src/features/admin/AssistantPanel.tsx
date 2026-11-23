"use client";

import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import Button from "@/components/ui/Button";
import { asApiError } from "@/lib/api";
import { askAssistant, MAX_MESSAGES, TOOL_SOURCES, type ChatMessage } from "@/lib/services/assistant";

interface Turn extends ChatMessage {
  /** Admin screens the answer read, for an assistant turn. */
  sources?: string[];
}

const STAFF_STARTERS = [
  "Đơn nào đang chờ xác nhận?",
  "Trong các đơn đang chờ xác nhận, đơn nào thiếu nguyên liệu gì, thiếu bao nhiêu?",
  "Hôm nay cần nhập thêm nguyên liệu nào?",
];
const ADMIN_STARTERS = [...STAFF_STARTERS.slice(0, 2), "Doanh thu tuần này là bao nhiêu?"];

/** Tallest the question box grows before it scrolls (about five lines). */
const MAX_INPUT_HEIGHT = 120;

function AssistantAvatar() {
  return <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-primary text-sm text-white">✿</span>;
}

/**
 * "Trợ lý": a floating chat window over the admin pages (decision record 2026-11-22). It does not block
 * the page, so staff can keep working on Orders while it is open, and it stays open when they change
 * section. Closing only hides it: the conversation survives until a reload or "Cuộc trò chuyện mới".
 * On a phone it fills the screen. Answers are plain text (never HTML).
 */
export default function AssistantPanel({ isAdmin }: { isAdmin: boolean }) {
  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (open) endRef.current?.scrollIntoView({ block: "end" });
  }, [turns, sending, open]);

  // The box grows with the question, up to MAX_INPUT_HEIGHT.
  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }, [draft]);

  // A question adds one message and the answer another, so a new question needs room for both.
  const full = turns.length + 2 > MAX_MESSAGES;

  function close() {
    setOpen(false);
    launcherRef.current?.focus();
  }

  async function send(text: string) {
    const question = text.trim();
    if (!question || sending || full) return;
    const asked: Turn[] = [...turns, { role: "user", content: question }];
    setTurns(asked);
    setDraft("");
    setError(null);
    setSending(true);
    try {
      const answer = await askAssistant(asked.map(({ role, content }) => ({ role, content })));
      const sources = [...new Set(answer.toolsUsed.map((tool) => TOOL_SOURCES[tool] ?? tool))];
      setTurns([...asked, { role: "assistant", content: answer.reply, sources }]);
    } catch (cause) {
      // The question goes back into the box, out of the conversation, so asking again does not send it twice.
      setTurns(turns);
      setDraft(question);
      setError(asApiError(cause).message);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }

  function onInputKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void send(draft);
    }
  }

  function startOver() {
    setTurns([]);
    setDraft("");
    setError(null);
    inputRef.current?.focus();
  }

  return <>
    <section
      role="dialog"
      aria-modal="false"
      aria-labelledby="assistant-title"
      hidden={!open}
      onKeyDown={(event) => { if (event.key === "Escape") { event.stopPropagation(); close(); } }}
      className={`${open ? "flex" : "hidden"} fixed inset-0 z-50 flex-col overflow-hidden bg-white sm:inset-auto sm:bottom-6 sm:right-6 sm:h-[min(620px,calc(100dvh-3rem))] sm:w-[400px] sm:rounded-2xl sm:border sm:border-neutral-border sm:shadow-2xl`}
    >
      <header className="flex items-center gap-3 bg-primary-deep px-4 py-3 text-white">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-white/15 text-base">✿</span>
        <div className="min-w-0 flex-1">
          <h2 id="assistant-title" className="text-base font-bold leading-tight">Trợ lý FlowerPlus</h2>
          <p className="truncate text-xs text-white/75">Chỉ đọc dữ liệu cửa hàng, không thay đổi gì</p>
        </div>
        <Button type="button" onClick={startOver} disabled={sending || turns.length === 0} aria-label="Cuộc trò chuyện mới" title="Cuộc trò chuyện mới"
          className="grid size-10 place-items-center rounded-full text-white hover:bg-white/15 disabled:opacity-40">
          <span className="material-symbols-outlined text-[20px]" aria-hidden="true">edit_square</span>
        </Button>
        <Button type="button" onClick={close} aria-label="Thu nhỏ trợ lý" title="Thu nhỏ"
          className="grid size-10 place-items-center rounded-full text-white hover:bg-white/15">
          <span className="material-symbols-outlined" aria-hidden="true">keyboard_arrow_down</span>
        </Button>
      </header>

      <div className="flex-1 overflow-y-auto bg-neutral-canvas px-3 py-4" aria-live="polite">
        <div className="flex flex-col gap-3">
          {/* The greeting is the first message, so an empty chat still looks like a conversation. */}
          <div className="flex items-end gap-2">
            <AssistantAvatar />
            <p className="max-w-[80%] rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-text-primary shadow-sm">
              Xin chào! Tôi tra cứu đơn đang chờ, nguyên liệu đang thiếu{isAdmin ? " và doanh thu" : ""} cho bạn.
            </p>
          </div>
          {turns.length === 0 && <div className="flex flex-col items-end gap-2 pl-10">
            {(isAdmin ? ADMIN_STARTERS : STAFF_STARTERS).map((starter) => <Button
              key={starter}
              type="button"
              disabled={sending}
              onClick={() => void send(starter)}
              className="min-h-10 rounded-2xl border border-primary/40 bg-white px-3 py-2 text-right text-sm text-primary-deep hover:border-primary hover:bg-neutral-surface"
            >{starter}</Button>)}
          </div>}

          {turns.map((turn, index) => turn.role === "user"
            ? <p key={index} className="ml-10 max-w-[80%] self-end whitespace-pre-wrap break-words rounded-2xl rounded-br-sm bg-primary px-3.5 py-2.5 text-sm text-white">{turn.content}</p>
            : <div key={index} className="flex items-end gap-2">
              <AssistantAvatar />
              <div className="max-w-[80%]">
                <p className="whitespace-pre-wrap break-words rounded-2xl rounded-bl-sm bg-white px-3.5 py-2.5 text-sm text-text-primary shadow-sm">{turn.content}</p>
                {turn.sources && turn.sources.length > 0 && <p className="mt-1 px-1 text-xs text-text-muted">Đã xem: {turn.sources.join(" · ")}</p>}
              </div>
            </div>)}

          {sending && <div className="flex items-end gap-2">
            <AssistantAvatar />
            <p className="flex items-center gap-1 rounded-2xl rounded-bl-sm bg-white px-4 py-3.5 shadow-sm">
              <span className="sr-only">Đang tra cứu…</span>
              {[0, 150, 300].map((delay) => <span key={delay} aria-hidden="true" className="size-1.5 animate-bounce rounded-full bg-text-muted" style={{ animationDelay: `${delay}ms` }} />)}
            </p>
          </div>}
        </div>
        <div ref={endRef} />
      </div>

      <div className="border-t border-neutral-border bg-white px-3 pb-3 pt-2.5">
        {error && <p role="alert" className="mb-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">{error}</p>}
        {full
          ? <p className="py-2 text-sm text-text-secondary">Cuộc trò chuyện đã đủ dài. Bấm biểu tượng “Cuộc trò chuyện mới” ở trên để hỏi tiếp.</p>
          : <form onSubmit={(event) => { event.preventDefault(); void send(draft); }}
            className="flex items-end gap-2 rounded-3xl border border-neutral-border bg-white py-1.5 pl-4 pr-1.5 focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/20">
            <label htmlFor="assistant-question" className="sr-only">Câu hỏi cho trợ lý</label>
            <textarea
              id="assistant-question"
              ref={inputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={onInputKeyDown}
              disabled={sending}
              maxLength={2000}
              rows={1}
              placeholder="Nhập câu hỏi…"
              aria-describedby="assistant-keys"
              className="min-h-9 flex-1 resize-none bg-transparent py-2 text-sm text-text-primary outline-none focus-ring-on-parent disabled:text-text-muted"
            />
            <Button type="submit" disabled={sending || !draft.trim()} aria-label="Gửi câu hỏi"
              className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-white hover:bg-primary-hover disabled:opacity-40">
              <span className="material-symbols-outlined text-[20px]" aria-hidden="true">arrow_upward</span>
            </Button>
          </form>}
        <p id="assistant-keys" className="mt-1.5 px-2 text-[11px] text-text-muted">Enter để gửi · Shift+Enter xuống dòng</p>
      </div>
    </section>

    {/* Launcher, fixed bottom-right on every admin page. The open window takes its place (minimise brings it back). */}
    <button
      ref={launcherRef}
      type="button"
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-label="Mở trợ lý"
      onClick={() => setOpen(true)}
      className={`${open ? "hidden" : "flex"} fixed bottom-5 right-5 z-50 h-14 items-center gap-2 rounded-full bg-primary px-5 text-sm font-bold text-white shadow-lg hover:bg-primary-hover sm:bottom-6 sm:right-6`}
    >
      <span className="material-symbols-outlined" aria-hidden="true">forum</span>
      <span>Trợ lý</span>
    </button>
  </>;
}
