// Admin user management on the current store (T17): add or invite, change role,
// deactivate or reactivate. Pure helpers; the users page saves and writes the access log.

import { nanoid } from "nanoid";
import type { ManagedUser, Role } from "./types";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Plain-language problems with a new user; empty = OK. */
export function validateUser(u: { name: string; email: string }, existing: ManagedUser[], others: { email: string }[] = []): string[] {
  const out: string[] = [];
  if (u.name.trim().length < 2) out.push("Enter the person's name.");
  if (!EMAIL.test(u.email.trim())) out.push("Enter a valid email address.");
  const email = u.email.trim().toLowerCase();
  if ([...existing, ...others].some((x) => x.email.toLowerCase() === email)) out.push("Someone with this email is already in the list.");
  return out;
}

export function newUser(name: string, email: string, role: Role): ManagedUser {
  const at = new Date().toISOString();
  return { id: `u-${nanoid(8)}`, name: name.trim(), email: email.trim().toLowerCase(), role, active: true, invitedAt: at, updatedAt: at };
}

/** The admin's settings for an email at sign-in: a deactivated account is refused, a changed role applies. */
export function signInOverride(users: ManagedUser[], email: string): { blocked: boolean; role?: Role; name?: string } {
  const u = users.find((x) => x.email.toLowerCase() === email.trim().toLowerCase());
  if (!u) return { blocked: false };
  return { blocked: !u.active, role: u.role, name: u.name };
}
