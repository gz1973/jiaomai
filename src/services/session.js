const { v4: uuidv4 } = require('uuid');

// ─── 会话存储（内存 Map + TTL）────────────────────────────
const sessions = new Map();  // sessionId → { formData, createdAt, status }
const limitMap = new Map();  // userId → { date, count }

const SESSION_TTL_MS = 30 * 60 * 1000; // 30分钟
const DAILY_LIMIT = 3;                 // 每日免费预览次数

// ─── Session 管理 ────────────────────────────────────────
function createSession(formData) {
  const sessionId = uuidv4().slice(0, 12);
  const session = {
    formData,
    createdAt: Date.now(),
    status: 'previewed'  // 'previewed' | 'paid'
  };
  sessions.set(sessionId, session);
  return sessionId;
}

function getSession(sessionId) {
  const session = sessions.get(sessionId);
  if (!session) return null;
  // 检查 TTL
  if (Date.now() - session.createdAt > SESSION_TTL_MS) {
    sessions.delete(sessionId);
    return null;
  }
  return session;
}

function markPaid(sessionId) {
  const session = sessions.get(sessionId);
  if (session) {
    session.status = 'paid';
  }
}

// 清理过期会话（定时任务调用）
function cleanExpired() {
  const now = Date.now();
  for (const [id, session] of sessions) {
    if (now - session.createdAt > SESSION_TTL_MS) {
      sessions.delete(id);
    }
  }
  return sessions.size;
}

// ─── 预览次数管理 ───────────────────────────────────────
function checkLimit(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const record = limitMap.get(userId);
  if (!record || record.date !== today) {
    return { allowed: true, remaining: DAILY_LIMIT, total: DAILY_LIMIT };
  }
  return {
    allowed: record.count < DAILY_LIMIT,
    remaining: Math.max(0, DAILY_LIMIT - record.count),
    total: DAILY_LIMIT
  };
}

function useLimit(userId) {
  const today = new Date().toISOString().slice(0, 10);
  const record = limitMap.get(userId);
  if (!record || record.date !== today) {
    limitMap.set(userId, { date: today, count: 1 });
  } else {
    record.count += 1;
  }
}

function getLimitInfo(userId) {
  const { remaining, total } = checkLimit(userId);
  return { remaining, total };
}

// ─── 导出 ────────────────────────────────────────────────
module.exports = {
  create: createSession,
  get: getSession,
  markPaid,
  cleanExpired,
  checkLimit,
  useLimit,
  getLimitInfo
};

// 每小时清理一次过期会话
setInterval(cleanExpired, 60 * 60 * 1000);
