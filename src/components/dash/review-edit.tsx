"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ReviewForm } from "@/components/site/business-widgets";
export function ReviewEdit({
  biz,
  name,
  initial,
}: {
  biz: string;
  name: string;
  initial: { rating: number; title: string | null; body: string };
}) {
  const [o, setO] = useState(false),
    r = useRouter();
  return o ? (
    <div className="mt-3 w-full">
      <ReviewForm id={biz} name={name} initial={initial} onDone={() => r.refresh()} />
    </div>
  ) : (
    <button type="button" className="btn btn-outline !min-h-9 !px-3" onClick={() => setO(true)}>
      Edit
    </button>
  );
}
