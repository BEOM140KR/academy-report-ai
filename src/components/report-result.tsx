"use client";

import { useEffect, useState } from "react";

type ReportResultProps = {
  report: string;
  onReportChange: (value: string) => void;
  onRegenerate: () => void;
  isLoading: boolean;
};

export function ReportResult({ report, onReportChange, onRegenerate, isLoading }: ReportResultProps) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");

  useEffect(() => {
    if (copyState === "idle") return;
    const timeoutId = window.setTimeout(() => setCopyState("idle"), 2200);
    return () => window.clearTimeout(timeoutId);
  }, [copyState]);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(report);
      setCopyState("copied");
    } catch {
      setCopyState("failed");
    }
  }

  return (
    <section className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm shadow-slate-900/5 sm:p-7">
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-bold tracking-[0.18em] text-teal-700">STEP 2</p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">생성 결과</h2>
        </div>
        {report && <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800"><EditIcon />수정 가능</span>}
      </div>

      {report ? (
        <>
          <label htmlFor="report-result" className="sr-only">생성된 수업 리포트</label>
          <textarea id="report-result" value={report} onChange={(event) => onReportChange(event.target.value)} className="min-h-80 w-full resize-y rounded-2xl border border-slate-200 bg-amber-50/35 px-4 py-4 text-[15px] leading-7 text-slate-800 outline-none transition focus:border-teal-600 focus:bg-white focus:ring-4 focus:ring-teal-100 sm:min-h-96" />
          <p className="mt-2 text-sm leading-6 text-slate-500">전달하기 전 사실관계와 표현을 꼭 확인해 주세요.</p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button type="button" onClick={onRegenerate} disabled={isLoading} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 transition hover:border-slate-300 hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700 disabled:cursor-wait disabled:opacity-50">
              <RefreshIcon isLoading={isLoading} />재생성
            </button>
            <button type="button" onClick={() => void handleCopy()} disabled={!report} className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 text-sm font-bold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:opacity-50">
              {copyState === "copied" ? <CheckIcon /> : <CopyIcon />}{copyState === "copied" ? "복사 완료" : "결과 복사"}
            </button>
          </div>

          <p className="sr-only" aria-live="polite">
            {copyState === "copied" && "리포트를 클립보드에 복사했습니다."}
            {copyState === "failed" && "복사하지 못했습니다. 결과를 직접 선택해 복사해 주세요."}
          </p>
          {copyState === "failed" && <p role="alert" className="mt-3 text-center text-sm font-medium text-red-600">복사하지 못했습니다. 결과를 직접 선택해 복사해 주세요.</p>}
        </>
      ) : (
        <div className="flex min-h-80 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-200 bg-slate-50/70 px-6 text-center sm:min-h-96">
          <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-slate-400 shadow-sm ring-1 ring-slate-200"><DocumentIcon /></div>
          <p className="font-semibold text-slate-700">아직 생성된 리포트가 없습니다</p>
          <p className="mt-2 max-w-xs text-sm leading-6 text-slate-500">왼쪽에 수업 메모를 입력하고 생성 버튼을 누르면 이곳에서 결과를 확인할 수 있습니다.</p>
        </div>
      )}

      <div className="mt-5 rounded-xl bg-teal-50 px-4 py-3 text-sm leading-6 text-teal-900">
        <strong className="font-bold">AI 작성 보조 결과입니다.</strong>{" "}입력한 내용과 사실관계를 확인한 뒤 전달해 주세요.
      </div>
    </section>
  );
}

function EditIcon() {
  return <svg aria-hidden="true" className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m16.862 4.487 1.687-1.688a1.875 1.875 0 1 1 2.652 2.652L10.582 16.07a4.5 4.5 0 0 1-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 0 1 1.13-1.897l8.932-8.931Z" /></svg>;
}
function RefreshIcon({ isLoading }: { isLoading: boolean }) {
  return <svg aria-hidden="true" className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992V4.356m-1.393 10.035a8.25 8.25 0 1 1-2.445-8.988L21.015 9.35" /></svg>;
}
function CopyIcon() {
  return <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 0 1-1.125-1.125V10.875c0-.621.504-1.125 1.125-1.125H8.25m7.5 7.5h3.375c.621 0 1.125-.504 1.125-1.125V4.875c0-.621-.504-1.125-1.125-1.125H8.625c-.621 0-1.125.504-1.125 1.125V8.25" /></svg>;
}
function CheckIcon() {
  return <svg aria-hidden="true" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="m4.5 12.75 6 6 9-13.5" /></svg>;
}
function DocumentIcon() {
  return <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8"><path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5A3.375 3.375 0 0 0 10.125 2.25H8.25m0 12.75h7.5m-7.5 3h4.5m-4.5-15.75H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" /></svg>;
}
