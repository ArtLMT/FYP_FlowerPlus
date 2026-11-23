import { api } from "@/lib/api";

/**
 * Names for the audit ids staff screens show: the person's full name, or their email when they have none.
 * Only Staff and Admin accounts are named; any other id is missing from the answer.
 */
export const getStaffNames = (ids: string[]) =>
  api<Record<string, string>>(`/api/manage/users/names?${new URLSearchParams(ids.map((id) => ["ids", id]))}`);
