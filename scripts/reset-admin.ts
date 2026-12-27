// ប្រើពេលភ្លេចពាក្យសម្ងាត់ admin:  ADMIN_USERNAME=admin NEW_PASSWORD=xxxx npm run db:reset-admin
import bcrypt from "bcryptjs";
import { getPool } from "../src/db/pool";

async function main() {
  const username = (process.env.ADMIN_USERNAME || "admin").toLowerCase();
  const pw = process.env.NEW_PASSWORD;
  if (!pw || pw.length < 6) throw new Error("សូមកំណត់ NEW_PASSWORD (យ៉ាងតិច ៦ តួអក្សរ)");
  const pool = getPool();
  const r = await pool.query(
    "UPDATE users SET password_hash=$1, active=TRUE, failed_attempts=0, locked_until=NULL, must_change_password=FALSE WHERE username=$2 RETURNING id",
    [await bcrypt.hash(pw, 10), username]
  );
  console.log(r.rowCount ? `✅ បានកំណត់ពាក្យសម្ងាត់ថ្មីសម្រាប់ ${username}` : `❌ រកមិនឃើញ user ${username}`);
  await pool.end();
}
main().catch((e) => {
  console.error(e.message || e);
  process.exit(1);
});
