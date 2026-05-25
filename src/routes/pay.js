const express = require('express');
const router = express.Router();

// POST /api/pay — 创建支付订单（骨架，Phase 2实现）
router.post('/pay', (req, res) => {
  // Phase 2: 接入微信支付
  res.status(501).json({ error: '支付功能开发中，敬请期待' });
});

module.exports = router;
