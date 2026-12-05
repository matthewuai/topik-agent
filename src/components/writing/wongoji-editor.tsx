"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

const COLS = 20; // a TOPIK 원고지 row has 20 cells

function graphemes(s: string): string[] {
  const seg = new Intl.Segmenter("ko", { granularity: "grapheme" });
  return Array.from(seg.segment(s.normalize("NFC")), (x) => x.segment);
}

/** Text area with a live 원고지 (manuscript-grid) preview and character counter. */
export function WonGoJiEditor({
  value,
  onChange,
  range,
}: {
  value: string;
  onChange: (v: string) => void;
  range: { min: number; max: number } | null;
}) {
  const t = useTranslations("writing");
  const cells = useMemo(() => {
    // each paragraph starts on a new row; newlines themselves take no cell
    const rows: string[][] = [];
    for (const para of value.split(/\r?\n/)) {
      const g = graphemes(para);
      if (g.length === 0) {
        rows.push([]);
        continue;
      }
      for (let i = 0; i < g.length; i += COLS) rows.push(g.slice(i, i + COLS));
    }
    return rows;
  }, [value]);
  const count = cells.reduce((a, r) => a + r.length, 0);
  const status = !range ? "n/a" : count < range.min ? "short" : count > range.max ? "long" : "ok";

  return (
    <div className="flex flex-col gap-3">
      <Textarea lang="ko" value={value} onChange={(e) => onChange(e.target.value)} rows={8} aria-label={t("answer")} className="text-base" />
      <p className={cn("text-sm", status === "ok" ? "text-green-700" : status === "n/a" ? "text-muted-foreground" : "text-destructive")} aria-live="polite">
        {range ? t("countRange", { count, min: range.min, max: range.max }) : t("count", { count })}
      </p>
      <div className="overflow-x-auto" aria-hidden>
        <div className="inline-grid gap-px bg-border p-px" style={{ gridTemplateColumns: `repeat(${COLS}, 1.6rem)` }}>
          {cells.flatMap((row, r) =>
            Array.from({ length: COLS }, (_, c) => (
              <div key={`${r}-${c}`} className="flex size-[1.6rem] items-center justify-center bg-background text-sm" lang="ko">
                {row[c] === " " ? "" : (row[c] ?? "")}
              </div>
            )),
          )}
        </div>
      </div>
    </div>
  );
}
