import Link from "next/link";
/** For long menus and the footer. Preload fetches the page when the visitor points at the link, not before. */
export const LazyLink = (p: React.ComponentProps<typeof Link>) => <Link prefetch={false} {...p} />;
