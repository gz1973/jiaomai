/**
 * 布局校准测试 — 全行业完整数据
 * 
 * 用模拟真实场景的数据生成所有行业海报，
 * 检查每个元素的位置是否合理。
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const path = require('path');
const { generatePoster } = require('./canvas');

async function main() {
  console.log('📐 叫卖 — 布局校准测试\n');

  const testData = {
    brand: '鲜果时光',
    tagline: '新鲜每一天',
    title: '端午粽礼买二送一',
    subtitle: '新品榴莲千层同步上市',
    startDate: '2026-06-10',
    endDate: '2026-06-18',
    location: '天河城B1层 · 鲜果时光旗舰店',
    rules: '1. 全场满200减30\n2. 买二送一仅限指定款\n3. 转发朋友圈再送小礼品\n4. 会员双倍积分',
    cta: '立即抢购',
    color: '#F47A2E'
  };

  const results = [];

  for (const industry of ['通用', '酒水', '餐饮', '服装', '家电', '零售']) {
    console.log(`[${industry}] 生成中...`);
    const result = await generatePoster({ ...testData, industry }, { watermark: true });
    const sizeKB = Math.round(result.url.length * 0.75 / 1024);
    results.push({ industry, sizeKB });
    console.log(`  ✅ ${sizeKB}KB`);
  }

  console.log('\n=== 布局检查清单 ===');
  console.log('请逐项确认每个行业的海报：');
  console.log('1. 品牌名（y=80）— 是否在顶部可见？');
  console.log('2. 活动标题（y=420）— 大字居中，是否偏上/偏下？');
  console.log('3. 副标题/卖点（y=520）— 是否在标题下方？');
  console.log('4. 活动时间（y=600）— 是否在副标题下方？');
  console.log('5. 活动地点（y=640）— 是否在时间下方？');
  console.log('6. 活动细则（y=720起）— 多行显示是否拥挤？');
  console.log('7. CTA按钮（y=950）— 是否在细则下方？');
  console.log('8. 底部品牌水印（y=1240）— 是否在底部？');
  console.log('9. 水印"叫卖预览" — 旋转-30°重复覆盖是否合适？');
  console.log('\n所有图片: test-output/ 目录');
}

main();
