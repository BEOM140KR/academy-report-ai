import { ReportForm } from "@/components/report-form";

export default function Home() {
  return (
    <main className="min-h-screen px-4 py-8 sm:px-6 sm:py-12">
      <div className="mx-auto w-full max-w-5xl">
        <header className="mb-8 sm:mb-10">
          <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-600 text-white shadow-sm shadow-teal-900/15">
            <ReportIcon />
          </div>
          <p className="mb-2 text-sm font-semibold tracking-wide text-teal-700">ACADEMY REPORT</p>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">수업 리포트 작성 도우미</h1>
          <p className="mt-3 max-w-2xl text-base leading-7 text-slate-600">
            수업 후 남긴 짧은 메모를 학부모님께 전달하기 좋은 문장으로 정리해 보세요. 생성된 내용은 직접 확인하고 수정할 수 있습니다.
          </p>
        </header>

        <ReportForm />

        <footer className="mt-8 flex items-start gap-2 border-t border-slate-200 pt-5 text-sm leading-6 text-slate-500">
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
