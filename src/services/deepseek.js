/**
 * DeepSeek 文案生成服务
 * 
 * 调用 DeepSeek API（兼容 OpenAI SDK）生成三条文案：
 * - 朋友圈文案（moments）
 * - 群公告文案（groupNotice）
 * - 抖音口播脚本（douyinScript）
 */

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

/**
 * 生成活动文案
 * @param {Object} params
 * @param {string} params.industry   - 行业
 * @param {string} params.title      - 活动标题
 * @param {string} params.rules      - 活动规则
 * @param {string} params.startDate  - 开始日期
 * @param {string} params.endDate    - 结束日期
 * @param {string} params.brand      - 品牌名
 * @param {string} [params.extra]    - 额外说明
 * @returns {Promise<{ moments: string, groupNotice: string, douyinScript: string }>}
 */
async function generateCopy({ industry, title, rules, startDate, endDate, brand, extra }) {
  const apiKey = process.env.DEEPSEEK_API_KEY;
  if (!apiKey) {
    console.warn('[deepseek] 无 API Key，使用兜底文案');
    return fallbackCopy({ industry, title });
  }

  const systemPrompt = `你是一个专业的营销文案写手，擅长为小商家生成各种活动宣发文案。
请根据用户提供的活动信息，生成三条文案：

1. **朋友圈文案**（150字内，带表情符号，口语化，适合朋友圈发布）
2. **群公告文案**（简洁明了，突出活动时间和规则，适合微信群公告）
3. **抖音口播脚本**（15秒，口语化，适合短视频口播，标注停顿和语气）

注意：所有文案中不要出现"AI生成"、"人工智能"等字样。如果生成的是预览版，在末尾追加【叫卖·预览】。`;

  const userPrompt = `行业：${industry}
品牌名：${brand}
活动标题：${title}
活动规则：${rules}
开始日期：${startDate}
结束日期：${endDate}
${extra ? `额外要求：${extra}` : ''}

请按以下 JSON 格式输出（不要带 markdown 代码块标记，纯 JSON）：
{
  "moments": "...",
  "groupNotice": "...",
  "douyinScript": "..."
}`;

  try {
    const response = await fetch(DEEPSEEK_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'deepseek-chat',
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt }
        ],
        temperature: 0.8,
        max_tokens: 1000
      }),
      signal: AbortSignal.timeout(15000) // 15秒超时
    });

    if (!response.ok) {
      throw new Error(`DeepSeek API 错误: ${response.status}`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error('DeepSeek 返回为空');
    }

    // 尝试解析 JSON
    try {
      return JSON.parse(content.trim());
    } catch {
      // 如果返回不是标准 JSON，尝试提取
      const parsed = extractJson(content);
      if (parsed) return parsed;
      throw new Error('无法解析 LLM 输出');
    }
  } catch (err) {
    console.error('[deepseek] 请求失败:', err.message);
    return fallbackCopy({ industry, title });
  }
}

/**
 * 兜底文案（API 不可用时使用）
 */
function fallbackCopy({ industry, title }) {
  const industryEmoji = { 酒水: '🍷', 餐饮: '🍜', 服装: '👗', 家电: '💡', 零售: '🛒' };
  const emoji = industryEmoji[industry] || '🎉';

  return {
    moments: `${emoji} 【${title}】${emoji}\n超级福利来啦！详情请进店咨询~ \n#优惠活动 #${industry} 【叫卖·预览】`,
    groupNotice: `📣 ${title}\n活动时间：详见店内公告\n更多详情欢迎咨询！【叫卖·预览】`,
    douyinScript: `家人们看过来！${title}开始啦！\n（停顿）赶紧叫上朋友一起来吧！\n（结尾）记得点赞关注哦~【叫卖·预览】`
  };
}

/**
 * 从非标准文本中提取 JSON 对象
 */
function extractJson(text) {
  const match = text.match(/\{[^{}]*"moments"[^{}]*"groupNotice"[^{}]*"douyinScript"[^{}]*\}/);
  if (match) {
    try { return JSON.parse(match[0]); } catch { /* ignore */ }
  }
  return null;
}

module.exports = { generateCopy, fallbackCopy };
