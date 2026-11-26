import type { AccountUser } from "@/lib/services/auth";

/** The admin workbench sections, and who may open them. The backend enforces the same rules. */

export type AdminDomain = "overview" | "finance" | "orders" | "products" | "sales" | "vouchers" | "categories" | "arrangementTypes" | "users" | "customers" | "materials" | "inventory" | "transactions" | "addresses";

export const DOMAIN_NAMES: Record<AdminDomain, string> = {
  overview: "Tổng quan",
  finance: "Doanh thu",
  orders: "Đơn hàng",
  products: "Sản phẩm",
  sales: "Khuyến mãi",
  vouchers: "Voucher",
  categories: "Danh mục",
  arrangementTypes: "Kiểu cắm",
  users: "Tài khoản nhân viên",
  customers: "Khách hàng",
  materials: "Nguyên liệu",
  inventory: "Kho",
  transactions: "Giao dịch kho",
  addresses: "Tra cứu địa chỉ",
};

export const DOMAIN_DESCRIPTIONS: Record<AdminDomain, string> = {
  overview: "Những việc cửa hàng cần xử lý ngay.",
  finance: "Doanh thu, chi phí nguyên liệu và lợi nhuận theo khoảng thời gian.",
  orders: "Xác nhận, xử lý và hủy đơn của khách mà không sửa nội dung đơn.",
  products: "Quản lý trạng thái bán và thông tin sản phẩm.",
  sales: "Lập lịch, điều chỉnh hoặc kết thúc chương trình giảm giá sản phẩm.",
  vouchers: "Tạo voucher, quản lý giới hạn, kích hoạt và gán cho khách hàng.",
  categories: "Tạo, đổi tên và xóa các danh mục khách hàng dùng để lọc sản phẩm.",
  arrangementTypes: "Các kiểu cắm và phí công khách có thể chọn khi thiết kế bó hoa.",
  users: "Tạo tài khoản nhân viên và quản lý quyền truy cập.",
  customers: "Tra cứu điểm phạt và xem xét tài khoản khách hàng.",
  materials: "Quản lý nguyên liệu dùng trong công thức sản phẩm và đơn thiết kế.",
  inventory: "Nhập lô hàng và xem các lô trong kho.",
  transactions: "Mọi thay đổi tồn kho, mới nhất trước.",
  addresses: "Tra cứu địa chỉ giao hàng khách đã lưu.",
};

/** Material Symbols icon beside each section's name (replaced the two-letter codes, 2026-11-22). */
export const DOMAIN_ICONS: Record<AdminDomain, string> = {
  overview: "dashboard",
  finance: "payments",
  orders: "receipt_long",
  products: "local_florist",
  sales: "sell",
  vouchers: "confirmation_number",
  categories: "category",
  arrangementTypes: "palette",
  materials: "spa",
  inventory: "inventory_2",
  transactions: "swap_vert",
  users: "badge",
  customers: "person_search",
  addresses: "location_on",
};

/**
 * The sidebar in labelled groups, so 13 sections read as five short lists (decision record 2026-11-22).
 * A group with no section the account may open is not shown.
 */
export const NAV_GROUPS: { label: string | null; domains: AdminDomain[] }[] = [
  { label: null, domains: ["overview"] },
  { label: "Bán hàng", domains: ["orders", "finance"] },
  { label: "Cửa hàng", domains: ["products", "categories", "arrangementTypes", "sales", "vouchers"] },
  { label: "Kho", domains: ["materials", "inventory", "transactions"] },
  { label: "Quản trị", domains: ["customers", "users", "addresses"] },
];

export const ROLE_LABELS: Record<AccountUser["role"], string> = {
  ADMIN: "Quản trị viên",
  STAFF: "Nhân viên",
  CUSTOMER: "Khách hàng",
};

export const isManager = (user: AccountUser) => user.role === "ADMIN" || user.role === "STAFF";

/** Sections the account may open, in nav order. Staff manage the catalog; Admins also see people. */
export function allowedDomainsFor(user: AccountUser | null): AdminDomain[] {
  if (user?.role === "ADMIN") return ["overview", "finance", "orders", "products", "sales", "vouchers", "categories", "arrangementTypes", "materials", "inventory", "transactions", "customers", "users", "addresses"];
  if (user?.role === "STAFF") return ["overview", "orders", "products", "sales", "vouchers", "categories", "arrangementTypes", "materials", "inventory", "transactions"];
  return [];
}

/** The section shown first. */
export const defaultDomain = (user: AccountUser | null): AdminDomain =>
  user && isManager(user) ? "overview" : "products";
