# Kampüs Etkinlikleri API (backend)

Node.js + Express + Mongoose ile yazılmış REST API. Etkinlikler MongoDB'de (Atlas veya yerel) tutulur; POST ile eklenenler sunucu yeniden başlayınca kaybolmaz (Sprint 8). Sprint 9 ile tam CRUD (PATCH, DELETE), arama ve yaklaşan etkinlikler eklendi. Sprint 10 ile kayıt, giriş ve JWT geldi: etkinlik oluşturmak, değiştirmek ve silmek token ister; bir etkinliği yalnızca sahibi değiştirebilir.

Öğrenci: Yağız Yıldırmış · 2416501007

## Çalıştırma

```bash
cd backend
npm install
cp .env.example .env   # Windows: copy .env.example .env  → MONGODB_URI ve JWT_SECRET'i doldur
npm run seed           # etkinlik ve kullanıcıları temizler, seed kullanıcısı + 6 etkinlik yazar
npm run dev            # node --watch: dosya değişince yeniden başlar
```

Sunucu açılırken konsolda `MongoDB bağlandı (Atlas): ...mongodb.net/kampus` ya da `MongoDB bağlandı (yerel): 127.0.0.1/kampus` görünür. Bağlantı adresinin kendisi (şifre içerdiği için) hiçbir zaman yazdırılmaz.

Sunucu `http://localhost:3000` adresinde açılır. Kontrol: `http://localhost:3000/health`

| Komut | Ne yapar |
|---|---|
| `npm run dev` | Geliştirme: `node --watch src/server.js` |
| `npm start` | `node src/server.js` |
| `npm run seed` | Etkinlikleri ve kullanıcıları siler, rastgele parolalı (hash'li) bir seed kullanıcısı oluşturur, 6 etkinliği onun sahipliğinde yazar. Her çalıştırmada sonuç aynı |

## Ortam değişkenleri

| Değişken | Örnek | Açıklama |
|---|---|---|
| `PORT` | `3000` | Sunucunun dinlediği port |
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/kampus` | Veritabanı adresi. Sonundaki `/kampus` veritabanı adıdır. |
| `JWT_SECRET` | uzun rastgele değer | Token'ları imzalayan gizli anahtar. Yoksa sunucu açılmaz; kodda yedek değer yoktur. Üretmek için: `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
| `JWT_EXPIRES_IN` | `1h` | Token'ın geçerlilik süresi; süresi dolan token 401 alır |

`.env` GitHub'a gitmez; repoda sadece yer tutucu değerli `.env.example` bulunur. Gerçek Atlas adresi, şifresi ve `JWT_SECRET` koda, README'ye veya Postman koleksiyonuna yazılmaz.

## Klasör yapısı

```
backend/
  src/
    app.js                           Express uygulaması, middleware, route'lar, hata yakalayıcı
    server.js                        .env'i okur, JWT_SECRET yoksa durur, önce veritabanına bağlanır, sonra portu dinler
    config/database.js               mongoose.connect(process.env.MONGODB_URI)
    models/event-model.js            Event schema'sı ve modeli (koleksiyon: events, owner alanı)
    models/user-model.js             User schema'sı (name, email, passwordHash); toJSON hash'i gizler
    middleware/auth.js               Authorization: Bearer <token> → jwt.verify → req.user.id
    controllers/auth-controller.js   register / login / me
    routes/auth-routes.js            /auth/register, /auth/login, /auth/me
    utils/date.js                    "GG-AA-YYYY" ↔ Date dönüşümü, bugünün başı
    data/seed-events.js              Seed için 6 başlangıç etkinliği (2'si geçmiş tarihli)
    seed.js                          npm run seed
    routes/event-routes.js           Hangi adres hangi fonksiyona gider
    controllers/event-controller.js  Event.find / findById / create; PATCH ve DELETE'te sahiplik kontrolü
  requests/kampus-api.json           Postman koleksiyonu (31 istek, 63 test)
  requests/run-results.json          Hocanın Sprint 9 koleksiyonunun çalıştırma sonucu (Sprint 9)
  .env.example
  package.json
```

## Event schema'sı

| Alan | Tür | Kural |
|---|---|---|
| `title` | String | zorunlu, trim, 3–100 karakter |
| `category` | String | zorunlu, `Seminer` · `Atölye` · `Söyleşi` · `Yarışma` |
| `capacity` | Number | en az 0, varsayılan 0 |
| `date` | Date | zorunlu; API'de `"GG-AA-YYYY"` (`"15-10-2026"`), veritabanında gerçek Date. Biçim yanlışsa ya da gün takvimde yoksa (`31-02-2026`) → 400 |
| `time` | String | varsayılan `""` |
| `location` | String | trim, varsayılan `""` |
| `description` | String | trim, en fazla 500 karakter, varsayılan `""` |
| `owner` | ObjectId (`ref: "User"`) | zorunlu; body'den değil, token'daki kullanıcıdan gelir. PATCH ile değiştirilemez |

**User schema'sı:** `name` (zorunlu, trim), `email` (zorunlu, `unique`, `lowercase`, `trim`), `passwordHash` (zorunlu, bcrypt hash'i; düz parola hiç saklanmaz), `timestamps`. `toJSON` dönüşümü `passwordHash` ve `__v`'yi siler, bu yüzden hiçbir yanıtta görünmez.

