import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Academy Assist | 수업 리포트 · 자료실 · 시험지 클리너",
  description: "수업 메모로 학부모 안내문자를 작성하고 초등 수학 학습지와 정답지를 만듭니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="ko"><body>{children}</body></html>;
}
