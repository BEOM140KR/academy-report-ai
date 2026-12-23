"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import {
  align,
  bounds,
  defaults,
  paint,
  processPaper,
  validQuad,
  type Edit,
  type Point,
  type Settings,
  type Stroke,
} from "@/lib/cleaner";
import { decode, download, encode, example, exportPdf, readPages } from "@/lib/cleaner-files";
import "./cleaner.css";

type Page = { blob: Blob; name: string; edit: Edit; past: Edit[]; future: Edit[]; demo?: boolean };
type Tool = Stroke["mode"] | "view" | "pick";
const tools = { view: "보기", erase: "지우개", restore: "복원 붓", rect: "영역 지우기", pick: "스포이드" };
const colors = {
  red: ["빨강", "#ed6460"],
  blue: ["파랑", "#5184e4"],
  green: ["초록", "#36ae78"],
  marker: ["형광펜", "#ecd649"],
};
const sliders = { sensitivity: "색 감도", pencil: "연필 흐리게", white: "배경 미백", sharp: "선명도" };
function makePage(blob: Blob, name: string, demo = false): Page {
  return { blob, name, demo, edit: { settings: defaults, strokes: [] }, past: [], future: [] };
}
function change(p: Page, edit: Edit): Page {
  return { ...p, edit, past: [...p.past.slice(-49), p.edit], future: [] };
}