`timestamps: true` sayesinde her kayda `createdAt` ve `updatedAt` eklenir. Kimlik olarak MongoDB'nin `_id` alanı kullanılır.

Tarih neden metin değil? `"05-11-2026"` metin olarak `"15-10-2026"`dan küçüktür; Kasım Ekim'den önce sıralanırdı. Date olarak tutulunca sıralama ve `$gte` takvime göre çalışır; `toJSON: { getters: true }` sayesinde yanıtta yine `"15-10-2026"` görünür.

## REST sözleşmesi

| Method | Endpoint | Amaç | Başarılı | Hata | Durum |
|---|---|---|---|---|---|
| GET | `/health` | Sunucu ayakta mı | 200 | — | çalışıyor |
| POST | `/auth/register` | Kayıt: `{ name, email, password }` → `{ _id, name, email }` | 201 | 400, 409 | çalışıyor |
| POST | `/auth/login` | Giriş: `{ email, password }` → `{ token, user }` | 200 | 401 | çalışıyor |
| GET | `/auth/me` | Token sahibini döndürür (🔒) | 200 | 401 | çalışıyor |
| GET | `/events` | Listeyi getir, tarihe göre sıralı. `?search=atölye` başlıkta arar (büyük/küçük harf fark etmez), `?category=Atölye` filtreler; ikisi birlikte de olur | 200 | — | çalışıyor |
| GET | `/events/upcoming` | Bugün ve sonrası, en yakın tarih önce | 200 | — | çalışıyor |
| GET | `/events/:id` | Tek etkinlik (`_id` ile) | 200 | 404 | çalışıyor |
| POST | `/events` | Yeni etkinlik; `owner` token'dan (🔒) | 201 | 400, 401 | çalışıyor |
| PATCH | `/events/:id` | Sadece gönderilen alanları güncelle, güncel kaydı döndür (🔒, yalnızca sahibi) | 200 | 400, 401, 403, 404 | çalışıyor |
| DELETE | `/events/:id` | Sil, gövde yok (🔒, yalnızca sahibi) | 204 | 401, 403, 404 | çalışıyor |

🔒 = `Authorization: Bearer <token>` başlığı gerekir. GET istekleri token istemez.

**Status code'lar:** 200 tamam · 201 oluşturuldu · 204 içerik yok · 400 eksik/yanlış veri · 401 token yok/bozuk/süresi dolmuş ya da giriş bilgisi yanlış · 403 başkasının etkinliği · 404 bulunamadı · 409 e-posta zaten kayıtlı · 500 beklenmeyen sunucu hatası

**Kimlik ve yetki:**
- Parola `bcryptjs` ile hash'lenir (maliyet 10); girişte `bcrypt.compare` ile karşılaştırılır.
- Register: eksik alan → 400, parola 6 karakterden kısa → 400, aynı e-posta → 409.
- Login: kullanıcı yoksa da parola yanlışsa da **aynı** 401 mesajı (`Invalid email or password`); böylece hangi e-postaların kayıtlı olduğu öğrenilemez.
- Token `jwt.sign({ sub: _id }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN })` ile üretilir. Middleware `decode` değil `verify` kullanır: başlık yoksa, `Bearer ` ile başlamıyorsa, token bozuksa, başka secret'la imzalanmışsa ya da süresi dolmuşsa → 401.
- PATCH/DELETE sırası: etkinliği bul → yoksa 404 → `owner`, `req.user.id`'ye eşit değilse 403 → değiştir/sil. `owner` bir ObjectId olduğu için `equals` ile karşılaştırılır.

