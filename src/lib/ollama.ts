import { z } from "zod";
import { buildReportPrompt } from "@/prompts/report-prompt";
import type { ReportRequest } from "@/lib/validation";

const DEFAULT_TIMEOUT_MS = 60_000;
const MAX_TIMEOUT_MS = 120_000;

const ollamaResponseSchema = z.object({
  response: z.string().trim().min(1),
  done: z.literal(true),
});

export type OllamaErrorCode =
  | "CONFIGURATION"
  | "CONNECTION"
  | "TIMEOUT"
  | "UPSTREAM"
  | "INVALID_RESPONSE";

export class OllamaError extends Error {
  constructor(public readonly code: OllamaErrorCode) {
    super(code);
    this.name = "OllamaError";
  }
}

function getConfiguration() {
  const baseUrl = process.env.OLLAMA_BASE_URL?.trim().replace(/\/+$/, "");
  const model = process.env.OLLAMA_MODEL?.trim();
  const configuredTimeout = Number(process.env.REPORT_TIMEOUT_MS);
  const timeoutMs = Number.isFinite(configuredTimeout) && configuredTimeout > 0
    ? Math.min(configuredTimeout, MAX_TIMEOUT_MS)
    : DEFAULT_TIMEOUT_MS;

  if (!baseUrl || !model) throw new OllamaError("CONFIGURATION");

  return { baseUrl, model, timeoutMs };
}

export async function generateReport({ memo, tone }: ReportRequest) {
  const { baseUrl, model, timeoutMs } = getConfiguration();
  const { system, prompt } = buildReportPrompt(memo, tone);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/api/generate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        system,
        prompt,
        stream: false,
        think: false,
        options: { temperature: 0.2 },
      }),
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
  } catch (error) {
    if (error instanceof DOMException && (error.name === "TimeoutError" || error.name === "AbortError")) {
      throw new OllamaError("TIMEOUT");
    }
    throw new OllamaError("CONNECTION");
  }

  if (!response.ok) throw new OllamaError("UPSTREAM");

  let data: unknown;
  try {
    data = await response.json();
  } catch {
    throw new OllamaError("INVALID_RESPONSE");
  }

  const parsed = ollamaResponseSchema.safeParse(data);
  if (!parsed.success) throw new OllamaError("INVALID_RESPONSE");

  return parsed.data.response;
}
