"use client";

import { useRef, useState } from "react";
import { Icon } from "./icon";

export function HeaderTools({ tab }: { tab: string }) {
  const guide = useRef<HTMLDialogElement>(null);
  const [dark, setDark] = useState(false);

  function toggleTheme() {
    document.documentElement.classList.toggle("dark", !dark);
    setDark(!dark);
  }

  return (
    <>
      <div className="tools">
        <button type="button" aria-label="사용 가이드" onClick={() => guide.current?.showModal()}>
          <Icon name="help" />
          <span>사용 가이드</span>
        </button>
        <button type="button" aria-label="다크 모드" aria-pressed={dark} onClick={toggleTheme}>
          <Icon key={String(dark)} name={dark ? "sun" : "moon"} />
        </button>
      </div>
      <dialog ref={guide} aria-labelledby="guide-title">
        {tab === "cleaner" ? (
          <>
            <h2 id="guide-title">시험지 클리너 사용법</h2>
            <p>사진이나 PDF를 열면 이 기기에서만 처리해요. 여러 장을 불러올 수 있어요. 새로고침 전에 저장해 주세요.</p>
            <p>기울어진 사진은 먼저 ‘모서리 맞춤’으로 종이 네 귀퉁이를 맞추세요. 제거할 색을 고르고 비교 막대로 원본을 확인하세요.</p>
            <p>진한 연필과 검정 펜은 지우개로 지워 주세요. 잘못 지운 곳은 복원 붓으로 원본을 되살릴 수 있어요. 완전히 가려진 인쇄 글자는 복구할 수 없어요.</p>
            <p>여러 장의 색과 밝기 설정은 한 번에 적용할 수 있어요. PDF는 전체를, PNG는 현재 쪽만 저장해요.</p>
          </>
        ) : tab === "library" ? (
          <>
            <h2 id="guide-title">학습지 만드는 법</h2>
            <p>개념학습지는 학년과 주제를, 연산학습지는 학년과 학기를 골라 주세요. 여러 문제 유형을 선택하면 골고루 섞어 드려요.</p>
            <p>한 쪽에 20문항씩, 왼쪽 열을 위에서 아래로 풀고 오른쪽 열로 이어 가세요.</p>
            <p>연산학습지에서 심화를 고르면 빈칸 위치도 정할 수 있어요. 미리보기에서 문제와 정답을 확인해 주세요.</p>
            <p>정답 QR을 넣으면 누구나 스캔해서 해당 쪽의 정답을 볼 수 있어요.</p>
            <p>탭을 이동해도 학습지는 유지돼요. 새로고침하기 전에 ‘PDF 저장 · 인쇄’로 저장해 주세요.</p>
          </>
        ) : (
          <>
            <h2 id="guide-title">수업 리포트 작성법</h2>
            <p>오늘 배운 내용과 학생의 반응, 숙제를 짧게 적어 주세요. 학생 이름 등 개인정보는 가급적 빼 주세요.</p>
            <p>말투를 고르고 ‘전달문 만들기’를 눌러 주세요. 메모를 쓰다가 Ctrl 또는 ⌘ 키와 Enter를 함께 눌러도 돼요.</p>
            <p>AI가 작성한 전달문을 원문과 비교하고 필요한 부분을 고친 뒤 복사해 주세요.</p>
            <p>다음 학생의 메모는 ‘비우기’를 누른 뒤 작성해 주세요. 새로고침하면 메모와 수정 내용이 사라져요.</p>
          </>
        )}
        <form method="dialog">
          <button className="action">확인</button>
        </form>
      </dialog>
    </>
  );
}
