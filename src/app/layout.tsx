import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Academy Assist | 수업 리포트 · 자료실 · 시험지 클리너",
  description: "수업 리포트를 작성하고 수학·영어·과학 학습지와 정답지를 만들거나 시험지 필기를 정리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="ko"><body>{children}</body></html>;
}
