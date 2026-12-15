import type { Metadata } from "next";
import { Suspense } from "react";

import { signInWithGitHub } from "./actions";

export const metadata: Metadata = { title: "Sign in · Codebase Cartographer" };

export default function SignInPage({ searchParams }: PageProps<"/signin">) {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-6 px-6 py-20">
      <h1 className="text-2xl font-semibold">Sign in</h1>
      <p className="text-zinc-600 dark:text-zinc-400">
        Use your GitHub account to open your team&apos;s workspaces.
      </p>
      <Suspense fallback={<SignInButton callbackUrl="" />}>
        <SignInForm searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function SignInForm({ searchParams }: Pick<PageProps<"/signin">, "searchParams">) {
  const { callbackUrl } = await searchParams;
  return <SignInButton callbackUrl={typeof callbackUrl === "string" ? callbackUrl : ""} />;
}

function SignInButton({ callbackUrl }: { callbackUrl: string }) {
  return (
    <form action={signInWithGitHub}>
      {/* Validated again on the server by safeCallbackUrl(). */}
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <button
        type="submit"
        className="w-full rounded-md bg-zinc-900 px-4 py-2 font-medium text-white hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 dark:bg-zinc-100 dark:text-zinc-900"
      >
        Sign in with GitHub
      </button>
    </form>
  );
}
