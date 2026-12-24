/**
 * Builds server-resolved citations from retrieved chunk rows.
 * The LLM may only reference evidenceIds returned by the server.
 */
export function buildDocumentCitation(chunk) {
  const excerpt =
    chunk.content.length > 320 ? `${chunk.content.slice(0, 317).trimEnd()}...` : chunk.content;

  return {
    type: 'document',
    evidenceId: chunk.id,
    documentId: chunk.document_id,
    documentTitle: chunk.document_title || chunk.source_name || 'Document',
    section: chunk.section_label || null,
    page: chunk.page_number ?? null,
    similarity:
      typeof chunk.similarity === 'number'
        ? Number(chunk.similarity.toFixed(4))
        : chunk.similarity != null
          ? Number(Number(chunk.similarity).toFixed(4))
          : null,
    excerpt
  };
}

/**
 * Validates model-returned evidenceIds against the exact authorized evidence map
 * produced during the current turn. Any unknown/hallucinated IDs are dropped.
 */
export function filterValidCitations(proposedIds, authorizedEvidenceMap) {
  if (!Array.isArray(proposedIds)) return [];
  const seen = new Set();
  const valid = [];

  for (const id of proposedIds) {
    if (typeof id !== 'string' || seen.has(id)) continue;
    if (authorizedEvidenceMap.has(id)) {
      seen.add(id);
      valid.push(authorizedEvidenceMap.get(id));
    }
  }
  return valid;
}
