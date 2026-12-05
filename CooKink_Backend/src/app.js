const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const recipeRoutes = require('./routes/recipeRoutes');
const postRoutes = require('./routes/postRoutes');
const saveRoutes = require('./routes/saveRoutes');
const collectionRoutes = require('./routes/collectionRoutes');
const aiRoutes = require('./routes/aiRoutes');
const uploadRoutes = require('./routes/uploadRoutes');
const followRoutes = require('./routes/followRoutes');
const userRoutes = require('./routes/userRoutes');
const premiumRoutes = require('./routes/premiumRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const payosRoutes = require('./routes/payosRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const reportRoutes = require('./routes/reportRoutes');
const adminRoutes = require('./routes/adminRoutes');
const conversationRoutes = require('./routes/conversationRoutes');
const viewHistoryRoutes = require('./routes/viewHistoryRoutes');
const categoryRoutes = require('./routes/categoryRoutes');
const notificationRoutes = require('./routes/notification.route');
const mealPlanRoutes = require('./routes/mealPlan.route');


const app = express();
const DEFAULT_CORS_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const configuredCorsOrigins = (process.env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);
const allowedCorsOrigins = Array.from(new Set([...DEFAULT_CORS_ORIGINS, ...configuredCorsOrigins]));
app.set('allowedCorsOrigins', allowedCorsOrigins);

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedCorsOrigins.includes(origin)) {
        callback(null, true);
        return;
      }
      callback(new Error(`CORS blocked origin: ${origin}`));
    },
    credentials: true,
  }),
);
app.use(express.json());

app.get('/', (_req, res) => res.send('CooKink API running'));

app.use('/api/auth', authRoutes);
app.use('/api/recipes', recipeRoutes);
app.use('/api/posts', postRoutes);
app.use('/api/saves', saveRoutes);
app.use('/api/collections', collectionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/uploads', uploadRoutes);
app.use('/api/follows', followRoutes);
app.use('/api/users', userRoutes);
app.use('/api/premium', premiumRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/payos', payosRoutes);
app.use('/api/webhooks', webhookRoutes);
app.use('/api/conversations', conversationRoutes);
app.use('/api/view-history', viewHistoryRoutes);
app.use('/api', categoryRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/meal-plans', mealPlanRoutes);
app.use('/api', reportRoutes);
app.use('/api', adminRoutes);

module.exports = app;
