// This file is kept for compatibility. ACL is handled via Supabase Storage policies.
export type ObjectAclPolicy = { visibility: "public" | "private" };
export type ObjectPermission = "read" | "write";
export const ObjectPermission = { READ: "read" as ObjectPermission, WRITE: "write" as ObjectPermission };
export async function getObjectAclPolicy(_file: any): Promise<ObjectAclPolicy | null> { return null; }
export async function setObjectAclPolicy(_file: any, _policy: ObjectAclPolicy): Promise<void> {}
export async function canAccessObject(_opts: any): Promise<boolean> { return true; }
