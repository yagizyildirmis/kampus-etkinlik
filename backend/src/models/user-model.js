import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    // unique: aynı e-postayla ikinci kayıt olmaz
    // lowercase + trim: "Ayse@X.com " ile "ayse@x.com" aynı sayılır
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    // Düz parola asla saklanmaz; sadece bcrypt hash'i
    passwordHash: { type: String, required: true },
  },
  {
    timestamps: true,
    toJSON: {
      // res.json(user) her yerde bu çeviriden geçer: hash ve __v hiçbir yanıta sızmaz
      transform(doc, ret) {
        delete ret.passwordHash;
        delete ret.__v;
        return ret;
      },
    },
  }
);

export const User = mongoose.model("User", userSchema);
