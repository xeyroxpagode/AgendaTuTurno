import { it, expect } from "vitest";
import { needsSessionWrite } from "../../../apps/api/src/modules/iam/session-write";

it("coalesces only recent activity on the same role and expiry", () => {
  const row = { active_role_assignment_id: "a", expires_epoch: 500, idle_seconds: 2 };
  expect(needsSessionWrite(row, "a", 500)).toBe(false);
  expect(needsSessionWrite(row, "b", 500)).toBe(true);
  expect(needsSessionWrite(row, "a", 501)).toBe(true);
  expect(needsSessionWrite(row, "a")).toBe(true);
  expect(needsSessionWrite({ ...row, idle_seconds: 30 }, "a", 500)).toBe(true);
  expect(needsSessionWrite({ ...row, idle_seconds: -1 }, "a", 500)).toBe(true);
});
