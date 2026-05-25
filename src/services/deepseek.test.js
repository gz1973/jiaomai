/**
 * DeepSeek 对接测试脚本
 * 
 * 用法：node src/services/deepseek.test.js
 * 要求：.env 中 DEEPSEEK_API_KEY 已配置
 */

require('dotenv').config();
const { generateCopy } = require('./deepseek');

async function main() {
  if (!process.env.DEEPSEEK_API_KEY) {
    console.log('❌ 请先在 .env 中配置 DEEPSEEK_API_KEY');
    console.log('   注册地址: https://platform.deepseek.com/api_keys');
    console.log('   注册即送 ¥10 额度');
    process.exit(1);
  }

  console.log('🔍 测试 DeepSeek 文案生成...\n');

  const params = {
    industry: '餐饮',
    brand: '鲜果时光',
    title: '端午粽礼 买二送一',
    rules: '全场满200减30，转发再送小礼品',
    startDate: '2026-06-10',
    endDate: '2026-06-18',
    extra: '需要突出新品上市，我们的新品是榴莲千层'
  };

  console.log(`行业: ${params.industry}`);
  console.log(`品牌: ${params.brand}`);
  console.log(`标题: ${params.title}`);
  console.log(`规则: ${params.rules}`);
  console.log('---\n');

  try {
    const result = await generateCopy(params);
    console.log('✅ 生成成功！\n');
    console.log('📱 朋友圈文案:');
    console.log(result.moments);
    console.log('\n📢 群公告文案:');
    console.log(result.groupNotice);
    console.log('\n🎬 抖音口播脚本:');
    console.log(result.douyinScript);
  } catch (err) {
    console.error('❌ 测试失败:', err.message);
  }
}

main();
