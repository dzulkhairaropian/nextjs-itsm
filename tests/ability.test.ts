import { ForbiddenError as CaslForbiddenError } from "@casl/ability";
import { describe, expect, it } from "vitest";

import {
  assertPermission,
  buildAbility,
  canPermission,
  parsePermissionKey,
} from "@/core/auth/ability";
import { INITIAL_IAM_DATASET } from "@/modules/iam/mock-iam";

describe("CASL RBAC ability builder", () => {
  it("parses valid module:action permission keys and ignores malformed keys", () => {
    expect(parsePermissionKey("licenses:view_keys")).toEqual({
      subject: "licenses",
      action: "view_keys",
    });
    expect(parsePermissionKey("invalid:action")).toBeNull();
    expect(parsePermissionKey("malformed")).toBeNull();
  });

  it("enforces role permissions from IAM dataset accurately", () => {
    const techRole = INITIAL_IAM_DATASET.roles.find(
      (r) => r.slug === "it_technician",
    )!;
    const empRole = INITIAL_IAM_DATASET.roles.find(
      (r) => r.slug === "employee",
    )!;
    const adminRole = INITIAL_IAM_DATASET.roles.find(
      (r) => r.slug === "super_admin",
    )!;

    const techAbility = buildAbility(techRole.permissions);
    const empAbility = buildAbility(empRole.permissions);
    const adminAbility = buildAbility(adminRole.permissions);

    expect(canPermission(techAbility, "assets:checkout")).toBe(true);
    expect(canPermission(techAbility, "licenses:read")).toBe(true);
    expect(canPermission(techAbility, "licenses:view_keys")).toBe(false);
    expect(canPermission(techAbility, "iam:manage")).toBe(false);

    expect(canPermission(empAbility, "portal:read")).toBe(true);
    expect(canPermission(empAbility, "bast:sign_own")).toBe(true);
    expect(canPermission(empAbility, "assets:write")).toBe(false);

    const dynamicStaffAbility = buildAbility([
      "assets:read",
      "bast:issue",
      "tickets:manage",
    ]);
    expect(canPermission(dynamicStaffAbility, "bast:issue")).toBe(true);
    expect(canPermission(dynamicStaffAbility, "tickets:manage")).toBe(true);
    expect(canPermission(dynamicStaffAbility, "iam:manage")).toBe(false);

    const dynamicEmpAbility = buildAbility([
      "portal:read",
      "bast:sign_own",
      "tickets:create_own",
    ]);
    expect(canPermission(dynamicEmpAbility, "tickets:create_own")).toBe(true);
    expect(canPermission(dynamicEmpAbility, "tickets:manage")).toBe(false);

    expect(canPermission(adminAbility, "licenses:view_keys")).toBe(true);
    expect(canPermission(adminAbility, "iam:manage")).toBe(true);
  });

  it("enforces entity-scoped access and throws ForbiddenError on out-of-scope entities", () => {
    const ability = buildAbility(["assets:write", "licenses:view_keys"], {
      allowedEntityCodes: ["DB"],
    });

    expect(canPermission(ability, "assets:write", "DB")).toBe(true);
    expect(canPermission(ability, "assets:write", "ABC")).toBe(false);

    expect(() => assertPermission(ability, "assets:write", "DB")).not.toThrow();
    expect(() => assertPermission(ability, "assets:write", "ABC")).toThrow(
      CaslForbiddenError,
    );
  });
});
