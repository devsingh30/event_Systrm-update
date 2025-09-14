const bcrypt = require('bcrypt');

const password = process.argv[2];  // password passed as argument
const saltRounds = 10;

if (!password) {
  console.error("❌ Usage: node scripts/hash_password.js <password>");
  process.exit(1);
}

bcrypt.hash(password, saltRounds, (err, hash) => {
  if (err) {
    console.error("Error:", err);
    process.exit(1);
  }
  console.log(`✅ Password: ${password}`);
  console.log(`🔑 Bcrypt Hash: ${hash}`);
});
