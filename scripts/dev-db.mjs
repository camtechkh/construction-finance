// Postgres សម្រាប់សាកល្បងលើកុំព្យូទ័រ (មិនបាច់ដំឡើង Postgres): npm run dev:db
// បន្ទាប់មកកំណត់ DATABASE_URL=postgres://postgres:postgres@127.0.0.1:54329/postgres ក្នុង .env.local
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
const db = await PGlite.create("./.pglite-data");
const server = new PGLiteSocketServer({ db, port: 54329, host: "127.0.0.1" });
await server.start();
console.log("✅ Local Postgres: postgres://postgres:postgres@127.0.0.1:54329/postgres");
