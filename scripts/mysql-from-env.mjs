import mysql from "mysql2/promise";

export function requireDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    console.error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");
    process.exit(1);
  }
  return url;
}

export function createMysqlPool() {
  return mysql.createPool(requireDatabaseUrl());
}

export function explainConnectionError(err) {
  if (err?.code === "ECONNREFUSED") {
    console.error(
      "\nCould not reach MySQL. Start your database (e.g. Docker Compose) and confirm DATABASE_URL in .env.local matches.\n" +
        "Example local: mysql://app:app@localhost:3306/app\n",
    );
  }
}