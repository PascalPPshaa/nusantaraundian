// import mysql from "mysql2/promise";
// const g = globalThis as unknown as { pool?: mysql.Pool };
// export const db =
//   g.pool ??
//   mysql.createPool({
//     host: process.env.DB_HOST,
//     port: Number(process.env.DB_PORT || 3306),
//     user: process.env.DB_USER,
//     password: process.env.DB_PASSWORD,
//     database: process.env.DB_NAME,
//     waitForConnections: true,
//     connectionLimit: 5,
//     ssl: process.env.DB_SSL === "true" ? {} : undefined,
//   });
// if (process.env.NODE_ENV !== "production") g.pool = db;

import mysql from "mysql2/promise";

const caCert = process.env.DB_SSL_CA?.replace(/\\n/g, "\n");

export const db = mysql.createPool({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 12112),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME || "defaultdb",
  waitForConnections: true,
  connectionLimit: 5,
  ssl: caCert
    ? { ca: caCert, rejectUnauthorized: true }
    : { rejectUnauthorized: true },
});
