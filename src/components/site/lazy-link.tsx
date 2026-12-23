"use client";
import Link from "next/link";
import { useState } from "react";
/** Loads the page in advance only when the visitor points at the link. For long menus and the footer. */
export function LazyLink(p: React.ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false),
    on = () => setNear(true);
  return <Link {...p} prefetch={near ? null : false} onMouseEnter={on} onFocus={on} onTouchStart={on} />;
}
