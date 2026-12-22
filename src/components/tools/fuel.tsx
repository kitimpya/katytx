"use client";
import { useState } from "react";
import { track } from "@/lib/track";
import { fuelCost } from "@/lib/calc";
import { usd } from "@/lib/format";
export function FuelCalculator({ miles, avg }: { miles?: number; avg?: { price: number; date: string } | null }) {
  const [d, setD] = useState(String(miles ?? "")),
    [p, setP] = useState(avg ? avg.price.toFixed(2) : ""),
    [g, setG] = useState("25"),
    [ret, setRet] = useState(false),
    r = fuelCost(+d, +p, +g, ret);
  const f = (l: string, v: string, s: (x: string) => void, u: string, ph: string) => (
    <label className="text-sm font-medium">
      {l}
      <span className="relative mt-1 block">
        <input
          className="field pr-14"
          inputMode="decimal"
          value={v}
          placeholder={ph}
          onChange={(e) => s(e.target.value.replace(/[^\d.]/g, ""))}
          onBlur={() => r && track("fuel_calc")}
        />
        <span className="absolute top-1/2 right-3 -translate-y-1/2 text-sm text-muted-foreground">{u}</span>
      </span>
    </label>
  );
  return (
    <div className="panel p-5">
      <div className="grid gap-4 sm:grid-cols-3">
        {f("Distance, one way", d, setD, "miles", "29")}
        {f("Gas price", p, setP, "$/gal", "Enter price")}
        {f("Your car’s fuel economy", g, setG, "mpg", "25")}
      </div>
      <label className="mt-4 flex min-h-11 items-center gap-2 text-sm">
        <input
          type="checkbox"
          className="size-5 accent-[#CF1820]"
          checked={ret}
          onChange={(e) => setRet(e.target.checked)}
        />
        Round trip
      </label>
      <p className="mt-3 border-t border-border pt-4" aria-live="polite">
        {r ? (
          <>
            <span className="text-3xl font-extrabold text-navy">{usd(r.cost, 2)}</span>
            <span className="ml-3 text-muted-foreground">
              {r.gallons.toFixed(1)} gallons for {r.miles.toFixed(0)} miles
            </span>
          </>
        ) : (
          <span className="text-muted-foreground">Enter a distance and gas price to see the cost.</span>
        )}
      </p>
    </div>
  );
}
