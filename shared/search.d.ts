export interface Chunk { documentId: string; title: string; heading: string; text: string; words?: number }
export function tokenize(s: string): string[];
export function searchChunks(chunks: Chunk[], query: string, k?: number): { results: (Chunk & { score: number; coverage: number })[]; coverage: number };
export function bestLine(text: string, question: string): { line: string; score: number };
export const MIN_COVERAGE: number;
