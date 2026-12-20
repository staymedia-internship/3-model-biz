// Small helpers that turn admin-edited records into what the public pages show.

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// "2026-03-07" -> { day: "07", month: "Mar" }
export function dayMonth(date) {
  const [, m, d] = String(date ?? "").split("-");
  return { day: d ?? "", month: MONTHS[Number(m) - 1] ?? "" };
}

// Blog body is plain text: blank line = new paragraph.
export const toParagraphs = (text = "") => text.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);

// Legal pages are stored as plain text: "## Heading" starts a section, blank lines separate paragraphs.
export function parsePage(record) {
  if (!record) return null;
  const sections = [];
  String(record.text ?? "")
    .split(/^## /m)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .forEach((chunk) => {
      const [heading, ...rest] = chunk.split("\n");
      sections.push({ heading: heading.trim(), body: toParagraphs(rest.join("\n")) });
    });
  return { title: record.title, updated: record.updated, intro: record.intro, sections };
}
