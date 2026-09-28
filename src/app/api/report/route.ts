import { generateReport, OllamaError, type OllamaErrorCode } from "@/lib/ollama";
import { reportRequestSchema } from "@/lib/validation";

type ErrorResponse = {
  error: {
    code: string;
    message: string;
  };
};

const OLLAMA_ERRORS: Record<OllamaErrorCode, { status: number; message: string }> = {
  CONFIGURATION: {
    status: 503,
    message: "리포트 생성 기능이 아직 설정되지 않았습니다.",
  },
  CONNECTION: {
    status: 503,
    message: "리포트 생성 서버에 연결할 수 없습니다. 잠시 후 다시 시도해 주세요.",
  },
  TIMEOUT: {
    status: 504,
    message: "리포트 생성 시간이 초과되었습니다. 잠시 후 다시 시도해 주세요.",
  },
  UPSTREAM: {
    status: 502,
    message: "리포트 생성 서버에서 요청을 처리하지 못했습니다.",
  },
  INVALID_RESPONSE: {
    status: 502,
    message: "생성된 리포트를 확인할 수 없습니다. 다시 시도해 주세요.",
  },
};

function errorResponse(code: string, message: string, status: number) {
  const body: ErrorResponse = { error: { code, message } };
  return Response.json(body, { status });
}

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return errorResponse("INVALID_JSON", "요청 형식이 올바르지 않습니다.", 400);
  }

  const parsed = reportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return errorResponse(
      "VALIDATION_ERROR",
      parsed.error.issues[0]?.message ?? "수업 메모를 확인해 주세요.",
      400,
    );
  }

  const startedAt = performance.now();
  try {
    const report = await generateReport(parsed.data.memo);
    console.info("Report generation succeeded", {
      durationMs: Math.round(performance.now() - startedAt),
    });
    return Response.json({ report });
  } catch (error) {
    if (error instanceof OllamaError) {
      const details = OLLAMA_ERRORS[error.code];
      console.error("Report generation failed", {
        code: error.code,
        durationMs: Math.round(performance.now() - startedAt),
      });
      return errorResponse(error.code, details.message, details.status);
    }

    console.error("Report generation failed", {
      code: "UNKNOWN",
      durationMs: Math.round(performance.now() - startedAt),
    });
    return errorResponse("INTERNAL_ERROR", "리포트를 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.", 500);
  }
}
