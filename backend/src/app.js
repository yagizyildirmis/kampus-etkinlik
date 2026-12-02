import express from "express";
import cors from "cors";
import eventRoutes from "./routes/event-routes.js";
import authRoutes from "./routes/auth-routes.js";

const app = express();

// Middleware: her istek route'a gelmeden önce buradan geçer
app.use(cors());
app.use(express.json()); // body -> req.body

// Sunucu ayakta mı?
app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    time: new Date().toISOString(),
    student: "2416501007",
  });
});

app.use("/auth", authRoutes);
app.use("/events", eventRoutes);

// Hiçbir route eşleşmezse
app.use((req, res) => {
  res.status(404).json({ error: { message: "Route not found" } });
});

// Hata yakalayıcı: 4 parametre olduğu için Express bunu hata middleware'i sayar.
// next(err) ile gelen beklenmeyen hatalar buraya düşer; sunucu çökmez.
app.use((err, req, res, next) => {
  // Bozuk JSON gövdesi gibi istemci hataları 400 olarak kalsın
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({ error: { message: "Invalid JSON body" } });
  }
  console.error(err.message);
  res.status(500).json({ error: { message: "Server error" } });
});

export default app;