- Biçimi geçersiz id (`/events/yok`, `/events/111111`) `isValidObjectId` ile yakalanır → **404** (500 değil).
- Schema kuralına uymayan POST/PATCH (`ValidationError`) ya da yanlış tür/tarih (`CastError`) → **400**. PATCH kaydı `save()` ile yazdığı için schema kuralları güncellemede de çalışır.
- PATCH'te boş gövde → **400** `Body is empty`; `_id`, `createdAt`, `updatedAt`, `__v`, `owner` değiştirilemez → **400**.
- `/upcoming` route'u `/:id`den önce tanımlıdır; yoksa "upcoming" bir id sanılıp 404 dönerdi.
- `?search=` içindeki `( * ?` gibi işaretler regex'e konmadan önce kaçırılır; arama 500 vermez.
- Beklenmeyen hatalar `app.js`'teki hata middleware'ine gider → **500** `Server error`; sunucu çökmez.

**Bütün hatalar aynı biçimde:**

```json
{ "error": { "message": "Event not found" } }
```

**POST /events** örnek gövde:

```json
{
  "title": "Git ve GitHub Atölyesi",
  "category": "Atölye",
  "capacity": 30,
  "date": "03-12-2026",
  "time": "14:00",
  "location": "Bilgisayar Laboratuvarı 2",
  "description": "Commit, branch ve pull request ile ilk adımlar."
}
```

## Postman ile test

`requests/kampus-api.json` dosyasını Postman'de **Import** ile açın, sonra `npm run seed` ve `npm run dev`. Koleksiyona sağ tık → **Run collection** → **Run** ile 31 istek sırayla çalışır (63 test). Ya da backend açıkken terminalde:

```bash
newman run requests/kampus-api.json
```

Hiçbir değeri elle girmeye gerek yok:
- 5. istek (Kayıt A) her çalıştırmada yeni e-postalar üretir (`emailA`, `emailB`); koleksiyon tekrar tekrar çalıştırılabilir.
- Giriş istekleri token'ı `tokenA` / `tokenB` collection değişkenlerine kaydeder; korumalı istekler **Authorization → Bearer Token** sekmesinde bu değişkeni kullanır.
- A'nın oluşturduğu etkinlik `newId`'ye kaydedilir; PATCH ve DELETE bu kayıtla çalışır, seed verisi bozulmaz.

| İstekler | Ne denenir | Beklenen |
|---|---|---|
| 01–04 | Health, liste, tek etkinlik, olmayan id | 200 · 200 · 200 · 404 (token gerekmez) |
| 05–09 | Kayıt A, aynı e-posta, eksik alan, kısa parola, kayıt B | 201 · 409 · 400 · 400 · 201; yanıtta `passwordHash` yok |
| 10–13 | Giriş A ve B, yanlış parola, olmayan e-posta | 200 `{ token, user }` · 200 · 401 · 401 (iki 401 aynı mesaj) |
| 14–17 | `/auth/me` token'la, token'sız, son harfi değişmiş token, Bearer'sız | 200 · 401 · 401 · 401 |
| 18–20 | Token'sız POST, A'nın POST'u (body'de sahte owner), yanlış tarih | 401 · 201 (owner = A) · 400 |
| 21–22 | B, A'nın etkinliğini PATCH / DELETE | 403 · 403 |
| 23–27 | A'nın PATCH'i, owner değiştirme, boş body, geçersiz kategori, olmayan id | 200 · 400 · 400 · 400 · 404 |
| 28–29 | Arama + kategori, yaklaşan etkinlikler | 200 · 200 |
| 30–31 | A siler, tekrar siler | 204 · 404 |

## Kalıcılık testi

1. `npm run seed`, sonra `npm run dev`
2. Giriş yap, token'la POST /events → 201
3. Terminalde Ctrl+C ile sunucuyu durdur, tekrar `npm run dev`
4. GET /events → 7 kayıt, yeni eklenen hâlâ listede
5. Aynı token'la DELETE /events/<o kaydın _id'si> → 204; tekrar GET /events → yine 6 kayıt
