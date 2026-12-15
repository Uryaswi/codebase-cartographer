"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { ForbiddenError, leavesNoAdmin, NotFoundError, type Role } from "@/lib/auth/policy";
import { requireUser } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { slugify } from "@/lib/slug";
import { requireRole } from "@/server/access";

import type { ActionState } from "./state";

function nameFrom(formData: FormData): string | null {
  const name = String(formData.get("name") ?? "").trim();
  return name.length >= 1 && name.length <= 80 ? name : null;
}

function denied(error: unknown): ActionState {
  if (error instanceof NotFoundError) return { error: "Workspace not found." };
  if (error instanceof ForbiddenError) return { error: "Only workspace Admins can do that." };
  throw error;
}

/** Any signed-in user may create a workspace; the creator becomes its Admin. */
export async function createWorkspace(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser();
  const name = nameFrom(formData);
  if (!name) return { error: "Name must be 1–80 characters." };
  const slug = `${slugify(name)}-${randomBytes(3).toString("hex")}`;
  await db.workspace.create({
    data: { name, slug, memberships: { create: { userId: user.id, role: "ADMIN" } } },
  });
  redirect(`/w/${slug}`);
}

export async function createProject(
  workspaceSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let access;
  try {
    access = await requireRole(workspaceSlug, "project:create");
  } catch (error) {
    return denied(error);
  }
  const name = nameFrom(formData);
  if (!name) return { error: "Name must be 1–80 characters." };
  const slug = slugify(name);
  const taken = await db.project.findUnique({
    where: { workspaceId_slug: { workspaceId: access.workspace.id, slug } },
  });
  if (taken) return { error: `A project called "${slug}" already exists.` };
  await db.project.create({ data: { name, slug, workspaceId: access.workspace.id } });
  redirect(`/w/${workspaceSlug}/${slug}`);
}

/** Admin adds a user who has signed in at least once, by email. */
export async function addMember(
  workspaceSlug: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let access;
  try {
    access = await requireRole(workspaceSlug, "member:manage");
  } catch (error) {
    return denied(error);
  }
  const email = String(formData.get("email") ?? "")
    .trim()
    .toLowerCase();
  const role: Role = formData.get("role") === "ADMIN" ? "ADMIN" : "MEMBER";
  const user = email
    ? await db.user.findFirst({ where: { email: { equals: email, mode: "insensitive" } } })
    : null;
  if (!user)
    return { error: "No user with that email has signed in yet. Ask them to sign in once." };
  await db.membership.upsert({
    where: { userId_workspaceId: { userId: user.id, workspaceId: access.workspace.id } },
    create: { userId: user.id, workspaceId: access.workspace.id, role },
    update: {},
  });
  revalidatePath(`/w/${workspaceSlug}`);
  return { message: `Added ${user.name ?? email} as ${role === "ADMIN" ? "Admin" : "Member"}.` };
}

/** Change a member's role, or remove them (role = "REMOVE"). Never leaves zero Admins (W5 AC3). */
export async function updateMember(
  workspaceSlug: string,
  membershipId: string,
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  let access;
  try {
    access = await requireRole(workspaceSlug, "member:manage");
  } catch (error) {
    return denied(error);
  }
  const choice = String(formData.get("role") ?? "");
  const newRole: Role | null = choice === "ADMIN" ? "ADMIN" : choice === "MEMBER" ? "MEMBER" : null;
  return db.$transaction(async (tx) => {
    const target = await tx.membership.findFirst({
      where: { id: membershipId, workspaceId: access.workspace.id },
    });
    if (!target) return { error: "Member not found." };
    const admins = await tx.membership.count({
      where: { workspaceId: access.workspace.id, role: "ADMIN" },
    });
    if (leavesNoAdmin(admins, target.role, newRole)) {
      return { error: "A workspace needs at least one Admin." };
    }
    if (newRole) await tx.membership.update({ where: { id: target.id }, data: { role: newRole } });
    else await tx.membership.delete({ where: { id: target.id } });
    revalidatePath(`/w/${workspaceSlug}`);
    return { message: newRole ? "Role updated." : "Member removed." };
  });
}
