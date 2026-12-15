"use server";

import { randomBytes } from "node:crypto";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

import { Prisma } from "@/generated/prisma/client";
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

/** True for Prisma's unique-constraint error (two requests racing to create the same row). */
function isUniqueViolation(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002";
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
  try {
    await db.workspace.create({
      data: { name, slug, memberships: { create: { userId: user.id, role: "ADMIN" } } },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: "Please try again." };
    throw error;
  }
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
  try {
    await db.project.create({ data: { name, slug, workspaceId: access.workspace.id } });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: `A project called "${slug}" already exists.` };
    throw error;
  }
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
  const where = { userId_workspaceId: { userId: user.id, workspaceId: access.workspace.id } };
  if (await db.membership.findUnique({ where })) {
    return { error: `${user.name ?? email} is already a member. Change their role in the list.` };
  }
  try {
    await db.membership.create({
      data: { userId: user.id, workspaceId: access.workspace.id, role },
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { error: `${user.name ?? email} is already a member.` };
    throw error;
  }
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
  if (choice !== "ADMIN" && choice !== "MEMBER" && choice !== "REMOVE") {
    return { error: "Choose a role." };
  }
  const newRole: Role | null = choice === "REMOVE" ? null : choice;
  let result: ActionState;
  try {
    // Serializable: two Admins demoting each other at once must not both see "2 Admins" (W5 AC3).
    result = await db.$transaction(
      (tx) => changeMembership(tx, access.workspace.id, membershipId, newRole),
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034") {
      return { error: "Someone else changed members at the same time. Please try again." };
    }
    throw error;
  }
  if (!result.error) revalidatePath(`/w/${workspaceSlug}`);
  return result;
}

async function changeMembership(
  tx: Prisma.TransactionClient,
  workspaceId: string,
  membershipId: string,
  newRole: Role | null,
): Promise<ActionState> {
  const target = await tx.membership.findFirst({ where: { id: membershipId, workspaceId } });
  if (!target) return { error: "Member not found." };
  const admins = await tx.membership.count({ where: { workspaceId, role: "ADMIN" } });
  if (leavesNoAdmin(admins, target.role, newRole)) {
    return { error: "A workspace needs at least one Admin." };
  }
  if (newRole) await tx.membership.update({ where: { id: target.id }, data: { role: newRole } });
  else await tx.membership.delete({ where: { id: target.id } });
  return { message: newRole ? "Role updated." : "Member removed." };
}
