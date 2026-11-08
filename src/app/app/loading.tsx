import { Spinner } from "@/components/ui";

export default function Loading() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-10 sm:px-8">
      <div className="flex items-center gap-3 text-warm">
        <Spinner />
        <span className="label">Preparando tu ficha…</span>
      </div>
      <div className="mt-8 space-y-4">
        <div className="h-40 animate-pulse bg-paper-3" />
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="h-28 animate-pulse bg-paper-3" />
          <div className="h-28 animate-pulse bg-paper-3" />
          <div className="h-28 animate-pulse bg-paper-3" />
        </div>
      </div>
    </div>
  );
}
