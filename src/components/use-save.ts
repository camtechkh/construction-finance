"use client";
import { useState, useTransition } from "react";
import { useToast } from "./toast";
import type { Result } from "@/lib/action";

/** ជំនួយហៅ Server Action ជាមួយ pending / error / toast */
export function useSave() {
  const toast = useToast();
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  function submit<T>(fn: () => Promise<Result<T>>, onOk?: (data: T | undefined) => void, okMsg = "បានរក្សាទុកដោយជោគជ័យ") {
    setError(null);
    start(async () => {
      try {
        const r = await fn();
        if (!r.ok) {
          setError(r.error);
          return;
        }
        if (okMsg) toast.ok(okMsg);
        onOk?.(r.data);
      } catch (e: any) {
        setError(e?.message?.includes("fetch") ? "បរាជ័យក្នុងការតភ្ជាប់ សូមព្យាយាមម្តងទៀត" : "មានបញ្ហាប្រព័ន្ធ សូមព្យាយាមម្តងទៀត");
      }
    });
  }
  return { pending, error, setError, submit };
}

export const parseNum = (s: string): number | null => {
  const t = s.replace(/[,\s$៛]/g, "");
  if (t === "") return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : NaN;
};
