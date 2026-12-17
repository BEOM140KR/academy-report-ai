import { HeaderTools } from "@/components/header-tools";
import { ReportForm } from "@/components/report-form";

export default function Home() {
  return (
    <>
      <header>
        <div className="topbar row">
          <div className="brand">
            <span className="logo" aria-hidden="true" />
            Academy Assist
          </div>
          <HeaderTools />
        </div>
      </header>
      <main>
        <ReportForm />
      </main>
    </>
  );
}
