import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Academy Assist | 수업 리포트 작성 도우미",
  description: "짧은 수업 메모를 학부모 전달용 리포트로 정리합니다.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return <html lang="ko"><body>{children}</body></html>;
}
