// Kullanım: npm run seed
// Etkinlikleri ve kullanıcıları temizler, bir "seed kullanıcısı" oluşturur,
// 6 başlangıç etkinliğini bu kullanıcının sahipliğinde yazar.
// Her çalıştırmada sonuç aynıdır: 1 kullanıcı, 6 etkinlik.
import "dotenv/config";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { connectDatabase } from "./config/database.js";
import { Event } from "./models/event-model.js";
import { User } from "./models/user-model.js";
import { seedEvents } from "./data/seed-events.js";

try {
  await connectDatabase();
  await Event.deleteMany({});
  await User.deleteMany({});

  // Seed kullanıcısının parolasını kimsenin bilmesi gerekmiyor: rastgele, sadece hash'i saklanır
  const parola = crypto.randomBytes(24).toString("hex");
  const seedUser = await User.create({
    name: "Seed Kullanıcısı",
    email: "seed@kampus.local",
    passwordHash: await bcrypt.hash(parola, 10),
  });

  const created = await Event.insertMany(
    seedEvents.map((e) => ({ ...e, owner: seedUser._id }))
  );
  console.log(`${created.length} etkinlik eklendi (sahibi: ${seedUser.email})`);
} catch (err) {
  console.error(`Seed başarısız: ${err.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
