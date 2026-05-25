/**
 * Vercel Serverless 入口
 * 
 * Vercel 会调用这个模块导出 app，自动路由 /api/* 请求到这里。
 * 本地开发仍用 src/index.js 启动独立服务器。
 */

const express = require('express');
const cors = require('cors');
const path = require('path');

// 设置模板目录环境变量（Vercel 无盘环境用 __dirname 相对路径）
process.env.TEMPLATES_DIR = process.env.TEMPLATES_DIR || path.join(__dirname, '..', 'templates');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '5mb' }));

// Routes (引用 src/routes/)
app.use('/api', require('../src/routes/preview'));
app.use('/api', require('../src/routes/pay'));
app.use('/api', require('../src/routes/export'));
app.use('/api', require('../src/routes/limit'));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', version: '0.1.0-dev', env: process.env.VERCEL ? 'vercel' : 'local' });
});

// 404 fallback
app.use('/api/*', (req, res) => {
  res.status(404).json({ error: 'not_found', message: '路由不存在' });
});

module.exports = app;
