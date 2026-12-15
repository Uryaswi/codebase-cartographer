"use server";

import { revalidatePath } from "next/cache";

import { ForbiddenError, NotFoundError } from "@/lib/auth/policy";
import { db } from "@/lib/db";
import { MAX_BYTES, parseSnapshot } from "@/lib/snapshot/parse";
import { requireRole } from "@/server/access";

import type { ActionState } from "./state";

/** W1 #36: Admin uploads a carto-export/1 snapshot; validated before any write. */
export async function uploadSnapshot(
  workspaceSlug: string,
  projectSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let access;
  try {
    access = await requireRole(workspaceSlug, "snapshot:upload");
  } catch (error) {
    if (error instanceof ForbiddenError)
      return { error: "Only workspace Admins can upload snapshots." };
    if (error instanceof NotFoundError) return { error: "Project not found." };
    throw error;
  }
  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose a snapshot.json file." };
  if (file.size > MAX_BYTES) return { error: "Document is larger than 5 MB." };
  const result = parseSnapshot(await file.text());
  if (!result.ok) {
    console.warn("snapshot rejected", { workspace: workspaceSlug, errors: result.errors.length });
    return { error: "The snapshot is not valid.", fieldErrors: result.errors.slice(0, 20) };
  }
  const project = await db.project.findUnique({
    where: { workspaceId_slug: { workspaceId: access.workspace.id, slug: projectSlug } },
  });
  if (!project) return { error: "Project not found." };
  const { commits, sizes, generatedAt } = result.snapshot;
  await db.snapshot.create({
    data: {
      projectId: project.id,
      uploadedById: access.user.id,
      commits,
      sizes,
      commitCount: commits.length,
      generatedAt: new Date(`${generatedAt}T00:00:00Z`),
    },
  });
  revalidatePath(`/w/${workspaceSlug}/${projectSlug}`);
  return { message: `Uploaded ${commits.length} commits.` };
}
