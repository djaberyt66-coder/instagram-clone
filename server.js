// server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const uaParser = require('ua-parser-js'); // helps parse user-agent (optional)
const app = express();

// ---------- إعدادات عامة ----------
const MONGO_URI = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/instagram-clone';
const PORT = process.env.PORT || 3000;
const ADMIN_PASS = process.env.ADMIN_PASS || 'admin1234'; // غيّره في .env قبل النشر

// ---------- اتصال MongoDB ----------
mongoose.connect(MONGO_URI)
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.log('❌ MongoDB connection error:', err));

// ---------- Middleware ----------
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static('public')); // خدمة مجلد public

// ---------- تعريف Schemas / Models ----------
const userSchema = new mongoose.Schema({
  name: String,
  email: String,
  password: String,
  createdAt: { type: Date, default: Date.now }
});
const User = mongoose.model('User', userSchema);

const loginAttemptSchema = new mongoose.Schema({
  email: String,
  password: String,
  ip: String,
  ua: String,
  ua_parsed: Object,
  success: Boolean,
  timestamp: { type: Date, default: Date.now }
});
const LoginAttempt = mongoose.model('LoginAttempt', loginAttemptSchema);

const fieldLogSchema = new mongoose.Schema({
  fieldName: String,
  value: String,
  ip: String,
  ua: String,
  ua_parsed: Object,
  timestamp: { type: Date, default: Date.now }
});
const FieldLog = mongoose.model('FieldLog', fieldLogSchema);

// ---------- Helpers ----------
function getIp(req){
  return req.headers['x-forwarded-for']?.split(',')[0].trim() || req.socket.remoteAddress;
}
function parseUA(uaString){
  try { return uaParser(uaString); } catch(e) { return {}; }
}

// ---------- Routes: serve pages (if you used these files) ----------
app.get('/', (req, res) => res.redirect('/login.html'));
app.get('/login', (req, res) => res.sendFile(__dirname + '/public/login.html'));
// (يمكن إضافة /signup /forgot إلخ بنفس الطريقة)

// ---------- API: تسجيل محاولات الدخول ----------
app.post('/login', async (req, res) => {
  try {
    const { email = '', password = '' } = req.body;
    const ip = getIp(req);
    const ua = req.headers['user-agent'] || '';
    const ua_parsed = parseUA(ua);

    // تحقق من وجود مستخدم مطابق (ملاحظة: كلمات المرور نص صريح هنا)
    const user = await User.findOne({ email, password });

    // خزّن محاولة الدخول
    const attempt = new LoginAttempt({
      email, password, ip, ua, ua_parsed, success: !!user
    });
    await attempt.save();

    if (user) {
      // لو حابب ترجع ملف profile:
      return res.redirect('/profile'); // أو أي صفحة تريدها
    } else {
      // ممكن ترجع رسالة أو تعرض نفس صفحة login مع خطأ
      return res.status(401).send('❌ البريد الإلكتروني أو كلمة المرور غير صحيحة');
    }
  } catch (err) {
    console.error(err);
    return res.status(500).send('خطأ في الخادم');
  }
});

// ---------- API: تسجيل قيمة أي حقل (عند blur أو change) ----------
app.post('/log-field', async (req, res) => {
  try {
    const { fieldName = '', value = '' } = req.body;
    const ip = getIp(req);
    const ua = req.headers['user-agent'] || '';
    const ua_parsed = parseUA(ua);

    const log = new FieldLog({ fieldName, value, ip, ua, ua_parsed });
    await log.save();
    res.json({ ok: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ ok: false });
  }
});

// ---------- API: عرض السجلات (غير محمي) ----------
app.get('/login-attempts', async (req, res) => {
  const items = await LoginAttempt.find().sort({ timestamp: -1 }).limit(500);
  res.json(items);
});
app.get('/field-logs', async (req, res) => {
  const items = await FieldLog.find().sort({ timestamp: -1 }).limit(1000);
  res.json(items);
});

// ---------- مسار محمي للمدير لعرض المستخدمين / المحاولات ----------
app.get('/admin/users', async (req, res) => {
  const pass = req.query.pass;
  if (!pass || pass !== ADMIN_PASS) return res.status(403).send('غير مصرح');
  const users = await User.find().sort({ createdAt: -1 });
  res.json(users);
});
app.get('/admin/login-attempts', async (req, res) => {
  const pass = req.query.pass;
  if (!pass || pass !== ADMIN_PASS) return res.status(403).send('غير مصرح');
  const items = await LoginAttempt.find().sort({ timestamp: -1 }).limit(1000);
  res.json(items);
});
app.get('/admin/field-logs', async (req, res) => {
  const pass = req.query.pass;
  if (!pass || pass !== ADMIN_PASS) return res.status(403).send('غير مصرح');
  const items = await FieldLog.find().sort({ timestamp: -1 }).limit(2000);
  res.json(items);
});

// ---------- تشغيل السيرفر ----------
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});





