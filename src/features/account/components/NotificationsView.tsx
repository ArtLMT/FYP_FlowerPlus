"use client";

import { useEffect, useState } from "react";
import Button from "@/components/ui/Button";
import { SkeletonRows } from "@/components/ui/Skeleton";
import { useToast } from "@/components/ui/ToastProvider";
import DetailHeader from "@/features/account/components/DetailHeader";
import { useNotifications, useOpenNotice } from "@/features/notifications/notifications-provider";
import { asApiError } from "@/lib/api";
import { useResource } from "@/lib/hooks/use-resource";
import {
  formatNoticeTime,
  listNotifications,
  NOTIFICATION_CATEGORY,
  type UserNotification,
} from "@/lib/services/notifications";

const PAGE_SIZE = 20;

/**
 * Notifications for /account/notifications — the signed-in account's own notices, newest first, one
 * page at a time. Tapping a notice marks it read and opens its order; "mark all read" clears the
 * badge. The list reloads by itself when the 60 s poll finds a new notice.
 *
 * UI map: mobile back-bar → unread line with "mark all read" → notice rows (or loading, error, empty)
 * → Previous/Next pagination.
 */
export default function NotificationsView() {
  const { unread, revision, markAllRead, watch } = useNotifications();
  const openNotice = useOpenNotice();
  const { showToast } = useToast();
  const [page, setPage] = useState(0);
  const [now] = useState(() => Date.now());
  const list = useResource(() => listNotifications(page, PAGE_SIZE), `${page}:${revision}`);
  const current = list.data;

  useEffect(() => watch(), [watch]);

  const markRow = (id: string) =>
    list.setData((loaded) => loaded && {
      ...loaded,
      content: loaded.content.map((notice) => (notice.id === id ? { ...notice, read: true } : notice)),
    });

  const readAll = async () => {
    try {
      await markAllRead();
      list.setData((loaded) => loaded && {
        ...loaded,
        content: loaded.content.map((notice) => ({ ...notice, read: true })),
      });
    } catch (cause) {
      showToast("error", asApiError(cause).message);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-neutral-canvas md:min-h-0 md:block md:bg-transparent">
      {/* Mobile-only back-bar; desktop uses the account layout title. */}
      <DetailHeader title="Thông báo" />

      {/* Unread count and "mark all read". */}
      <div className="flex items-center justify-between gap-3 px-[18px] py-4 md:px-0 md:pt-0">
        <p className="m-0 font-sans text-body-sm text-text-muted">
          {unread ? `${unread} thông báo chưa đọc` : "Bạn đã đọc hết thông báo."}
        </p>
        <Button
          type="button"
          onClick={readAll}
          disabled={!unread}
          className="whitespace-nowrap rounded-full border border-secondary px-4 py-[7px] font-sans text-label font-bold uppercase tracking-badge text-text-secondary transition-colors hover:bg-neutral-surface"
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </div>

      {/* The notices, or the loading, error or empty state. */}
      <div className="flex-1 overflow-y-auto no-scrollbar md:flex-none md:overflow-hidden md:border md:border-neutral-border md:rounded-2xl">
        {list.error ? (
          <div role="alert" className="py-10 text-center font-sans text-body text-primary">
            {list.error.message}{" "}
            <Button type="button" onClick={list.reload} className="font-bold underline">Thử lại</Button>
          </div>
        ) : !current ? (
          <SkeletonRows label="Đang tải thông báo..." className="p-6" />
        ) : current.content.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="m-0 font-serif italic text-heading-sm text-text-muted">Bạn chưa có thông báo nào.</p>
            <p className="mx-auto mt-2 mb-0 max-w-sm font-sans text-body-sm text-text-muted">
              Cửa hàng sẽ báo cho bạn khi đơn hàng được xác nhận, đang giao, hoàn thành hoặc bị hủy.
            </p>
          </div>
        ) : (
          current.content.map((notice) => (
            <NoticeRow
              key={notice.id}
              notice={notice}
              now={now}
              onOpen={() => openNotice(notice, () => markRow(notice.id))}
            />
          ))
        )}
      </div>

      {/* Pagination; only shown when there is more than one page. */}
      {current && current.totalPages > 1 && (
        <div className="flex items-center justify-between px-5 pt-6 pb-6 md:px-0 md:pb-0">
          <Button
            type="button"
            onClick={() => setPage((value) => Math.max(value - 1, 0))}
            disabled={current.page === 0 || list.loading}
            className="font-sans font-bold text-body-sm text-primary disabled:text-text-muted"
          >
            ← Trước
          </Button>
          <span className="font-sans text-body-sm text-text-muted">
            Trang {current.page + 1}/{current.totalPages}
          </span>
          <Button
            type="button"
            onClick={() => setPage((value) => value + 1)}
            disabled={current.page + 1 >= current.totalPages || list.loading}
            className="font-sans font-bold text-body-sm text-primary disabled:text-text-muted"
          >
            Sau →
          </Button>
        </div>
      )}
    </div>
  );
}

/** One notice: category, title, text, time. An unread one is tinted and has a dot. */
function NoticeRow({ notice, now, onOpen }: { notice: UserNotification; now: number; onOpen: () => void }) {
  return (
    <Button
      type="button"
      onClick={onOpen}
      className={`block w-full text-left px-[22px] py-6 border-b border-neutral-border last:border-b-0 transition-colors hover:bg-neutral-surface ${
        notice.read ? "" : "bg-neutral-surface"
      }`}
    >
      <p className="m-0 flex items-center gap-2 font-sans font-bold text-label tracking-badge text-text-muted">
        {!notice.read && <span aria-hidden="true" className="h-2 w-2 rounded-full bg-primary" />}
        {NOTIFICATION_CATEGORY[notice.type]}
        {!notice.read && <span className="sr-only">(chưa đọc)</span>}
      </p>
      <h2 className="font-serif font-medium text-heading-md leading-[1.15] text-text-primary mt-2 m-0">
        {notice.title}
      </h2>
      <p className="font-sans text-body text-text-secondary mt-2 m-0">{notice.content}</p>
      <p className="font-sans text-body-sm text-text-muted text-right mt-[14px] m-0">
        {formatNoticeTime(notice.createdAt, now)}
      </p>
    </Button>
  );
}
