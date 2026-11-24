// Input limits shared by the browser (to warn early) and the Netlify Functions (to enforce).
// Sized so every function call fits Netlify's limits: 6 MB buffered request body and a
// 60-second execution limit. ~150,000 characters is roughly 40,000 tokens of policy text.
export const LIMITS = {
  MAX_DOCS: 12,
  MAX_DOC_CHARS: 40_000,
  MAX_TOTAL_CHARS: 150_000,
  MAX_NAME_CHARS: 120,
  ALLOWED_EXTENSIONS: [".md", ".txt"],
};

// Validates [{name, text}] and returns a cleaned copy, or { error }. Never echoes document text.
export function cleanDocuments(documents) {
  if (!Array.isArray(documents) || documents.length === 0) return { error: "Add at least one policy document." };
  if (documents.length > LIMITS.MAX_DOCS) return { error: `At most ${LIMITS.MAX_DOCS} documents per run.` };
  const out = [];
  const seen = new Set();
  let total = 0;
  for (const d of documents) {
    if (!d || typeof d.name !== "string" || typeof d.text !== "string") return { error: "Each document needs a name and text." };
    const name = d.name.trim().replace(/[^\w.\- ]+/g, "_").slice(0, LIMITS.MAX_NAME_CHARS);
    const ext = name.slice(name.lastIndexOf(".")).toLowerCase();
    if (!name || !LIMITS.ALLOWED_EXTENSIONS.includes(ext)) return { error: `Only ${LIMITS.ALLOWED_EXTENSIONS.join(" and ")} files are accepted.` };
    if (seen.has(name)) return { error: `Duplicate document name: ${name}` };
    seen.add(name);
    const text = d.text.replace(/\r\n?/g, "\n");
    if (!text.trim()) return { error: `${name} is empty.` };
    if (text.length > LIMITS.MAX_DOC_CHARS) return { error: `${name} is over ${LIMITS.MAX_DOC_CHARS.toLocaleString("en-US")} characters.` };
    total += text.length;
    out.push({ name, text });
  }
  if (total > LIMITS.MAX_TOTAL_CHARS) return { error: `Documents total over ${LIMITS.MAX_TOTAL_CHARS.toLocaleString("en-US")} characters.` };
  return { documents: out };
}
