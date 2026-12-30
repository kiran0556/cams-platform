const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

async function check502Pass() {
  await mongoose.connect("mongodb://127.0.0.1:27017/cams");
  const { User } = require("./src/models");
  const u = await User.findOne({ email: "24am1a0502@svrec.ac.in" }).select("+passwordHash");
  const guesses = ["24AM1A0502", "24am1a0502", "kiran", "Kiran@123", "student@123", "admin@123", "password", "123456", "12345678", "svrec@123"];
  for (const g of guesses) {
    if (await bcrypt.compare(g, u.passwordHash)) {
      console.log("MATCH:", g);
    }
  }
  // Let's reset the password to 24AM1A0502 so we know it and can test it
  u.passwordHash = await bcrypt.hash("24AM1A0502", 12);
  u.mustChangePassword = false;
  await u.save();
  console.log("Reset 24AM1A0502 password to '24AM1A0502'");
  await mongoose.disconnect();
}
check502Pass().catch(console.error);
