export { ObjectStorageService, ObjectNotFoundError, supabaseAdmin } from "./objectStorage";
export type { ObjectAclPolicy, ObjectPermission } from "./objectAcl";
export { canAccessObject, getObjectAclPolicy, setObjectAclPolicy } from "./objectAcl";
export { registerObjectStorageRoutes } from "./routes";
