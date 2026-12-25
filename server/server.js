const path = require('path');
const dotenv = require('dotenv');
const express = require('express');
const cookieParser = require('cookie-parser');
const connectDatabase = require('./config/database');
const errorHandler = require('./middleware/errorHandler');
const authRoutes = require('./routes/authRoutes');
const productRoutes = require('./routes/productRoutes');
const orderRoutes = require('./routes/orderRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');

dotenv.config({ path: path.join(__dirname, '.env') });

const app = express();
const projectRoot = path.join(__dirname, '..');

if (process.env.TRUST_PROXY === 'true') {
  app.set('trust proxy', 1);
}

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

app.use('/css', express.static(path.join(projectRoot, 'css')));
app.use('/js', express.static(path.join(projectRoot, 'js')));
app.use('/images', express.static(path.join(projectRoot, 'images')));
app.use('/fonts', express.static(path.join(projectRoot, 'fonts')));
app.use('/pages', express.static(path.join(projectRoot, 'pages')));

app.get('/', function (req, res) {
  res.sendFile(path.join(projectRoot, 'index.html'));
});

app.get('/index.html', function (req, res) {
  res.sendFile(path.join(projectRoot, 'index.html'));
});

app.get('/owner', function (req, res) {
  res.redirect('/pages/admin/login.html');
});

app.get('/api/health', function (req, res) {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/dashboard', dashboardRoutes);

app.use(errorHandler);

async function startServer() {
  try {
    await connectDatabase();

    let port = 3000;
    if (process.env.PORT) {
      port = Number(process.env.PORT);
    }

    app.listen(port, function () {
      console.log('Server running on http://localhost:' + port);
    });
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
