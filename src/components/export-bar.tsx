"use client";
import { useState } from "react";

function setPage(size: "A4" | "A5") {
  let st = document.getElementById("page-size-style") as HTMLStyleElement | null;
  if (!st) {
    st = document.createElement("style");
    st.id = "page-size-style";
    document.head.appendChild(st);
  }
  st.textContent = `@page { size: ${size} portrait; margin: 10mm; }`;
  document.documentElement.classList.toggle("print-a5", size === "A5");
}

/** ប៊ូតុងបោះពុម្ព A4/A5 (បញ្ឈរ), ទាញជារូបភាព, Excel, CSV សម្រាប់តារាង */
export function ExportBar({ title, area = "print-area", excel, csv }: { title: string; area?: string; excel?: string; csv?: string }) {
  const [busy, setBusy] = useState(false);
  const print = (size: "A4" | "A5") => {
    setPage(size);
    const root = document.documentElement;
    if (document.getElementById(area)) root.classList.add("printing-area");
    const done = () => {
      root.classList.remove("printing-area");
      window.removeEventListener("afterprint", done);
    };
    window.addEventListener("afterprint", done);
    setTimeout(() => window.print(), 80);
  };
  const image = async () => {
    const node = document.getElementById(area);
    if (!node) return;
    setBusy(true);
    const restore: (() => void)[] = [];
    try {
      const { toPng } = await import("html-to-image");
      node.setAttribute("data-capturing", "1");
      node.querySelectorAll<HTMLElement>(".overflow-x-auto").forEach((el) => {
        const o = el.style.overflow;
        el.style.overflow = "visible";
        restore.push(() => (el.style.overflow = o));
      });
      if ((document as any).fonts?.ready) await (document as any).fonts.ready;
      const w = Math.max(node.scrollWidth, node.clientWidth);
      const url = await toPng(node, { pixelRatio: 2, backgroundColor: "#ffffff", width: w, style: { width: w + "px" }, cacheBust: true });
      const a = document.createElement("a");
      const d = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Phnom_Penh" });
      a.href = url;
      a.download = `${title.replace(/[^\p{L}\p{N}]+/gu, "-")}-${d}.png`;
      a.click();
    } catch (e) {
      alert("មិនអាចទាញជារូបភាពបានទេ សូមព្យាយាមម្តងទៀត");
    } finally {
      restore.forEach((f) => f());
      node.removeAttribute("data-capturing");
      setBusy(false);
    }
  };
  return (
    <div className="no-print flex flex-wrap items-center gap-2">
      <button className="btn-ghost btn-sm" onClick={() => print("A4")}>
        🖨 A4
      </button>
      <button className="btn-ghost btn-sm" onClick={() => print("A5")}>
        🖨 A5
      </button>
      <button className="btn-ghost btn-sm" onClick={image} disabled={busy}>
        {busy ? "⏳..." : "🖼 រូបភាព"}
      </button>
      {excel && (
        <a className="btn-ghost btn-sm" href={excel}>
          ⬇ Excel
        </a>
      )}
      {csv && (
        <a className="btn-ghost btn-sm" href={csv}>
          ⬇ CSV
        </a>
      )}
    </div>
  );
}
