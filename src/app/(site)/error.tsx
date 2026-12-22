"use client";
export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="wrap py-20">
      <h1 className="text-3xl font-extrabold">This page did not load</h1>
      <p className="mt-3">The problem is on our side. Try again in a moment.</p>
      <button className="btn btn-primary mt-6" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
