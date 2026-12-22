/** Original mark: a map pin holding a rice stalk, for Katy's rice-farming roots. */
export function Logo({ name = "Explore Katy TX", url, light }: { name?: string; url?: string; light?: boolean }) {
  if (url) return <img src={url} alt={name} className="h-10 w-auto max-w-[180px] object-contain" />;
  const custom = name !== "Explore Katy TX";
  return (
    <span className="flex items-center gap-2.5">
      <svg viewBox="0 0 40 48" className="h-10 w-auto shrink-0" aria-hidden>
        <path
          d="M20 1C9.5 1 1 9.4 1 19.8 1 33.6 20 47 20 47s19-13.4 19-27.2C39 9.4 30.5 1 20 1Z"
          fill={light ? "#fff" : "#102A43"}
        />
        <path d="M20 37V15" stroke={light ? "#00695E" : "#fff"} strokeWidth="2" strokeLinecap="round" />
        <g fill="#F59E0B">
          <ellipse cx="20" cy="10.5" rx="2.5" ry="4.3" />
          {[15, 20.5, 26].map((y) => (
            <g key={y}>
              <ellipse cx="14.8" cy={y} rx="2.4" ry="4.4" transform={`rotate(-38 14.8 ${y})`} />
              <ellipse cx="25.2" cy={y} rx="2.4" ry="4.4" transform={`rotate(38 25.2 ${y})`} />
            </g>
          ))}
        </g>
      </svg>
      <span className={`leading-none ${light ? "text-white" : "text-navy"}`}>
        {custom ? (
          <span className="text-lg font-extrabold">{name}</span>
        ) : (
          <>
            <span className="block text-[0.7rem] font-semibold tracking-wide opacity-80">Explore</span>
            <span className="block text-[1.35rem] font-extrabold tracking-tight">
              Katy <span className={light ? "text-[#7FD6CC]" : "text-teal-dark"}>TX</span>
            </span>
          </>
        )}
      </span>
    </span>
  );
}
