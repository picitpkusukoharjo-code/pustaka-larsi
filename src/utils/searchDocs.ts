import type { LarsiDocument, SearchHit } from "../types/larsi";

export function searchDocuments(
  docs: LarsiDocument[],
  query: string,
  filterDocId: string = "all"
): SearchHit[] {
  const cleanQuery = query.trim().toLowerCase();
  if (!cleanQuery) return [];

  const tokens = cleanQuery.split(/\s+/).filter((t) => t.length >= 2);
  const terms = tokens.length > 0 ? tokens : [cleanQuery];

  const results: SearchHit[] = [];

  for (const doc of docs) {
    if (filterDocId !== "all" && doc.id !== filterDocId) continue;

    for (const page of doc.pages) {
      const haystack = `${page.heading}\n${page.rawText}`.toLowerCase();
      let totalMatches = 0;

      for (const term of terms) {
        let idx = 0;
        while ((idx = haystack.indexOf(term, idx)) !== -1) {
          totalMatches++;
          idx += term.length;
        }
      }

      if (totalMatches === 0) continue;

      // Build snippet around the first matched term
      const fullSource = `${page.heading}. ${page.rawText}`;
      const lowerSource = fullSource.toLowerCase();
      let firstIdx = -1;
      for (const term of terms) {
        const pos = lowerSource.indexOf(term);
        if (pos !== -1 && (firstIdx === -1 || pos < firstIdx)) {
          firstIdx = pos;
        }
      }

      const start = Math.max(0, firstIdx - 70);
      const end = Math.min(fullSource.length, Math.max(firstIdx + 170, 220));
      let snippet = fullSource.slice(start, end).replace(/\s+/g, " ").trim();
      if (start > 0) snippet = `...${snippet}`;
      if (end < fullSource.length) snippet = `${snippet}...`;

      results.push({
        docId: doc.id,
        docTitle: doc.title,
        slotIndex: doc.slotIndex,
        pageNumber: page.pageNumber,
        heading: page.heading,
        snippet,
        matchCount: totalMatches,
        hasFigures: page.hasFigures,
      });
    }
  }

  results.sort((a, b) => b.matchCount - a.matchCount || a.slotIndex - b.slotIndex || a.pageNumber - b.pageNumber);
  return results;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
