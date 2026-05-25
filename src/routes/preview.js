const express = require('express');
const router = express.Router();
const sessionManager = require('../services/session');
const deepseek = require('../services/deepseek');
const canvas = require('../services/canvas');

// POST /api/preview — 生成预览物料（带水印）
router.post('/preview', async (req, res) => {
  try {
    const { brand, tagline, title, subtitle, rules, startDate, endDate, location, cta, color, industry, extra, openid } = req.body;

    // 校验必填字段
    const missing = [];
    if (!brand) missing.push('brand');
    if (!title) missing.push('title');
    if (!rules) missing.push('rules');
    if (!startDate) missing.push('startDate');
    if (!endDate) missing.push('endDate');
    if (!industry) missing.push('industry');
    if (missing.length) {
      return res.status(400).json({ error: `缺少必填字段: ${missing.join(', ')}` });
    }

    // 获取用户标识（OpenID > IP > 兜底）
    const userId = openid || req.ip || 'anonymous';

    // 检查预览次数
    const limitCheck = sessionManager.checkLimit(userId);
    if (!limitCheck.allowed) {
      return res.status(429).json({ error: '今日预览次数已用完', remaining: 0 });
    }

    // 创建 session
    const sessionId = sessionManager.create({ brand, tagline, title, subtitle, rules, startDate, endDate, location, cta, color, industry, extra, userId });

    // 并行生成文案和海报
    const [copyResult, posterResult] = await Promise.allSettled([
      deepseek.generateCopy({ industry, title, rules, startDate, endDate, brand, extra }),
      canvas.generatePoster({ brand, tagline, title, subtitle, rules, startDate, endDate, location, cta, color, industry }, { watermark: true })
    ]);

    // 记录本次预览消耗
    sessionManager.useLimit(userId);

    // 处理失败降级
    const copy = copyResult.status === 'fulfilled' ? copyResult.value : deepseek.fallbackCopy({ industry, title });
    const poster = posterResult.status === 'fulfilled' ? posterResult.value : null;

    res.json({
      session_id: sessionId,
      copy,       // { moments, groupNotice, douyinScript }
      poster,     // { url, width, height } — base64 或 CDN URL
      remaining: limitCheck.remaining - 1,
      total: limitCheck.total
    });
  } catch (err) {
    console.error('[preview] 异常:', err);
    res.status(500).json({ error: '生成失败，请稍后重试' });
  }
});

module.exports = router;
