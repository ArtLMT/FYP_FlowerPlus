import { useResource } from "@/lib/hooks/use-resource";
import { getStaffNames } from "@/lib/services/users";

/**
 * Who an audit id is, for the ids on screen. Returns a lookup that gives the staff member's name, or a
 * neutral label while names load, when the lookup failed, or for an id that is not a staff account.
 */
export function useStaffNames(ids: (string | null | undefined)[]) {
  const unique = [...new Set(ids.filter((id): id is string => Boolean(id)))].sort().slice(0, 100);
  const names = useResource(() => getStaffNames(unique), unique.length > 0 ? `staff-names-${unique.join(",")}` : null);
  return (id: string | null | undefined, fallback = "Không rõ") =>
    (id && names.data?.[id]) || fallback;
}
