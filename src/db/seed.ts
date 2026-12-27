import type { PoolClient } from "pg";
import bcrypt from "bcryptjs";

const EXPENSE_CATS: [string, string][] = [
  ["សម្ភារៈ", "#2563eb"],
  ["ពលកម្ម", "#16a34a"],
  ["គ្រឿងចក្រ", "#ea580c"],
  ["គ្រប់គ្រងគម្រោង", "#7c3aed"],
  ["ផ្សេងៗ", "#64748b"],
];
const INCOME_CATS: [string, string][] = [
  ["ប្រាក់កក់", "#0891b2"],
  ["បង់តាមដំណាក់កាល", "#059669"],
  ["ចំណូលផ្សេងៗ", "#65a30d"],
];

/** ដាក់ទិន្នន័យដំបូង (admin, ក្រុម, គណនី, អត្រា, គម្រោងគំរូ) តែពេលមិនទាន់មាន user */
export async function seedIfEmpty(c: PoolClient): Promise<void> {
  const { rows } = await c.query("SELECT count(*)::int AS n FROM users");
  if (rows[0].n > 0) return;

  await c.query("BEGIN");
  try {
    const username = (process.env.ADMIN_USERNAME || "admin").trim().toLowerCase();
    const password = process.env.ADMIN_PASSWORD || "admin123";
    const name = process.env.ADMIN_NAME || "អ្នកគ្រប់គ្រងប្រព័ន្ធ";
    const hash = await bcrypt.hash(password, 10);
    const adminRes = await c.query(
      "INSERT INTO users (username, name, password_hash, role, must_change_password) VALUES ($1,$2,$3,'admin',$4) RETURNING id",
      [username, name, hash, password === "admin123"]
    );
    const adminId: number = adminRes.rows[0].id;

    let i = 0;
    for (const [n, color] of EXPENSE_CATS)
      await c.query("INSERT INTO categories (type,name,color,sort) VALUES ('expense',$1,$2,$3)", [n, color, i++]);
    for (const [n, color] of INCOME_CATS)
      await c.query("INSERT INTO categories (type,name,color,sort) VALUES ('income',$1,$2,$3)", [n, color, i++]);

    await c.query(
      "INSERT INTO accounts (name,type,currency) VALUES ('សាច់ប្រាក់ (USD)','cash','USD'),('សាច់ប្រាក់ (៛)','cash','KHR'),('ធនាគារ ABA (USD)','bank','USD')"
    );
    await c.query("INSERT INTO exchange_rates (rate_date, khr_per_usd, created_by) VALUES (CURRENT_DATE, 4100, $1)", [adminId]);

    const settings: [string, string][] = [
      ["company_name", "ក្រុមហ៊ុនសំណង់របស់ខ្ញុំ"],
      ["company_address", ""],
      ["company_phone", ""],
      ["company_email", ""],
      ["company_logo", ""],
      ["report_footer", "របាយការណ៍បង្កើតដោយប្រព័ន្ធគ្រប់គ្រងចំណូលចំណាយគម្រោងសាងសង់"],
      ["lock_date", ""],
    ];
    for (const [k, v] of settings) await c.query("INSERT INTO settings (key,value) VALUES ($1,$2)", [k, v]);

    if ((process.env.SEED_SAMPLE_DATA || "true").toLowerCase() !== "false") {
      const p1 = (await c.query("INSERT INTO projects (code,name,status) VALUES ('P-001','ផ្ទះទួលពង្រ១','active') RETURNING id")).rows[0].id;
      const p2 = (
        await c.query("INSERT INTO projects (code,name,status) VALUES ('P-002','ផ្ទះល្វែងស្ទឹងមានជ័យ','active') RETURNING id")
      ).rows[0].id;
      const cat = async (type: string, name: string) =>
        (await c.query("SELECT id FROM categories WHERE type=$1 AND name=$2", [type, name])).rows[0].id as number;
      const acc = (await c.query("SELECT id FROM accounts WHERE name='សាច់ប្រាក់ (USD)'")).rows[0].id as number;
      const sample: [string, number, string, string, number, string][] = [
        // date, project, type, category, amount, note
        ["2026-12-21", p2, "expense", "ផ្សេងៗ", 50, "ថ្លៃគូសប្លង់ស្ថាបត្យកម្ម"],
        ["2026-12-24", p2, "expense", "ផ្សេងៗ", 60, "កក់លុយថ្លៃគូសប្លង់គ្រឿងបង្គុំបេតុង"],
        ["2026-12-25", p1, "expense", "សម្ភារៈ", 300, "ទិញដែក"],
        ["2026-12-25", p1, "income", "បង់តាមដំណាក់កាល", 2000, ""],
        ["2026-12-25", p2, "income", "បង់តាមដំណាក់កាល", 5000, ""],
      ];
      let ex = 0,
        inc = 0;
      for (const [date, proj, type, catName, amount, note] of sample) {
        const no = type === "income" ? `IN-${String(++inc).padStart(6, "0")}` : `EX-${String(++ex).padStart(6, "0")}`;
        await c.query(
          `INSERT INTO transactions (doc_no,tx_date,type,project_id,category_id,account_id,currency,amount,rate,amount_usd,description,created_by)
           VALUES ($1,$2,$3,$4,$5,$6,'USD',$7,4100,$7,$8,$9)`,
          [no, date, type, proj, await cat(type, catName), acc, amount, note || null, adminId]
        );
      }
      await c.query("INSERT INTO counters (key,value) VALUES ('IN',$1),('EX',$2)", [inc, ex]);
    }
    await c.query(
      "INSERT INTO audit_logs (user_id, username, action, entity, detail) VALUES ($1,$2,'setup','system','ដំឡើងប្រព័ន្ធលើកដំបូង')",
      [adminId, username]
    );
    await c.query("COMMIT");
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  }
}
