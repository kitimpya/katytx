import NextLink from "next/link";
/** Private pages are made on request, so a page full of links must not load them all in advance. */
export default function Link(p: React.ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...p} />;
}
