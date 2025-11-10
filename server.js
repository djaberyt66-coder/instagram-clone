// server.js
const express = require('express');
const mongoose = require('mongoose');
const bodyParser = require('body-parser');
const app = express();

// =====================
// إعداد قاعدة البيانات
// =====================
mongoose.connect('mongodb://127.0.0.1:27017/instagram-clone', {
  useNewUrlParser: true,
  useUnifiedTopology: true,
})
.then(() => console.log('✅ Connected to MongoDB'))
.catch(err => console.log('❌ MongoDB connection error:', err));

// =====================
// Middleware
// =====================
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static('public')); // لخدمة ملفات HTML وCSS/JS

// =====================
// تعريف Schema للمستخدم
// =====================
const userSchema = new mongoose.Schema({
  email: String,
  password: String,
  name: String,
});

const User = mongoose.model('User', userSchema);

// =====================
// المسارات
// =====================
// مسار لعرض كل المستخدمين (JSON)

app.get('/users', async (req, res) => {
  try {
    const users = await User.find();
    res.json(users);
  } catch (err) {
    res.status(500).send('خطأ في الخادم');
  }
});

// الصفحة الرئيسية → إعادة توجيه لتسجيل الدخول
app.get('/', (req, res) => res.redirect('/login'));

// تسجيل الدخول
app.get('/login', (req, res) => res.sendFile(__dirname + '/public/login.html'));

app.post('/login', (req, res) => {
  const { email, password } = req.body;

  User.findOne({ email, password })
    .then(user => {
      if (user) {
        // إعادة توجيه للملف الشخصي بعد تسجيل الدخول
        res.redirect('/profile');
      } else {
        res.send('البريد الإلكتروني أو كلمة المرور غير صحيحة');
      }
    })
    .catch(err => res.send('حدث خطأ أثناء تسجيل الدخول'));
});

// صفحة التسجيل
app.get('/signup', (req, res) => res.sendFile(__dirname + '/public/signup.html'));

app.post('/signup', (req, res) => {
  const { email, password, name } = req.body;
  const newUser = new User({ email, password, name });

  newUser.save()
    .then(() => res.redirect('/login'))
    .catch(err => res.send('حدث خطأ أثناء إنشاء الحساب'));
});

// صفحة نسيت كلمة المرور
app.get('/forgot', (req, res) => res.sendFile(__dirname + '/public/forgot.html'));

app.post('/forgot', (req, res) => {
  const { email } = req.body;
  // يمكنك لاحقًا إضافة إرسال بريد إلكتروني هنا
  res.send(`تم إرسال رابط إعادة تعيين كلمة المرور إلى البريد: ${email}`);
});

// الملف الشخصي
app.get('/profile', (req, res) => res.sendFile(__dirname + '/public/profile.html'));

// =====================
// تشغيل السيرفر
// =====================
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://0.0.0.0:${PORT}`);
});




