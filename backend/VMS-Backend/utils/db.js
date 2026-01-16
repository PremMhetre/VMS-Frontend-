// db.js
import pkg from "pg";
const { Pool } = pkg;

export const db = new Pool({
  user: "neondb_owner",
  password: "npg_TEjWvUzsb1w0",
  host: "ep-lucky-pine-a4m7932k-pooler.us-east-1.aws.neon.tech",
  port: 5432,
  database: "neondb",
  ssl: {
    require: true,
    rejectUnauthorized: false,
  },
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

db.on("error", (err) => {
  console.error("Unexpected error on idle client", err);
});

db.connect()
  .then(() => console.log("✅ Connected to Neon database"))
  .catch((err) => {
    console.error("❌ PostgreSQL connection error:", err.message);
    process.exit(1);
  });