export const VENICE_MODELS = {
  orchestrator: "llama-3.3-70b",
  analysis: "llama-3.1-405b",
  imageGen: "fluently-xl",
  embeddings: "text-embedding-3-large",
} as const;

export type VeniceModel = (typeof VENICE_MODELS)[keyof typeof VENICE_MODELS];

export const VENICE_ENDPOINTS = {
  chat: "/chat/completions",
  embeddings: "/embeddings",
  imageGeneration: "/images/generations",
} as const;
