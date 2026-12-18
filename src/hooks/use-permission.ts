import { can, type Permission } from "@/auth/permissions";
import { useAppStore } from "@/store/app-store";

export function usePermission(permission: Permission): boolean {
  return useAppStore((s) => can(s.role, permission));
}
