"use server";

import { signIn } from "@/auth";
import { safeCallbackUrl } from "@/lib/auth/routes";

export async function signInWithGitHub(formData: FormData): Promise<void> {
  const callbackUrl = formData.get("callbackUrl");
  await signIn("github", {
    redirectTo: safeCallbackUrl(typeof callbackUrl === "string" ? callbackUrl : null),
  });
}
