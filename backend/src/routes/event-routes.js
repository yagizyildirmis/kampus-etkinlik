import { Router } from "express";
import {
  createEvent,
  deleteEvent,
  getEventById,
  getEvents,
  getUpcomingEvents,
  updateEvent,
} from "../controllers/event-controller.js";
import { auth } from "../middleware/auth.js";

const router = Router();

// app.js "/events" önekini verdi; buradaki yollar onun devamı.
// Express yukarıdan aşağı dener: sabit "/upcoming" adresi "/:id"den ÖNCE olmalı,
// yoksa "upcoming" bir id sanılır ve 404 döner.

// Okuma serbest: token gerekmez
router.get("/", getEvents);
router.get("/upcoming", getUpcomingEvents);
router.get("/:id", getEventById);

// Yazma korumalı: önce auth middleware'i token'ı kontrol eder
router.post("/", auth, createEvent);
router.patch("/:id", auth, updateEvent);
router.delete("/:id", auth, deleteEvent);

export default router;
