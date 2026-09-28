import { ReportForm } from "@/components/report-form";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-6 sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-7 border-b border-slate-200/80 pb-7 sm:mb-9 sm:pb-9">
          <div className="mb-8 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#172b4d] text-white shadow-sm shadow-slate-900/15">
                <ReportIcon />
              </div>
              <div>
                <p className="font-bold tracking-tight text-[#172b4d]">수업 리포트</p>
                <p className="text-xs text-slate-500">선생님을 위한 문장 도우미</p>
              </div>
            </div>
            <span className="rounded-full border border-[#172b4d]/10 bg-white/80 px-3 py-1.5 text-xs font-semibold text-[#35506f] shadow-sm">
              AI 작성 보조
            </span>
          </div>
          <p className="mb-3 text-sm font-bold tracking-[0.16em] text-[#496985]">LESSON NOTE</p>
          <h1 className="max-w-3xl text-3xl font-bold leading-tight tracking-[-0.03em] text-[#172b4d] sm:text-4xl lg:text-[2.65rem]">
            짧은 수업 메모를<br className="sm:hidden" /> 자연스러운 전달 문장으로
          </h1>
          <p className="mt-4 max-w-2xl text-[15px] leading-7 text-slate-600 sm:text-base">
            핵심만 편하게 적어 주세요. 학부모님께 바로 전달할 수 있도록 차분하고 자연스러운 문장으로 정리해 드립니다.
          </p>
        </header>

        <ReportForm />

        <footer className="mt-8 flex items-start gap-2 border-t border-slate-200/80 pt-5 text-sm leading-6 text-slate-500">
          <ShieldIcon />
          <p>입력한 메모와 생성된 결과는 저장하지 않습니다. 학생의 이름 등 개인정보 입력은 최소화해 주세요.</p>
        </footer>
      </div>
    </main>
  );
}

function ReportIcon() {
  return (
    <svg aria-hidden="true" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 3.75h6.879a2.25 2.25 0 0 1 1.591.659l2.621 2.621a2.25 2.25 0 0 1 .659 1.591V18a2.25 2.25 0 0 1-2.25 2.25H7.5A2.25 2.25 0 0 1 5.25 18V6A2.25 2.25 0 0 1 7.5 3.75Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75h6M9 16.5h4.5M15 3.75V7.5h3.75" />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg aria-hidden="true" className="mt-1 h-4 w-4 shrink-0 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8">
      <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75m5.25-3.474c0 6.133-3.75 11.622-8.25 13.474-4.5-1.852-8.25-7.34-8.25-13.474A11.218 11.218 0 0 0 12 3c2.15 0 4.16.606 5.866 1.657a11.28 11.28 0 0 0 2.384 1.619Z" />
    </svg>
  );
}
