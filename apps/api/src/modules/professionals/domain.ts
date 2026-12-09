export function effectiveDisplayName(input: { professionalDisplayName: string | null; firstName: string; lastName: string | null }) {
  return input.professionalDisplayName ?? [input.firstName, input.lastName].filter(Boolean).join(" ");
}

export function professionallyEnabled(status: "ACTIVE" | "INACTIVE", employmentStatus: string) {
  return status === "ACTIVE" && employmentStatus === "ACTIVE";
}

export function sameProfessionalPresentation(
  current: { professionalDisplayName: string | null; bio: string | null; publicTitle: string | null; photoUrl?: string | null; workUrl?: string | null; workLabel?: string | null },
  next: { professionalDisplayName: string | null; bio: string | null; publicTitle: string | null; photoUrl?: string | null; workUrl?: string | null; workLabel?: string | null }
) {
  return current.professionalDisplayName === next.professionalDisplayName
    && current.bio === next.bio
    && current.publicTitle === next.publicTitle
    && (current.photoUrl ?? null) === (next.photoUrl ?? null)
    && (current.workUrl ?? null) === (next.workUrl ?? null)
    && (current.workLabel ?? null) === (next.workLabel ?? null);
}
