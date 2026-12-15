"use client";

import { type ReactNode, useActionState } from "react";

import type { ActionState } from "@/server/actions/state";

type Props = {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  submitLabel: string;
  children?: ReactNode;
  className?: string;
};

/** A form bound to a server action, with pending state and accessible feedback. */
export function ActionForm({ action, submitLabel, children, className }: Props) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className={className ?? "flex flex-wrap items-end gap-2"}>
      {children}
      <button
        type="submit"
        disabled={pending}
        className="rounded-md border px-3 py-1.5 text-sm font-medium disabled:opacity-50"
      >
        {pending ? "Working…" : submitLabel}
      </button>
      <Feedback state={state} />
    </form>
  );
}

export function Feedback({ state }: { state: ActionState }) {
  if (state.error) {
    return (
      <div role="alert" className="w-full text-sm text-red-700 dark:text-red-400">
        <p>{state.error}</p>
        {state.fieldErrors && state.fieldErrors.length > 0 && (
          <ul className="mt-1 list-disc pl-5">
            {state.fieldErrors.map((e) => (
              <li key={e.field}>
                <code>{e.field}</code>: {e.message}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  }
  if (state.message) {
    return (
      <p role="status" className="w-full text-sm text-green-700 dark:text-green-400">
        {state.message}
      </p>
    );
  }
  return null;
}
