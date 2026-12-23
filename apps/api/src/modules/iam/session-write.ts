type SessionActivity = {
  active_role_assignment_id: string | null;
  expires_epoch: number;
  idle_seconds: number;
};

export function needsSessionWrite(row: SessionActivity, roleId: string, tokenExpiry?: number) {
  return row.active_role_assignment_id !== roleId || tokenExpiry === undefined ||
    !(row.expires_epoch >= tokenExpiry && row.idle_seconds >= 0 && row.idle_seconds < 30);
}
