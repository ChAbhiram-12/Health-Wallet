-- Users table
CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    email TEXT UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    full_name TEXT,
    google_id TEXT UNIQUE, -- For Google OAuth users
    auth_provider TEXT DEFAULT 'local', -- 'local' or 'google'
    role TEXT DEFAULT 'owner' CHECK(role IN ('owner', 'viewer')),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Sessions table for JWT token management
CREATE TABLE IF NOT EXISTS sessions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    token TEXT UNIQUE NOT NULL,
    expires_at DATETIME NOT NULL,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Vitals table
CREATE TABLE IF NOT EXISTS vitals (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    vital_type TEXT NOT NULL CHECK(vital_type IN ('heart_rate', 'blood_pressure', 'temperature', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen')),
    value REAL NOT NULL,
    unit TEXT NOT NULL,
    systolic INTEGER, -- For blood pressure
    diastolic INTEGER, -- For blood pressure
    status TEXT DEFAULT 'normal' CHECK(status IN ('normal', 'warning', 'critical')),
    recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    notes TEXT,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Reports table
CREATE TABLE IF NOT EXISTS reports (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL,
    file_name TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER NOT NULL,
    file_type TEXT NOT NULL,
    report_type TEXT CHECK(report_type IN ('blood_test', 'imaging', 'cardiac', 'general')),
    vital_type TEXT CHECK(vital_type IN ('blood_pressure', 'heart_rate', 'glucose', 'cholesterol', 'hemoglobin', 'oxygen', 'other')),
    title TEXT,
    description TEXT,
    recorded_date DATE,
    extracted_text TEXT, -- Raw text extracted from PDF (if parsed)
    parsed BOOLEAN DEFAULT 0, -- Whether vitals were auto-parsed
    uploaded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON sessions(token);
CREATE INDEX IF NOT EXISTS idx_vitals_user_id ON vitals(user_id);
CREATE INDEX IF NOT EXISTS idx_vitals_recorded_at ON vitals(recorded_at);
CREATE INDEX IF NOT EXISTS idx_vitals_vital_type ON vitals(vital_type);
CREATE INDEX IF NOT EXISTS idx_reports_user_id ON reports(user_id);
CREATE INDEX IF NOT EXISTS idx_reports_uploaded_at ON reports(uploaded_at);
CREATE INDEX IF NOT EXISTS idx_reports_report_type ON reports(report_type);
CREATE INDEX IF NOT EXISTS idx_reports_vital_type ON reports(vital_type);

-- Backwards-compatible schema upgrades
-- Add Google auth fields to users if they don't exist
-- Backwards-compatible schema upgrades removed: SQLite does not support
-- `ALTER TABLE ... ADD COLUMN IF NOT EXISTS`. Fields are included
-- in the initial CREATE TABLE statements above.

