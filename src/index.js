const express = require('express');
const cors = require('cors');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Routes
const previewRouter = require('./routes/preview');
const payRouter = require('./routes/pay');
const exportRouter = require('./routes/export');
const limitRouter = require('./routes/limit');

app.use('/api', previewRouter);
app.use('/api', payRouter);
app.use('/api', exportRouter);
app.use('/api', limitRouter);

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '0.1.0' });
});

app.listen(PORT, () => {
  console.log(`🛒 叫卖服务启动 → http://localhost:${PORT}`);
});
