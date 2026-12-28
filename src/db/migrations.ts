// បញ្ជី migrations តាមលំដាប់ (មិនត្រូវកែ migration ដែលបាន deploy ហើយ - ត្រូវបន្ថែមថ្មីជំនួស)
export const MIGRATIONS: { id: string; sql: string }[] = [
  {
    id: "001_init",
    sql: `
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  username TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','accountant','manager','viewer')),
  active BOOLEAN NOT NULL DEFAULT TRUE,
  must_change_password BOOLEAN NOT NULL DEFAULT FALSE,
  failed_attempts INT NOT NULL DEFAULT 0,
  locked_until TIMESTAMPTZ,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  last_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  ip TEXT,
  user_agent TEXT
);
CREATE INDEX sessions_user_idx ON sessions(user_id);

CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE counters (
  key TEXT PRIMARY KEY,
  value BIGINT NOT NULL DEFAULT 0
);

CREATE TABLE projects (
  id SERIAL PRIMARY KEY,
  code TEXT UNIQUE,
  name TEXT NOT NULL UNIQUE,
  client_name TEXT,
  location TEXT,
  start_date DATE,
  end_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('planning','active','on_hold','completed','cancelled')),
  budget NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (budget >= 0),
  contract_value NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (contract_value >= 0),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE user_projects (
  user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  PRIMARY KEY (user_id, project_id)
);

CREATE TABLE categories (
  id SERIAL PRIMARY KEY,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  name TEXT NOT NULL,
  color TEXT NOT NULL DEFAULT '#64748b',
  sort INT NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  UNIQUE (type, name)
);

CREATE TABLE project_budgets (
  project_id INT NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  amount NUMERIC(18,2) NOT NULL DEFAULT 0 CHECK (amount >= 0),
  PRIMARY KEY (project_id, category_id)
);

CREATE TABLE accounts (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  type TEXT NOT NULL DEFAULT 'cash' CHECK (type IN ('cash','bank','wallet')),
  currency TEXT NOT NULL CHECK (currency IN ('USD','KHR')),
  opening_balance NUMERIC(18,2) NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE parties (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'other' CHECK (type IN ('client','supplier','worker','other')),
  phone TEXT,
  address TEXT,
  note TEXT,
  active BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE transactions (
  id SERIAL PRIMARY KEY,
  doc_no TEXT NOT NULL UNIQUE,
  tx_date DATE NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('income','expense')),
  project_id INT REFERENCES projects(id) ON DELETE RESTRICT,
  category_id INT NOT NULL REFERENCES categories(id) ON DELETE RESTRICT,
  account_id INT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  party_id INT REFERENCES parties(id) ON DELETE SET NULL,
  currency TEXT NOT NULL CHECK (currency IN ('USD','KHR')),
  amount NUMERIC(18,2) NOT NULL CHECK (amount > 0),
  rate NUMERIC(18,4) NOT NULL DEFAULT 4000 CHECK (rate > 0),
  amount_usd NUMERIC(18,2) NOT NULL,
  reference TEXT,
  description TEXT,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_by INT REFERENCES users(id) ON DELETE SET NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX tx_date_idx ON transactions(tx_date);
CREATE INDEX tx_project_idx ON transactions(project_id);
CREATE INDEX tx_category_idx ON transactions(category_id);
CREATE INDEX tx_account_idx ON transactions(account_id);
CREATE INDEX tx_party_idx ON transactions(party_id);

CREATE TABLE transfers (
  id SERIAL PRIMARY KEY,
  doc_no TEXT NOT NULL UNIQUE,
  tx_date DATE NOT NULL,
  from_account_id INT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  to_account_id INT NOT NULL REFERENCES accounts(id) ON DELETE RESTRICT,
  from_amount NUMERIC(18,2) NOT NULL CHECK (from_amount > 0),
  to_amount NUMERIC(18,2) NOT NULL CHECK (to_amount > 0),
  note TEXT,
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (from_account_id <> to_account_id)
);
CREATE INDEX transfers_date_idx ON transfers(tx_date);

CREATE TABLE exchange_rates (
  id SERIAL PRIMARY KEY,
  rate_date DATE NOT NULL UNIQUE,
  khr_per_usd NUMERIC(18,4) NOT NULL CHECK (khr_per_usd > 0),
  created_by INT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id BIGSERIAL PRIMARY KEY,
  at TIMESTAMPTZ NOT NULL DEFAULT now(),
  user_id INT,
  username TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  detail TEXT,
  ip TEXT
);
CREATE INDEX audit_at_idx ON audit_logs(at DESC);
`,
  },
  {
    id: "002_sender_receiver",
    sql: `
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS sender TEXT;
ALTER TABLE transactions ADD COLUMN IF NOT EXISTS receiver TEXT;
`,
  },
];
