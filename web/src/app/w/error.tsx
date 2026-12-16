"use client";

/** Fallback for unexpected errors under /w (expected ones return messages to the form). */
export default function WorkspaceError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 px-6 py-12">
      <h1 className="text-2xl font-semibold">Something went wrong</h1>
      <p role="alert">The page could not be loaded. Your data was not changed by this error.</p>
      <button type="button" onClick={reset} className="w-fit rounded-md border px-3 py-1.5 text-sm">
        Try again
      </button>
    </main>
  );
}
