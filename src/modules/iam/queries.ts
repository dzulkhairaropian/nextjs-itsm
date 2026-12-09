import "server-only";

import { asc } from "drizzle-orm";
import { unstable_rethrow } from "next/navigation";
import { isAuthBackendConfigured } from "@/core/auth/auth";
import { getCurrentActor } from "@/core/auth/session";
import { withDbContext } from "@/core/scope";
import { isGroupScopeCode } from "@/lib/design-system";
import type {
  IamDataset,
  IamGroupRecord,
  IamRoleRecord,
  IamUserRecord,
} from "@/modules/iam/mock-iam";
import {
  groups,
  groupUsers,
  roles,
  userRoleAssignments,
  users,
} from "@/modules/iam/schema";
import { departments, entities, positions } from "@/modules/org/schema";

function toScopeEntityCode(
  code: string | null | undefined,
): IamUserRecord["entityCode"] {
  switch (code?.toUpperCase()) {
    case "DB":
    case "ABC":
    case "DEF":
    case "GRPA":
      return code.toUpperCase() as IamUserRecord["entityCode"];
    default:
      return "GRPA";
  }
}

export async function loadIamDatasetForCurrentActor(
  scopeCode: string,
): Promise<IamDataset | null> {
  if (!isAuthBackendConfigured()) return null;
  try {
    const actor = await getCurrentActor();
    if (!actor || actor.authSource !== "better-auth") {
      return null;
    }

    const activePath = isGroupScopeCode(scopeCode)
      ? "grpa"
      : `grpa.${scopeCode.trim().toLowerCase()}`;

    const permittedPath = actor.allowedPaths.some(
      (allowed) => activePath === allowed || activePath.startsWith(`${allowed}.`),
    )
      ? activePath
      : actor.allowedPaths[0];

    if (!permittedPath) return null;

    return await withDbContext(actor, permittedPath, async (tx) => {
      const [
        userRows,
        roleRows,
        groupRows,
        groupUserRows,
        assignmentRows,
        entityRows,
        departmentRows,
        positionRows,
      ] = await Promise.all([
        tx.select().from(users).orderBy(asc(users.firstName)),
        tx.select().from(roles).orderBy(asc(roles.name)),
        tx.select().from(groups).orderBy(asc(groups.name)),
        tx.select().from(groupUsers),
        tx.select().from(userRoleAssignments),
        tx.select().from(entities),
        tx.select().from(departments),
        tx.select().from(positions),
      ]);

      const entityById = new Map(entityRows.map((e) => [e.id, e]));
      const departmentById = new Map(departmentRows.map((d) => [d.id, d]));
      const positionById = new Map(positionRows.map((p) => [p.id, p]));
      const roleById = new Map(roleRows.map((r) => [r.id, r]));

      const primaryAssignmentByUser = new Map<
        string,
        (typeof assignmentRows)[number]
      >();
      for (const assignment of assignmentRows) {
        if (!primaryAssignmentByUser.has(assignment.userId)) {
          primaryAssignmentByUser.set(assignment.userId, assignment);
        }
      }

      const userNameById = new Map(
        userRows.map((u) => [u.id, `${u.firstName} ${u.lastName ?? ""}`.trim()]),
      );
      const membersByGroup = new Map<string, string[]>();
      for (const gu of groupUserRows) {
        const name = userNameById.get(gu.userId);
        if (!name) continue;
        const list = membersByGroup.get(gu.groupId) ?? [];
        list.push(name);
        membersByGroup.set(gu.groupId, list);
      }

      const iamUsers: IamUserRecord[] = userRows.map((u) => {
        const assignment = primaryAssignmentByUser.get(u.id);
        const role = assignment ? roleById.get(assignment.roleId) : undefined;
        const department = u.departmentId
          ? departmentById.get(u.departmentId)
          : undefined;
        const position = u.positionId ? positionById.get(u.positionId) : undefined;
        return {
          id: u.id,
          username: u.username,
          fullName: `${u.firstName} ${u.lastName ?? ""}`.trim(),
          email: u.email,
          employeeNumber: u.employeeNumber ?? "-",
          entityCode: toScopeEntityCode(entityById.get(u.entityId)?.code),
          departmentCode: department?.code ?? "-",
          positionName: position?.name ?? u.jobTitle ?? "-",
          roleSlug: role?.slug ?? "employee",
          scopeRecursive: assignment ? assignment.isRecursive : true,
          isActive: u.isActive,
          canLogin: u.canLogin,
        };
      });

      const iamRoles: IamRoleRecord[] = roleRows.map((r) => ({
        id: r.id,
        slug: r.slug,
        name: r.name,
        description: r.description ?? "",
        isSystem: r.isSystem,
        permissions: Array.isArray(r.permissions) ? r.permissions : [],
      }));

      const iamGroups: IamGroupRecord[] = groupRows.map((g) => ({
        id: g.id,
        name: g.name,
        entityCode: toScopeEntityCode(entityById.get(g.entityId)?.code),
        isRecursive: g.isRecursive,
        isRequester: g.isRequester,
        isAssignable: g.isAssignable,
        isApprover: g.isApprover,
        members: membersByGroup.get(g.id) ?? [],
      }));

      return { users: iamUsers, roles: iamRoles, groups: iamGroups };
    });
  } catch (error) {
    unstable_rethrow(error);
    return null;
  }
}
