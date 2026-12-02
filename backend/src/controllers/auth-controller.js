import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { User } from "../models/user-model.js";

// Kullanıcı yok ve parola yanlış durumlarında AYNI mesaj: hangi e-postaların
// kayıtlı olduğu dışarıdan öğrenilemesin
const GIRIS_HATASI = "Invalid email or password";

function hata(res, status, message) {
  return res.status(status).json({ error: { message } });
}

// POST /auth/register
export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body ?? {};

    if (!name || !email || !password) {
      return hata(res, 400, "name, email and password are required");
    }
    if (typeof name !== "string" || typeof email !== "string" || typeof password !== "string") {
      return hata(res, 400, "name, email and password must be text");
    }
    if (password.length < 6) {
      return hata(res, 400, "password must be at least 6 characters");
    }

    const varMi = await User.findOne({ email: email.trim().toLowerCase() });
    if (varMi) return hata(res, 409, "Email is already registered");

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({ name, email, passwordHash });
    res.status(201).json(user); // toJSON passwordHash'i siler
  } catch (err) {
    // Aynı anda iki kayıt gelirse unique index yakalar
    if (err.code === 11000) return hata(res, 409, "Email is already registered");
    if (err.name === "ValidationError") return hata(res, 400, err.message);
    next(err);
  }
}

// POST /auth/login
export async function login(req, res, next) {
  try {
    const { email, password } = req.body ?? {};
    if (typeof email !== "string" || typeof password !== "string") {
      return hata(res, 401, GIRIS_HATASI);
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });
    if (!user) return hata(res, 401, GIRIS_HATASI);

    const dogru = await bcrypt.compare(password, user.passwordHash);
    if (!dogru) return hata(res, 401, GIRIS_HATASI);

    // Token'a sadece kullanıcının _id'si (sub) konur; payload herkesçe okunabilir.
    // Süre gizli bir bilgi değil: .env'de JWT_EXPIRES_IN yoksa 1 saat kullanılır.
    // (Secret için böyle bir yedek YOK; o sadece process.env.JWT_SECRET'ten okunur.)
    const sure = process.env.JWT_EXPIRES_IN ? process.env.JWT_EXPIRES_IN : "1h";
    const token = jwt.sign({ sub: user._id.toString() }, process.env.JWT_SECRET, {
      expiresIn: sure,
    });
    res.json({ token, user });
  } catch (err) {
    next(err);
  }
}

// GET /auth/me  (önce auth middleware'i çalışır, req.user.id dolu gelir)
export async function me(req, res, next) {
  try {
    const user = await User.findById(req.user.id);
    if (!user) return hata(res, 401, "User no longer exists");
    res.json(user);
  } catch (err) {
    next(err);
  }
}
