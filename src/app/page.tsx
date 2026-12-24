"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { HeaderTools } from "@/components/header-tools";
import { ReportForm } from "@/components/report-form";

const Cleaner = dynamic(() => import("@/components/cleaner"), { ssr: false });

const tabs = [
  { id: "report", label: "수업 리포트" },
  { id: "library", label: "자료실" },
  { id: "cleaner", label: "시험지 클리너" },
] as const;

export default function Home() {
  const [active, setActive] = useState(0);
  const [libraryOpened, setLibraryOpened] = useState(false);
  const [cleanerOpened, setCleanerOpened] = useState(false);

  function selectTab(index: number) {
    setActive(index);
    if (tabs[index].id === "library") setLibraryOpened(true);
    if (tabs[index].id === "cleaner") setCleanerOpened(true);
  }

  return (
    <>
      <header>
        <div className="topbar row">
          <div className="brand">
            <span className="logo" aria-hidden="true" />
            Academy Assist
          </div>
          <div className="workspace-tabs" role="tablist" aria-label="작업 선택">
            {tabs.map(({ id, label }, index) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={id + "-tab"}
                aria-selected={active === index}
                aria-controls={id + "-panel"}
                tabIndex={active === index ? 0 : -1}
                onClick={() => selectTab(index)}
                onKeyDown={(event) => {
                  const target = {
                    ArrowLeft: (index + tabs.length - 1) % tabs.length,
                    ArrowRight: (index + 1) % tabs.length,
                    Home: 0,
                    End: tabs.length - 1,
                  }[event.key];
                  if (target === undefined) return;
                  event.preventDefault();
                  selectTab(target);
                  document.getElementById(tabs[target].id + "-tab")?.focus();
                }}
              >
                {label}
              </button>
            ))}
          </div>
          <HeaderTools tab={tabs[active].id} />
        </div>
      </header>
      <main className="workspace">
        <div role="tabpanel" id="report-panel" aria-labelledby="report-tab" hidden={active !== 0}>
          <ReportForm />
        </div>
        <div role="tabpanel" id="library-panel" aria-labelledby="library-tab" hidden={active !== 1}>
          {libraryOpened && <iframe title="수학·영어·과학 학습지 제작" src="/worksheets" />}
        </div>
        <div role="tabpanel" id="cleaner-panel" aria-labelledby="cleaner-tab" hidden={active !== 2}>
          {cleanerOpened && <Cleaner />}
        </div>
      </main>
    </>
  );
}
