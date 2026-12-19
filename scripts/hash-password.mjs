import bcrypt from "bcryptjs";
const password = process.argv[2];
if (!password)
  throw new Error("Usage: node scripts/hash-password.mjs <password>");
console.log(await bcrypt.hash(password, 12));
