export const PERMISSIONS = {
  "dashboard.view": "មើលផ្ទាំងគ្រប់គ្រង",
  "project.view": "មើលគម្រោង",
  "project.manage": "បង្កើត/កែ/លុបគម្រោង និងថវិកា",
  "tx.view": "មើលប្រតិបត្តិការ",
  "tx.create": "បន្ថែមប្រតិបត្តិការ",
  "tx.edit": "កែប្រតិបត្តិការ (របស់ខ្លួនឯង)",
  "tx.edit_all": "កែប្រតិបត្តិការរបស់អ្នកដទៃ",
  "tx.delete": "លុបប្រតិបត្តិការ",
  "transfer.view": "មើលការផ្ទេរលុយ",
  "transfer.manage": "ផ្ទេរលុយរវាងគណនី",
  "account.view": "មើលសមតុល្យគណនីលុយ",
  "account.manage": "គ្រប់គ្រងគណនីលុយ",
  "category.manage": "គ្រប់គ្រងក្រុមចំណូលចំណាយ",
  "party.view": "មើលអតិថិជន/អ្នកផ្គត់ផ្គង់",
  "party.manage": "គ្រប់គ្រងអតិថិជន/អ្នកផ្គត់ផ្គង់",
  "report.view": "មើលរបាយការណ៍",
  "report.export": "ទាញយក/បោះពុម្ពរបាយការណ៍",
  "rate.manage": "កំណត់អត្រាប្តូរប្រាក់",
  "data.import": "នាំចូលទិន្នន័យពី Excel",
  "data.backup": "ទាញយកទិន្នន័យបម្រុង (Backup)",
  "audit.view": "មើលកំណត់ហេតុប្រព័ន្ធ",
  "user.manage": "គ្រប់គ្រងអ្នកប្រើប្រាស់",
  "settings.manage": "ការកំណត់ប្រព័ន្ធ",
} as const;

export type Permission = keyof typeof PERMISSIONS;
export type Role = "admin" | "accountant" | "manager" | "viewer";

const ALL = Object.keys(PERMISSIONS) as Permission[];

export const ROLES: Record<Role, { label: string; description: string; allProjects: boolean; perms: Permission[] }> = {
  admin: {
    label: "អ្នកគ្រប់គ្រងប្រព័ន្ធ",
    description: "សិទ្ធិពេញលេញ រួមទាំងអ្នកប្រើប្រាស់ និងការកំណត់ប្រព័ន្ធ។ ឃើញគ្រប់គម្រោង។",
    allProjects: true,
    perms: ALL,
  },
  accountant: {
    label: "គណនេយ្យករ",
    description: "គ្រប់គ្រងប្រតិបត្តិការ គណនីលុយ ការផ្ទេរ របាយការណ៍ និងគម្រោង។ ឃើញគ្រប់គម្រោង។ មិនអាចគ្រប់គ្រងអ្នកប្រើប្រាស់។",
    allProjects: true,
    perms: [
      "dashboard.view",
      "project.view",
      "project.manage",
      "tx.view",
      "tx.create",
      "tx.edit",
      "tx.edit_all",
      "tx.delete",
      "transfer.view",
      "transfer.manage",
      "account.view",
      "account.manage",
      "category.manage",
      "party.view",
      "party.manage",
      "report.view",
      "report.export",
      "rate.manage",
      "data.import",
      "audit.view",
    ],
  },
  manager: {
    label: "អ្នកគ្រប់គ្រងគម្រោង",
    description: "បន្ថែម/កែប្រតិបត្តិការរបស់ខ្លួនឯង និងមើលរបាយការណ៍ តែលើគម្រោងដែលបានចាត់តាំងប៉ុណ្ណោះ។",
    allProjects: false,
    perms: ["dashboard.view", "project.view", "tx.view", "tx.create", "tx.edit", "party.view", "party.manage", "report.view", "report.export"],
  },
  viewer: {
    label: "អ្នកមើលតែប៉ុណ្ណោះ",
    description: "មើលផ្ទាំងគ្រប់គ្រង ប្រតិបត្តិការ និងរបាយការណ៍ លើគម្រោងដែលបានចាត់តាំង។ មិនអាចកែប្រែអ្វីទាំងអស់។",
    allProjects: false,
    perms: ["dashboard.view", "project.view", "tx.view", "party.view", "report.view"],
  },
};

export const ROLE_KEYS = Object.keys(ROLES) as Role[];

export function roleCan(role: Role, perm: Permission): boolean {
  return ROLES[role]?.perms.includes(perm) ?? false;
}
