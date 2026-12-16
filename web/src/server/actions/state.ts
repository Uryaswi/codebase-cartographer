import type { FieldError } from "@/lib/snapshot/parse";

/** What a form's server action returns to useActionState. */
export type ActionState = { error?: string; fieldErrors?: FieldError[]; message?: string };

export const initialState: ActionState = {};
