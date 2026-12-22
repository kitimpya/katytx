"use client";
import Link from "next/link";
import { CircleUserRound } from "lucide-react";
import { useSignedIn } from "@/lib/session-hint";
export function AccountLink() {
  const on = useSignedIn();
  return (
    <Link href={on ? "/dashboard/" : "/login/"} prefetch={false} className="btn btn-primary hidden sm:inline-flex">
      <CircleUserRound className="size-5" aria-hidden />
      <span>{on ? "My Account" : "Sign In"}</span>
    </Link>
  );
}
