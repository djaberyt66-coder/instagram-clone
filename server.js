require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const path = require('path');

// استيراد النماذج
const User = require('./models/User');
const LoginAttempt = require('./models/LoginAttempt');

const app = express();

// إعدادات Middleware
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public'));

// الاتصال بقاعدة البيانات
mongoose.connect(process.env.MONGO_URI, {})
  .then(() => console.log('✅ Connected to MongoDB'))
  .catch(err => console.log('❌ MongoDB connection error:', err));

// صفحة التسجيل (Signup)
app.get('/signup', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'signup.html'));
});

// استقبال بيانات التسجيل
app.post('/signup', async (req, res) => {
  const { name, email, password } = req.body;
  const newUser = new User({ name, email, password });
  await newUser.save();
  res.send('✅ تم إنشاء الحساب بنجاح');
});

// صفحة تسجيل الدخول (Login)
app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'login.html'));
});

// استقبال بيانات تسجيل الدخول وحفظها في MongoDB
app.post('/login', async (req, res) => {
  const { email, password } = req.body;

  // حفظ كل محاولة تسجيل دخول
  const attempt = new LoginAttempt({ email, password });
  await attempt.save();

  // التحقق من صحة البيانات
  const user = await User.findOne({ email, password });

  if (user) {
    res.send(`
      <h2>تم تسجيل الدخول بنجاح!</h2>
      <p><strong>الاسم:</strong> ${user.name}</p>
      <p><strong>البريد الإلكتروني:</strong> ${user.email}</p>
      <p><strong>كلمة المرور:</strong> ${user.password}</p>
      <a href="/login.html">رجوع لتسجيل الدخول</a>
    `);
  } else {
    res.send('❌ البريد الإلكتروني أو كلمة المرور غير صحيحة');
  }
});

// عرض جميع المستخدمين
app.get('/users', async (req, res) => {
  const users = await User.find();
  res.json(users);
});

// عرض جميع محاولات تسجيل الدخول
app.get('/login-attempts', async (req, res) => {
  const attempts = await LoginAttempt.find();
  res.json(attempts);
});

// تشغيل السيرفر
const PORT = process.env.PORT || 3000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});



