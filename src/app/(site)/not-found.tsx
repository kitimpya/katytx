import Link from "next/link";
import { SearchBox } from "@/components/site/search-box";
export default function NotFound() {
  return (
    <div className="wrap py-20">
      <h1 className="text-4xl font-extrabold">We could not find that page</h1>
      <p className="mt-3 max-w-lg text-lg">
        It may have moved or closed. Search below, or start from one of these pages.
      </p>
      <div className="mt-6 max-w-xl">
        <SearchBox />
      </div>
      <ul className="mt-6 flex flex-wrap gap-2">
        {[
          ["Home", "/"],
          ["ZIP codes", "/zip-codes/"],
          ["Things to do", "/things-to-do/"],
          ["Restaurants", "/restaurants/"],
          ["Directory", "/directory/"],
        ].map(([l, u]) => (
          <li key={u}>
            <Link className="chip" href={u}>
              {l}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
