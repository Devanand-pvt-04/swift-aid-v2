export const allowedPublicRoles = ["patient", "doctor"] as const;

export type PublicRole = (typeof allowedPublicRoles)[number];

export function isValidPublicRole(role: string): role is PublicRole {
  return allowedPublicRoles.includes(role as PublicRole);
}