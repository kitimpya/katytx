"use client";
import Link from "next/link";
import { CircleUserRound } from "lucide-react";
import { useSignedIn } from "@/lib/session-hint";
export function AccountLink() {
  const on = useSignedIn();
  return (
    <Link href={on ? "/dashboard/" : "/login/"} prefetch={false} className="btn btn-primary px-3 sm:px-4">
      <CircleUserRound className="size-5" aria-hidden />
      <span className="hidden sm:inline">{on ? "My Account" : "Sign In"}</span>
      <span className="sr-only sm:hidden">{on ? "My Account" : "Sign In"}</span>
    </Link>
  );
}
