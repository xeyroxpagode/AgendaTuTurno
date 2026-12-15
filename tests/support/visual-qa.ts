type Profile = "OWNER" | "BARBER" | "RECEPTIONIST" | "CLIENT";

export function visualQaCredentials(profile: Profile) {
  const idKey = `ATU_QA_${profile}_${profile === "CLIENT" ? "PHONE" : "EMAIL"}`;
  const passwordKey = `ATU_QA_${profile}_PASSWORD`;
  const identifier = process.env[idKey];
  const password = process.env[passwordKey];
  if (!identifier || !password) throw new Error(`Provide ${idKey} and ${passwordKey} for the isolated visual QA fixture`);
  return { identifier, password };
}
