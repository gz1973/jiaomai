const express = require('express');
const router = express.Router();

// POST /api/export — 付费后导出无水印成品（骨架，Phase 2实现）
router.post('/export', (req, res) => {
  // Phase 2: 验证支付状态后生成无水印版
  res.status(501).json({ error: '导出功能开发中，敬请期待' });
});

module.exports = router;
