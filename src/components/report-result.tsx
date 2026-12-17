import { useEffect, useRef, useState } from "react";
import { TONE_LABELS, type ReportTone } from "@/lib/report-constants";
import { Icon } from "./icon";

type ReportResultProps = {
  memo: string;
  tone: ReportTone;
  report: string;
  original: string;
  onChange: (text: string) => void;
  onBack: () => void;
};

export function ReportResult({ memo, tone, report, original, onChange, onBack }: ReportResultProps) {
  const editor = useRef<HTMLTextAreaElement>(null);
  const [copyState, setCopyState] = useState<"idle" | "copying" | "copied" | "failed">("idle");
  const copied = copyState === "copied";

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopyState("idle"), 2100);
    return () => window.clearTimeout(timer);
  }, [copied]);

  function edit(text: string) {
    setCopyState("idle");
    onChange(text);
  }

  async function copy() {
    setCopyState("copying");
    try {
      await navigator.clipboard.writeText(report);
      if (editor.current?.value === report) setCopyState("copied");
    } catch {
      if (editor.current?.value !== report) return;
      editor.current.focus();
      editor.current.select();
      setCopyState("failed");
    }
  }

  return (
    <>
      <div className="surface">
        <div className="row">
          <label className="field" htmlFor="report-result">학부모 전달문</label>
          <span className="tag">{TONE_LABELS[tone]}</span>
        </div>
        <textarea
          ref={editor}
          id="report-result"
          value={report}
          rows={6}
          spellCheck={false}
          onChange={(event) => edit(event.target.value)}
        />
        <div className="row meta">
          <button
            type="button"
            className="ghost"
            disabled={report === original}
            onClick={() => edit(original)}
          >
            <Icon name="undo" />수정 취소
          </button>
          <span>{report.length.toLocaleString("ko-KR")}자</span>
        </div>
      </div>
      <details>
        <summary>원문 메모 보기</summary>
        <div className="raw">{memo}</div>
      </details>
      <button
        type="button"
        className={copied ? "action copied" : "action"}
        disabled={!report.trim() || copyState === "copying"}
        onClick={copy}
      >
        {copied ? (
          <span className="success"><Icon name="check" />복사했어요</span>
        ) : (
          <><Icon name="copy" />전달문 복사하기</>
        )}
      </button>
      <div role="status" className={copyState === "failed" ? "hint error" : "sr-only"}>
        {copied && "전달문을 복사했어요."}
        {copyState === "failed" && "자동으로 복사하지 못했어요. 선택된 문장을 직접 복사해 주세요."}
      </div>
      <button type="button" className="ghost back" onClick={onBack}>
        <Icon name="back" />메모와 말투 바꾸기
      </button>
    </>
  );
}
