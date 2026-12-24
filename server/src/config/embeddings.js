import { pipeline } from '@huggingface/transformers';

let cachedExtractor = null;
let cachedModelId = null;

export function getEmbeddingConfig() {
  return {
    provider: process.env.EMBEDDING_PROVIDER || 'local',
    model: process.env.EMBEDDING_MODEL || 'Xenova/all-MiniLM-L6-v2',
    dimension: Number.parseInt(process.env.EMBEDDING_DIMENSION || '384', 10)
  };
}

export async function getLocalEmbeddingExtractor() {
  const { model } = getEmbeddingConfig();
  if (cachedExtractor && cachedModelId === model) {
    return cachedExtractor;
  }
  cachedExtractor = await pipeline('feature-extraction', model, {
    dtype: 'fp32'
  });
  cachedModelId = model;
  return cachedExtractor;
}
