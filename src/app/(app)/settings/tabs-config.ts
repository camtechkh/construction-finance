import type { Permission } from "@/lib/permissions";

export const TABS: { href: string; label: string; perm: Permission }[] = [
  { href: "/settings/general", label: "ទូទៅ & ក្រុមហ៊ុន", perm: "settings.manage" },
  { href: "/settings/categories", label: "ក្រុមចំណូលចំណាយ", perm: "category.manage" },
  { href: "/settings/rates", label: "អត្រាប្តូរប្រាក់", perm: "rate.manage" },
  { href: "/settings/users", label: "អ្នកប្រើប្រាស់", perm: "user.manage" },
  { href: "/settings/roles", label: "តួនាទី & សិទ្ធិ", perm: "user.manage" },
  { href: "/settings/data", label: "ទិន្នន័យ & Backup", perm: "data.import" },
  { href: "/settings/audit", label: "កំណត់ត្រាសកម្មភាព", perm: "audit.view" },
];

