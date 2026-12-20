export function json(body: unknown, status = 200) {
  return Response.json(body, { status });
}

// Reads the JSON request body, or null when it is missing or not an object.
export async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  try {
    const body = await req.json();
    return body && typeof body === 'object' && !Array.isArray(body) ? body : null;
  } catch {
    return null;
  }
}

// A trimmed string field, or null when absent or empty. Long values are cut to keep AI prompts bounded.
export function text(body: Record<string, unknown>, field: string, maxLength = 1000): string | null {
  const value = body[field];
  if (typeof value !== 'string') return null;
  const trimmed = value.trim().slice(0, maxLength);
  return trimmed === '' ? null : trimmed;
}
