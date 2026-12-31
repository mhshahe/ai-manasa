"use client";

import Link from "next/link";
import { Authenticated, Unauthenticated, useMutation, useQuery } from "convex/react";
import { api } from "../../convex/_generated/api";
import { CONVEX_CONFIGURED } from "@/lib/convex-ready";

export function LessonDoneButton({ code }: { code: string }) {
  if (!CONVEX_CONFIGURED) return null;
  return (
    <>
      <Authenticated>
        <Toggle code={code} />
      </Authenticated>
      <Unauthenticated>
        <Link
          href="/login"
          className="inline-flex items-center gap-2 rounded-xl border border-white/30 px-4 py-2 text-sm font-semibold text-white transition hover:bg-white/10"
        >
          سجّل الدخول لحفظ تقدّمك
        </Link>
      </Unauthenticated>
    </>
  );
}

function Toggle({ code }: { code: string }) {
  const progress = useQuery(api.progress.listProgress);
  const markDone = useMutation(api.progress.markDone);
  const done = progress?.some((p) => p.lessonSlug === code && p.done) ?? false;
  return (
    <button
      type="button"
      onClick={() => markDone({ lessonSlug: code, done: !done })}
      className={
        "inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-bold transition " +
        (done
          ? "bg-emerald-500 text-white hover:bg-emerald-600"
          : "border border-white/30 text-white hover:bg-white/10")
      }
    >
      {done ? "✓ تم إنهاء الدرس" : "علّم الدرس كمكتمل"}
    </button>
  );
}
