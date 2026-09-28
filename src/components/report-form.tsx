"use client";

import { FormEvent, useRef, useState } from "react";
import { ReportResult } from "@/components/report-result";
import { MAX_MEMO_LENGTH } from "@/lib/report-constants";

const INPUT_EXAMPLE = `학습: 일차방정식의 활용 문제 풀이
문제: 식을 세우는 과정에서 어려움이 있었음
태도: 모르는 부분을 적극적으로 질문함
지도: 문제의 조건을 표로 정리하도록 지도
숙제: 오답 문제 다시 풀기`;

const MEMO_FIELDS = ["학습 내용", "어려웠던 점", "수업 태도", "지도 방향", "숙제"] as const;

class ReportRequestError extends Error {}

function isErrorResponse(value: unknown): value is { error: { message: string } } {
  if (typeof value !== "object" || value === null || !("error" in value)) return false;
  const error = value.error;
  return typeof error === "object" && error !== null && "message" in error && typeof error.message === "string";
}

export function ReportForm() {
  const [memo, setMemo] = useState("");
  const [report, setReport] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const resultRef = useRef<HTMLDivElement>(null);

  async function generateReport() {
    const trimmedMemo = memo.trim();

    if (!trimmedMemo) {
      setError("수업 메모를 입력해 주세요.");
      return;
    }
    if (memo.length > MAX_MEMO_LENGTH) {
      setError(`수업 메모는 ${MAX_MEMO_LENGTH.toLocaleString()}자까지 입력할 수 있습니다.`);
      return;
    }

    setError("");
    setIsLoading(true);
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ memo: trimmedMemo }),
      });
      let data: unknown;
      try {
        data = await response.json();
      } catch {
        throw new ReportRequestError("서버 응답을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      }

      if (!response.ok) {
        throw new ReportRequestError(
          isErrorResponse(data) ? data.error.message : "리포트를 생성하지 못했습니다. 잠시 후 다시 시도해 주세요.",
        );
      }

      if (typeof data !== "object" || data === null || !("report" in data) || typeof data.report !== "string") {
        throw new ReportRequestError("서버 응답을 확인할 수 없습니다. 잠시 후 다시 시도해 주세요.");
      }

      setReport(data.report);
      window.setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 0);
    } catch (reason) {
      setError(
        reason instanceof ReportRequestError
          ? reason.message
          : "서버에 연결할 수 없습니다. 네트워크 상태를 확인한 뒤 다시 시도해 주세요.",
      );
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void generateReport();
  }

  function handleReset() {
    setMemo("");
    setReport("");
    setError("");
  }

  function handleMemoChange(value: string) {
    setMemo(value);
    if (error) setError("");
  }

  function appendMemoField(field: (typeof MEMO_FIELDS)[number]) {
    setMemo((currentMemo) => {
      const separator = currentMemo && !currentMemo.endsWith("\n") ? "\n" : "";
      return `${currentMemo}${separator}${field}: `;
    });
    if (error) setError("");
  }

  const isOverLimit = memo.length > MAX_MEMO_LENGTH;

  return (
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-6">
      <section className="rounded-[1.35rem] border border-slate-200/90 bg-white p-5 shadow-[0_12px_36px_rgba(23,43,77,0.06)] sm:p-6">
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-bold tracking-[0.16em] text-[#496985]">수업 기록</p>
            <h2 className="mt-1.5 text-xl font-bold tracking-tight text-[#172b4d]">오늘 수업은 어땠나요?</h2>
            <p className="mt-1.5 text-sm leading-6 text-slate-500">문장으로 다듬지 않아도 괜찮아요. 기억나는 대로 적어 주세요.</p>
          </div>
          <button type="button" onClick={() => handleMemoChange(INPUT_EXAMPLE)} disabled={isLoading} className="shrink-0 text-xs font-semibold text-[#355f87] underline decoration-[#9eb5ca] underline-offset-4 transition hover:text-[#172b4d] disabled:opacity-40">
            예시 보기
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="mb-3">
            <p className="mb-2 text-xs font-semibold text-slate-500">빠른 메모 항목</p>
            <div className="flex flex-wrap gap-2">
              {MEMO_FIELDS.map((field) => (
                <button key={field} type="button" onClick={() => appendMemoField(field)} disabled={isLoading} className="rounded-full border border-[#d8e2eb] bg-[#f4f7fa] px-3 py-1.5 text-xs font-semibold text-[#35506f] transition hover:border-[#9eb5ca] hover:bg-[#eaf0f6] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] disabled:opacity-40">
                  + {field}
                </button>
              ))}
            </div>
          </div>

          <label className="sr-only" htmlFor="lesson-memo">수업 메모</label>
          <textarea
            id="lesson-memo"
            value={memo}
            onChange={(event) => handleMemoChange(event.target.value)}
            placeholder={INPUT_EXAMPLE}
            aria-describedby={error ? "memo-error memo-help" : "memo-help"}
            aria-invalid={Boolean(error)}
            className={`min-h-64 w-full resize-y rounded-xl border bg-[#fbfcfd] px-4 py-3.5 text-[15px] leading-7 text-slate-900 outline-none transition placeholder:text-slate-400 focus:bg-white focus:ring-4 sm:min-h-72 ${error ? "border-red-400 focus:border-red-500 focus:ring-red-100" : "border-slate-200 focus:border-[#355f87] focus:ring-[#dce7f0]"}`}
          />

          <div className="mt-2 flex min-h-6 items-start justify-between gap-4 text-sm">
            <p id="memo-help" className="text-slate-500">항목명 없이 자유롭게 작성해도 괜찮습니다.</p>
            <p className={`shrink-0 tabular-nums ${isOverLimit ? "font-semibold text-red-600" : "text-slate-500"}`} aria-live="polite">
              {memo.length.toLocaleString()} / {MAX_MEMO_LENGTH.toLocaleString()}자
            </p>
          </div>

          {error && (
            <p id="memo-error" role="alert" className="mt-3 flex items-center gap-2 rounded-xl bg-red-50 px-3 py-2.5 text-sm font-medium text-red-700">
              <AlertIcon />{error}
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse gap-3 sm:flex-row">
            <button type="button" onClick={handleReset} disabled={isLoading || (!memo && !report)} className="inline-flex min-h-12 items-center justify-center rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto">
              입력 초기화
            </button>
            <button type="submit" disabled={isLoading} className="inline-flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl bg-[#172b4d] px-5 text-sm font-bold text-white shadow-sm shadow-slate-950/15 transition hover:bg-[#10233f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1e3a5f] disabled:cursor-wait disabled:bg-[#496985]">
              {isLoading ? <><LoadingIcon />리포트 작성 중...</> : <><SparkIcon />리포트 생성하기</>}
            </button>
          </div>
        </form>
      </section>

      <div ref={resultRef} className="scroll-mt-5">
        <ReportResult report={report} onReportChange={setReport} onRegenerate={() => void generateReport()} isLoading={isLoading} />
      </div>
    </div>
  );
}

function AlertIcon() {
  return <svg aria-hidden="true" className="h-4 w-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9.303 3.376c.866 1.5-.217 3.374-1.948 3.374H4.645c-1.73 0-2.813-1.874-1.948-3.374L10.052 3.38c.865-1.5 3.03-1.5 3.896 0l7.355 12.746ZM12 16.5h.008v.008H12V16.5Z" /></svg>;
}

function LoadingIcon() {
  return <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white" />;
}

function SparkIcon() {
  return <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m9.813 15.904-.383 1.838a.75.75 0 0 1-1.06.52l-1.657-.828a.75.75 0 0 0-.671 0l-1.657.829a.75.75 0 0 1-1.06-.52l-.383-1.84a.75.75 0 0 0-.207-.386l-1.325-1.325a.75.75 0 0 1 0-1.06l1.325-1.326a.75.75 0 0 0 .207-.386l.383-1.84a.75.75 0 0 1 1.06-.52l1.657.829a.75.75 0 0 0 .671 0L8.37 8.08a.75.75 0 0 1 1.06.52l.383 1.84c.03.145.102.278.207.383l1.325 1.326a.75.75 0 0 1 0 1.06l-1.325 1.326a.75.75 0 0 0-.207.37ZM18.259 8.715l-.163.786a.75.75 0 0 1-1.06.52l-.709-.354a.75.75 0 0 0-.67 0l-.709.354a.75.75 0 0 1-1.06-.52l-.163-.786a.75.75 0 0 0-.207-.386l-.568-.568a.75.75 0 0 1 0-1.06l.568-.568a.75.75 0 0 0 .207-.386l.163-.786a.75.75 0 0 1 1.06-.52l.709.354a.75.75 0 0 0 .67 0l.709-.354a.75.75 0 0 1 1.06.52l.163.786c.03.145.102.28.207.386l.568.568a.75.75 0 0 1 0 1.06l-.568.568a.75.75 0 0 0-.207.386Z" /></svg>;
}
