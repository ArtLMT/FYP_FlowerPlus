import { api, type ErrorMessages } from "@/lib/api";

/**
 * The "Trợ lý" panel in the admin website. The backend asks Claude, which may read the order queue, the
 * stock shortages and (Admin only) the sales report: the same three read-only tools as the MCP server.
 * The server keeps nothing, so every question sends the whole conversation (at most 20 messages).
 */

export interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

export interface AssistantReply {
  reply: string;
  /** The tools the answer read, in call order; may repeat. */
  toolsUsed: string[];
}

export const MAX_MESSAGES = 20;

/** What each tool reads, in the words of the admin menu. */
export const TOOL_SOURCES: Record<string, string> = {
  list_orders_by_status: "Đơn hàng",
  get_stock_shortages: "Nguyên liệu thiếu",
  get_sales_report: "Doanh thu",
};

const chatErrors: ErrorMessages = {
  codes: {
    ASSISTANT_UNAVAILABLE: "Trợ lý chưa sẵn sàng lúc này. Bạn vẫn dùng các màn hình như bình thường.",
    ASSISTANT_BUSY: "Trợ lý đang bận. Vui lòng thử lại sau ít phút.",
    VALIDATION_FAILED: "Cuộc trò chuyện quá dài hoặc tin nhắn quá dài. Hãy bắt đầu cuộc trò chuyện mới.",
  },
};

export const askAssistant = (messages: ChatMessage[]) =>
  api<AssistantReply>("/api/manage/assistant/chat", { method: "POST", body: { messages }, errors: chatErrors });
