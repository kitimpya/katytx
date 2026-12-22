import type { Metadata } from "next";
import Link from "next/link";
import { LangSwitch, Translator } from "@/components/site/language";
import { Logo } from "@/components/site/logo";
export const metadata: Metadata = { robots: { index: false, follow: false } };
export default function L({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <div className="hidden flex-col justify-between bg-navy p-12 text-white lg:flex">
        <Link href="/">
          <Logo light />
        </Link>
        <div>
          <p className="max-w-md text-4xl leading-tight font-extrabold">
            Save places, write reviews and manage your Katy business.
          </p>
          <p className="mt-4 max-w-md text-[#E6E2DB]">One free account for all of it.</p>
        </div>
        <p className="text-sm text-[#C9C4BB]">You can browse the whole guide without an account.</p>
      </div>
      <main className="flex flex-col justify-center px-5 py-10 sm:px-12">
        <div className="mx-auto w-full max-w-md">
          <Link href="/" className="mb-10 inline-block lg:hidden">
            <Logo />
          </Link>
          {children}
          <div className="mt-8">
            <LangSwitch />
          </div>
        </div>
      </main>
      <Translator />
    </div>
  );
}
