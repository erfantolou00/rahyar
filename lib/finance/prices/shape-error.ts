export class MarketShapeError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "MarketShapeError";
  }
}

export function parseMarketJson(text: string, source: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new MarketShapeError(`${source} returned invalid JSON`);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new MarketShapeError(`${source} returned an unexpected payload`);
  }
  return value as Record<string, unknown>;
}
