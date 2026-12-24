import { getEmbeddingConfig, getLocalEmbeddingExtractor } from '../config/embeddings.js';

export function validateVector(vec, expectedDimension) {
  if (!Array.isArray(vec) || vec.length !== expectedDimension) {
    throw new Error(
      `Embedding dimension mismatch: expected ${expectedDimension}, got ${Array.isArray(vec) ? vec.length : typeof vec}.`
    );
  }
  let normSq = 0;
  for (let i = 0; i < vec.length; i += 1) {
    const val = vec[i];
    if (typeof val !== 'number' || !Number.isFinite(val)) {
      throw new Error(`Invalid embedding value at index ${i}: must be a finite number.`);
    }
    normSq += val * val;
  }
  if (normSq === 0) {
    throw new Error('Invalid embedding vector: zero norm.');
  }
  return vec;
}

export function vectorToPgLiteral(vec) {
  return `[${vec.map((n) => Number(n).toFixed(7)).join(',')}]`;
}

/**
 * Generates real embeddings for a batch of texts using the configured provider.
 * No fake or random vectors are ever generated.
 */
export async function embedTexts(texts) {
  if (!Array.isArray(texts) || texts.length === 0) return [];
  const { provider, dimension } = getEmbeddingConfig();

  if (provider !== 'local') {
    throw new Error(
      `Unsupported EMBEDDING_PROVIDER "${provider}". Configure EMBEDDING_PROVIDER=local for the MVP.`
    );
  }

  const extractor = await getLocalEmbeddingExtractor();
  const vectors = [];

  for (const text of texts) {
    const output = await extractor(String(text), {
      pooling: 'mean',
      normalize: true
    });
    const vec = Array.from(output.data);
    vectors.push(validateVector(vec, dimension));
  }

  return vectors;
}

export async function embedQuery(text) {
  const [vec] = await embedTexts([text]);
  return vec;
}