export default function Cleaner() {
  const [pages, setPages] = useState<Page[]>([]);
  const [index, setIndex] = useState(0);
  const [tool, setTool] = useState<Tool>("view");
  const [size, setSize] = useState(26);
  const [compare, setCompare] = useState(50);
  const [zoom, setZoom] = useState(100);
  const [quad, setQuad] = useState<Point[]>();
  const [busy, setBusy] = useState("");
  const [downloadNotice, setDownloadNotice] = useState("");
  useEffect(() => {
    if (!downloadNotice) return;
    const timer = window.setTimeout(() => setDownloadNotice(""), 2300);
    return () => window.clearTimeout(timer);
  }, [downloadNotice]);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const original = useRef<HTMLCanvasElement>(null);
  const result = useRef<HTMLCanvasElement>(null);
  const filtered = useRef<HTMLCanvasElement | null>(null);
  const brush = useRef<HTMLSpanElement>(null);
  const draft = useRef<Stroke | null>(null);
  const corner = useRef(-1);
  const page = pages[index];
  const edit = page?.edit;
  const blob = page?.blob;
  const settings = edit?.settings ?? defaults;
  const cropping = !!quad;
  const corners = edit?.corners;
  const locked = !!busy || !ready;
  const waiting = useRef(false);

  useEffect(() => {
    let alive = true;
    example().then((blob) => {
      if (alive) setPages((prev) => (prev.length ? prev : [makePage(blob, "연습용 시험지", true)]));
    });
    return () => {
      alive = false;
    };
  }, []);

  // Decode only the visible page. Use the same projection when exporting.
  useEffect(() => {
    if (!blob) return;
    let alive = true;
    decode(blob)
      .then((raw) => {
        if (!alive) return;
        const source = align(raw, cropping ? undefined : corners);
        const c = original.current!;
        c.width = source.width;
        c.height = source.height;
        c.getContext("2d")!.drawImage(source, 0, 0);
        if (cropping)
          c.parentElement!.style.maxWidth = "min(100%, " + source.width / source.height + " * 54dvh)";
        else c.parentElement!.style.maxWidth = "";
        viewport.current?.scrollTo(0, 0);
        setReady(true);
      })
      .catch(() => {
        if (alive) setMessage("페이지를 열 수 없어요. 파일을 확인해 주세요.");
      });
    return () => {
      alive = false;
    };
  }, [blob, corners, cropping]);

  useEffect(() => {
    if (!ready || cropping) return;
    const layer = processPaper(original.current!, settings);
    filtered.current = layer;
    return () => {
      layer.width = 0;
      filtered.current = null;
    };
  }, [settings, ready, cropping]);

  useEffect(() => {
    if (!ready || !edit || cropping || !filtered.current) return;
    const source = original.current!,
      target = result.current!;
    target.width = source.width;
    target.height = source.height;
    const ctx = target.getContext("2d")!;
    ctx.drawImage(filtered.current, 0, 0);
    for (const stroke of edit.strokes) paint(ctx, source, stroke);
  }, [edit, ready, cropping]);

  function resetView() {
    setCompare(0);
    setZoom(100);
    setTool("view");
    setQuad(undefined);
    setReady(false);
    draft.current = null;
    corner.current = -1;
  }
  function select(i: number) {
    if (i !== index) {
      resetView();
      setIndex(i);
      setMessage("");
    }
  }
  function replace(next: Page) {
    if (next.edit.corners !== corners) resetView();
    setPages((p) => p.map((item, i) => (i === index ? next : item)));
  }
  function commit(next: Edit) {
    replace(change(page, next));
    setMessage("");
  }
  function adjust(update: Partial<Settings>) {
    commit({ ...edit, settings: { ...settings, ...update } });
  }
  function history(undo: boolean) {
    const { past, future, edit } = page;
    if (undo && past.length)
      replace({ ...page, past: past.slice(0, -1), edit: past.at(-1)!, future: [edit, ...future] });
    if (!undo && future.length)
      replace({ ...page, future: future.slice(1), edit: future[0], past: [...past, edit] });
  }
  async function open(files: File[]) {
    if (!files.length || waiting.current || busy) return;
    waiting.current = true;
    setBusy("파일 여는 중…");
    setMessage("");
    const added: Page[] = [],
      failed: string[] = [];
    try {
      for (const file of files) {
        try {
          let i = 0;
          for await (const data of readPages(file)) {
            added.push(makePage(data, file.name + (++i > 1 ? " · " + i + "쪽" : "")));
            setBusy(added.length + "쪽 불러오는 중…");
          }
        } catch {
          failed.push(file.name);
        }
      }
      if (added.length) {
        const keep = pages.filter((p) => !p.demo);
        resetView();
        setIndex(keep.length);
        setPages([...keep, ...added]);
      }
      if (failed.length)
        setMessage("읽지 못한 파일이 있어요. 형식과 PDF 암호를 확인해 주세요. " + failed.join(", "));
    } finally {
      waiting.current = false;
      setBusy("");
    }
  }
  function remove() {
    if (!confirm("현재 쪽과 이 쪽의 편집 내용을 삭제할까요?")) return;
    resetView();
    setMessage("");
    setPages(pages.filter((_, i) => index !== i));
    setIndex(Math.max(0, index - 1));
  }
  async function save(pdf: boolean) {
    setDownloadNotice("");
    setBusy("저장 준비 중…");
    setMessage("");
    try {
      const name = pages[0].name.replace(/\.[^.]+$/, "");
      if (pdf)
        download(
          await exportPdf(pages, (i) => setBusy(i + " / " + pages.length + "쪽 PDF 만드는 중…")),
          name + "_클리너.pdf",
        );
      else download(await encode(result.current!), "시험지_" + (index + 1) + "쪽.png");
      setDownloadNotice((pdf ? "PDF" : "PNG") + " 다운로드를 요청했어요.");
    } catch {
      setMessage("저장에 실패했어요. 페이지 수를 줄여 다시 시도해 주세요.");
    } finally {
      setBusy("");
    }
  }
  function point(e: PointerEvent<HTMLDivElement>): Point {
    const r = e.currentTarget.getBoundingClientRect();
    const clamp = (v: number) => Math.min(1, Math.max(0, v));
    return [clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / r.height)];
  }
  function start(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || e.button !== 0 || locked || (tool === "view" && !quad)) return;
    const pos = point(e);
    e.currentTarget.setPointerCapture(e.pointerId);
    if (quad) {
      const distance = quad.map(([x, y]) => Math.hypot(x - pos[0], y - pos[1]));
      corner.current = distance.indexOf(Math.min(...distance));
      setQuad(quad.map((p, i) => (i === corner.current ? pos : p)));
      return;
    }
    const c = original.current!;
    if (tool === "pick") {
      const x = Math.min(c.width - 1, Math.floor(c.width * pos[0])),
        y = Math.min(c.height - 1, Math.floor(c.height * pos[1]));
      adjust({ custom: Array.from(c.getContext("2d")!.getImageData(x, y, 1, 1).data.slice(0, 3)) });
      setTool("view");
      setCompare(0);
      return;
    }
    if (tool === "view") return;
    setCompare(0);
    draft.current = { mode: tool, points: [pos], size: size / e.currentTarget.clientWidth };
    paint(result.current!.getContext("2d")!, c, draft.current);
  }
  const rectangle = useRef<HTMLSpanElement>(null);
  function move(e: PointerEvent<HTMLDivElement>) {
    if (brush.current && e.pointerType !== "touch") {
      const [x, y] = point(e);
      Object.assign(brush.current.style, { display: "block", left: x * 100 + "%", top: y * 100 + "%" });
    }
    if (!e.isPrimary || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
    const pos = point(e);
    if (quad && corner.current !== -1) {
      setQuad(quad.map((p, i) => (i === corner.current ? pos : p)));
      return;
    }
    const stroke = draft.current;
    if (!stroke) return;
    const prev = stroke.points.at(-1)!;
    stroke.points.push(pos);
    if (stroke.mode === "rect") {
      const [x, y] = stroke.points[0];
      Object.assign(rectangle.current!.style, {
        display: "block",
        left: Math.min(x, pos[0]) * 100 + "%",
        top: Math.min(y, pos[1]) * 100 + "%",
        width: Math.abs(pos[0] - x) * 100 + "%",
        height: Math.abs(pos[1] - y) * 100 + "%",
      });
    } else paint(result.current!.getContext("2d")!, original.current!, { ...stroke, points: [prev, pos] });
  }
  function finish(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary) return;
    corner.current = -1;
    if (!draft.current) return;
    rectangle.current!.style.display = "none";
    commit({ ...edit, strokes: [...edit.strokes, draft.current] });
    draft.current = null;
  }
  function choose(t: Tool) {
    setTool(t);
    setCompare(t === "pick" ? 100 : 0);
  }
  function applyCorners() {
    if (!quad || !validQuad(quad)) return;
    if (edit.strokes.length && !confirm("모서리를 바꾸면 현재 쪽의 수동 편집이 초기화돼요. 계속할까요?"))
      return;
    resetView();
    commit({ ...edit, corners: quad, strokes: [] });
  }

  return (
    <section
      className="cleaner"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        if (!cropping) void open(Array.from(e.dataTransfer.files));
      }}
    >
      <div className="clean-heading">
        <div>
          <h1>시험지 클리너</h1>
          <p>색 필기를 지우고 다시 풀 수 있는 시험지로 저장해요.</p>
        </div>
        <div className="clean-actions">
          <input
            hidden
            ref={input}
            type="file"
            multiple
            accept="image/png,image/jpeg,application/pdf"
            onChange={(e) => {
              void open(Array.from(e.target.files ?? []));
              e.target.value = "";
            }}
          />
          <button className="open-file" disabled={!!busy || cropping} onClick={() => input.current?.click()}>
            ＋ 사진 · PDF 열기
          </button>
          <button disabled={locked || cropping} onClick={() => save(false)}>
            현재 쪽 PNG
          </button>
          <button disabled={locked || cropping} className="solid" onClick={() => save(true)}>
            전체 PDF 저장
          </button>
        </div>
      </div>
      <div role="status" className="clean-status">
        {busy || message}
      </div>
      <div role="status" className="clean-toast">
        {downloadNotice && <><span aria-hidden="true">✓</span> {downloadNotice}</>}
      </div>
      {!page ? (
        <button className="drop-area" onClick={() => input.current?.click()}>
          여기에 사진이나 PDF를 놓거나 눌러서 열어 주세요.
        </button>
      ) : (
        <div className="clean-grid">
          <aside className="clean-card">
            <div className="row">
              <h2>자동 지우기</h2>
              <button
                className="plain"
                disabled={locked || cropping}
                onClick={() => commit({ settings: defaults, strokes: [] })}
              >
                이 쪽 초기화
              </button>
            </div>
            <fieldset disabled={locked || cropping}>
              <legend>지울 색 선택</legend>
              <div className="ink-colors">
                {(Object.keys(colors) as (keyof typeof colors)[]).map((k) => (
                  <button key={k} aria-pressed={settings[k]} onClick={() => adjust({ [k]: !settings[k] })}>
                    <i style={{ background: colors[k][1] }} />
                    {colors[k][0]}
                    <span>{settings[k] ? "✓" : ""}</span>
                  </button>
                ))}
              </div>
              <div className="custom-color">
                <button
                  aria-pressed={tool === "pick"}
                  onClick={() => choose(tool === "pick" ? "view" : "pick")}
                >
                  {settings.custom && <i style={{ background: "rgb(" + settings.custom.join(",") + ")" }} />}
                  {tool === "pick" ? "원본에서 색을 찍어 주세요" : "스포이드로 색 추가"}
                </button>
                {settings.custom && (
                  <button aria-label="추가한 색 삭제" onClick={() => adjust({ custom: null })}>
                    ×
                  </button>
                )}
              </div>
              {(Object.keys(sliders) as (keyof typeof sliders)[]).map((k) => (
                <label className="clean-range" key={k}>
                  {sliders[k]}
                  <output>{settings[k]}</output>
                  <input
                    type="range"
                    aria-label={sliders[k]}
                    value={settings[k]}
                    onChange={(e) => adjust({ [k]: Number(e.target.value) })}
                  />
                </label>
              ))}
              <div className="clean-checks">
                <label>
                  <input
                    type="checkbox"
                    checked={settings.lighting}
                    onChange={(e) => adjust({ lighting: e.target.checked })}
                  />
                  그림자 보정
                </label>
                <label>
                  <input
                    type="checkbox"
                    checked={settings.mono}
                    onChange={(e) => adjust({ mono: e.target.checked })}
                  />
                  흑백 변환
                </label>
              </div>
              <button
                className="wide"
                onClick={() => {
                  resetView();
                  setQuad(corners ?? bounds);
                }}
              >
                모서리 맞춤 · A4 원근 보정
              </button>
              {pages.length > 1 && (
                <button
                  className="wide"
                  onClick={() => {
                    setPages(pages.map((p) => (p === page ? p : change(p, { ...p.edit, settings }))));
                    setMessage("모든 쪽에 색상과 보정 설정을 적용했어요. 각 쪽에서 실행 취소할 수 있어요.");
                  }}
                >
                  모든 쪽에 색상 · 보정 적용
                </button>
              )}
            </fieldset>
            <p className="clean-note">
              JPG · PNG · PDF 파일을 여기로 끌어 놓아도 돼요. 파일은 이 기기 안에서만 처리해요.
            </p>
          </aside>
          <div className="clean-card editor">
            <div className="row file-row">
              {page.demo && <strong>체험용</strong>}
              <span>{page.name}</span>
              <button
                disabled={locked || cropping || !index}
                aria-label="이전 쪽"
                onClick={() => select(index - 1)}
              >
                ‹
              </button>
              <b>
                {index + 1} / {pages.length}
              </b>
              <button
                disabled={locked || cropping || index === pages.length - 1}
                aria-label="다음 쪽"
                onClick={() => select(index + 1)}
              >
                ›
              </button>
              {!page.demo && (
                <button disabled={!!busy || cropping} onClick={remove}>
                  쪽 삭제
                </button>
              )}
            </div>
            {quad ? (
              <div className="clean-toolbar">
                <span>네 점을 종이 모서리로 옮겨 주세요.</span>
                <button onClick={() => setQuad(bounds)}>전체</button>
                <button onClick={resetView}>취소</button>
                <button className="solid" disabled={!ready || !validQuad(quad)} onClick={applyCorners}>
                  적용
                </button>
              </div>
            ) : (
              <>
                <div className="clean-toolbar">
                  {(Object.keys(tools) as Tool[])
                    .filter((t) => t !== "pick")
                    .map((t) => (
                      <button key={t} disabled={locked} aria-pressed={tool === t} onClick={() => choose(t)}>
                        {tools[t]}
                      </button>
                    ))}
                  <button disabled={locked || !page.past.length} onClick={() => history(true)}>
                    ↶ 실행 취소
                  </button>
                  <button disabled={locked || !page.future.length} onClick={() => history(false)}>
                    ↷ 다시 실행
                  </button>
                </div>
                {(tool === "erase" || tool === "restore") && (
                  <label className="brush-size">
                    붓 크기{" "}
                    <input
                      type="range"
                      min="3"
                      max="100"
                      value={size}
                      onChange={(e) => setSize(+e.target.value)}
                    />
                    {size}px
                  </label>
                )}
                <div className="clean-toolbar compare">
                  <label>
                    원본 비교
                    <input
                      type="range"
                      value={compare}
                      disabled={locked}
                      onChange={(e) => {
                        setCompare(+e.target.value);
                        setTool("view");
                      }}
                    />
                    {compare}%
                  </label>
                  <button aria-label="축소" disabled={zoom <= 50} onClick={() => setZoom(zoom - 25)}>
                    −
                  </button>
                  <button title="화면 맞춤" onClick={() => setZoom(100)}>
                    {zoom}%
                  </button>
                  <button aria-label="확대" disabled={zoom >= 300} onClick={() => setZoom(zoom + 25)}>
                    ＋
                  </button>
                </div>
              </>
            )}
            <div className={cropping ? "clean-viewport cropping" : "clean-viewport"} ref={viewport}>
              <div
                className="clean-page"
                style={{
                  width: zoom + "%",
                  touchAction: quad || tool !== "view" ? "none" : "auto",
                  cursor: quad || tool !== "view" ? "crosshair" : "auto",
                  visibility: ready ? "visible" : "hidden",
                }}
                onPointerLeave={() => {
                  if (brush.current) brush.current.style.display = "none";
                }}
                onPointerDown={start}
                onPointerMove={move}
                onPointerUp={finish}
                onPointerCancel={finish}
                onLostPointerCapture={finish}
              >
                <canvas ref={result} hidden={cropping} aria-label="보정된 시험지" />
                <canvas
                  ref={original}
                  aria-label="시험지 원본"
                  style={
                    quad
                      ? {}
                      : { position: "absolute", inset: 0, clipPath: "inset(0 " + (100 - compare) + "% 0 0)" }
                  }
                />
                {!quad && compare > 0 && compare < 100 && (
                  <span className="split" style={{ left: compare + "%" }} />
                )}
                {(tool === "erase" || tool === "restore") && (
                  <span className="brush-outline" ref={brush} style={{ width: size, height: size }} />
                )}
                <span ref={rectangle} className="selection-box" />
                {quad && (
                  <>
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                      <polygon
                        points={quad.map(([x, y]) => x * 100 + "," + y * 100).join(" ")}
                        stroke="#089a69"
                        strokeWidth="0.5"
                        fill="#12b28420"
                      />
                    </svg>
                    {quad.map(([x, y], i) => (
                      <i key={i} className="corner" style={{ left: x * 100 + "%", top: y * 100 + "%" }} />
                    ))}
                  </>
                )}
              </div>
            </div>
            <p className="editor-tip">
              {quad
                ? "종이의 위쪽 두 점과 아래쪽 두 점이 서로 교차하지 않게 맞춰 주세요."
                : tool === "pick"
                  ? "원본에서 지울 색을 선택하세요. 검정색을 고르면 인쇄 글자도 사라질 수 있어요."
                  : compare > 0
                    ? "초록선 왼쪽은 원본, 오른쪽은 보정 결과예요. 저장할 때는 보정한 전체 화면을 사용해요."
                    : "연필과 검정 펜은 지우개로 마무리하세요. 저장 전 원본과 비교해 수식과 그림을 확인해 주세요."}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
