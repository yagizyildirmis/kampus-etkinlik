import jwt from "jsonwebtoken";
import mongoose from "mongoose";

function yetkisiz(res, message) {
  return res.status(401).json({ error: { message } });
}

// Korumalı rotalardan önce çalışır: "Bu isteği gönderen kim?"
// Beklenen başlık: Authorization: Bearer <token>
export function auth(req, res, next) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith("Bearer ")) {
    return yetkisiz(res, "Authorization header must be: Bearer <token>");
  }

  const token = header.slice("Bearer ".length).trim();
  try {
    // decode değil verify: imza, secret ve süre kontrol edilir.
    // Bozuk, başka secret'la imzalanmış ya da süresi dolmuş token hata fırlatır.
    const payload = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ["HS256"] });
    // sub bir kullanıcı _id'si olmalı; değilse token bizim ürettiğimiz biçimde değildir
    if (!payload.sub || !mongoose.isValidObjectId(payload.sub)) {
      return yetkisiz(res, "Invalid token");
    }
    req.user = { id: payload.sub };
    next();
  } catch {
    return yetkisiz(res, "Invalid or expired token");
  }
}
