// scripts/seed-admin.mjs
import mysql from "mysql2/promise";
import bcrypt from "bcryptjs";
import "dotenv/config"; // pastikan sudah install dotenv & ada file .env.local / .env

const admins = [
  { nama_lengkap: "Admin 1", username: "admin1", password: "admin1" },
  { nama_lengkap: "Admin 2", username: "admin2", password: "admin3" },
  { nama_lengkap: "Admin 3", username: "admin3", password: "admin3" },
];

async function main() {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
  });

  try {
    for (const admin of admins) {
      const passwordHash = await bcrypt.hash(admin.password, 10);

      await connection.execute(
        `INSERT INTO admin (username, password_hash, nama_lengkap)
         VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE
           password_hash = VALUES(password_hash),
           nama_lengkap = VALUES(nama_lengkap)`,
        [admin.username, passwordHash, admin.nama_lengkap]
      );

      console.log(`Seeded: ${admin.username} (${admin.nama_lengkap})`);
    }
    console.log("Selesai seeding 3 akun admin!");
  } finally {
    await connection.end();
  }
}

main().catch((err) => {
  console.error("Gagal seeding:", err);
  process.exit(1);
});