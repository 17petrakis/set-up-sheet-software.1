import { base44 } from "@/api/base44Client";

const sortKey = (s) => s.sort_order ?? new Date(s.created_date).getTime() ?? 0;

// A copy keeps the original name and gets COPY added, e.g. "12345 COPY".
export const cmmCopyName = (name) => `${(name || "Part").trim()} COPY`;

// Copies the given CMM sheets into a brand new part folder and returns the new records.
export async function duplicateCMMSheets(sheets, { partNumber, customer } = {}) {
  const ordered = [...(sheets || [])].sort((a, b) => sortKey(a) - sortKey(b));
  const folderId = (typeof crypto !== "undefined" && crypto.randomUUID)
    ? crypto.randomUUID()
    : `cmm_${Date.now()}`;
  const now = Date.now();

  return Promise.all(ordered.map((s, i) => {
    const { id, created_date, updated_date, created_by_id, ...rest } = s;
    return base44.entities.CMMSheet.create({
      ...rest,
      part_number: partNumber ?? cmmCopyName(s.part_number),
      customer: customer ?? s.customer,
      folder_id: folderId,
      sort_order: now + i,
    });
  }));
}