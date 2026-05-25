const express = require('express');
const router = express.Router();
const sessionManager = require('../services/session');

// GET /api/limit — 查询当前用户今日剩余预览次数
router.get('/limit', (req, res) => {
  const userId = req.query.openid || req.ip || 'anonymous';
  const { remaining, total } = sessionManager.getLimitInfo(userId);
  res.json({ remaining, total });
});

module.exports = router;
