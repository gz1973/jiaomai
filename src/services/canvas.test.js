/**
 * 海报合成测试脚本
 * 
 * 用法：node src/services/canvas.test.js
 * 
 * 测试 6 个行业的合成效果，
 * 输出到 test-output/ 目录
 */

require('dotenv').config({ path: require('path').join(__dirname, '../../.env') });
const path = require('path');
const fs = require('fs');
const { generatePoster } = require('./canvas');

const OUTPUT_DIR = path.join(__dirname, '../../test-output');

const testCases = [
  {
    industry: '酒水',
    brand: '舍得酒业',
    title: '中秋礼遇 买一赠一',
    subtitle: '精选陈酿 限时特惠',
    startDate: '2026-09-10',
    endDate: '2026-09-20',
    location: '全市各大门店',
    rules: '全场白酒满500减50\n买一赠一仅限指定款\n转发朋友圈再送小酒版',
    cta: '立即抢购',
    color: '#C8962E'
  },
  {
    industry: '餐饮',
    brand: '鲜果时光',
    title: '端午粽礼 买二送一',
    subtitle: '新品榴莲千层上市',
    startDate: '2026-06-10',
    endDate: '2026-06-18',
    location: '天河城B1层',
    rules: '全场满200减30\n转发再送小礼品一份\n会员双倍积分',
    cta: '立即参与',
    color: '#F47A2E'
  },
  {
    industry: '服装',
    brand: '素然',
    title: '夏季新品 全场7折',
    subtitle: '满两件再享折上9折',
    startDate: '2026-06-01',
    endDate: '2026-06-30',
    location: '线上商城',
    rules: '新款夏装全部参与\n折扣不与会员折扣叠加\nVIP用户享优先发货',
    cta: '立即选购',
    color: '#C89F94'
  },
  {
    industry: '家电',
    brand: '美的智慧家',
    title: '618焕新节 底价开抢',
    subtitle: '以旧换新补贴20%',
    startDate: '2026-06-01',
    endDate: '2026-06-18',
    location: '全国线下门店+线上商城',
    rules: '以旧换新不限品牌\n部分型号享24期免息\n下单即送延保一年',
    cta: '立即抢购',
    color: '#2B7AFF'
  },
  {
    industry: '零售',
    brand: '永辉超市',
    title: '618年中大促 全场满减',
    subtitle: '满100减15 满200减40',
    startDate: '2026-06-15',
    endDate: '2026-06-20',
    location: '所有门店',
    rules: '生鲜食品不参与满减\n日用百货全场参与\n会员专享双倍积分',
    cta: '立即抢购',
    color: '#E53935'
  }
];

async function main() {
  // 创建输出目录
  if (!fs.existsSync(OUTPUT_DIR)) {
    fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  }

  console.log('🎨 叫卖 — 海报合成测试\n');
  console.log(`共 ${testCases.length} 个行业测试用例\n`);

  let allPassed = true;

  for (const tc of testCases) {
    console.log(`[${tc.industry}] 正在生成...`);

    try {
      // 测预览版（带水印）
      const preview = await generatePoster(tc, { watermark: true });
      const previewFile = path.join(OUTPUT_DIR, `${tc.industry}_preview.jpg`);
      fs.writeFileSync(previewFile, Buffer.from(preview.url.split(',')[1], 'base64'));
      console.log(`  ✅ 预览版: ${previewFile} (${Math.round(preview.url.length * 0.75 / 1024)}KB)`);

      // 测成品版（无水印）
      const final = await generatePoster(tc, { watermark: false });
      const finalFile = path.join(OUTPUT_DIR, `${tc.industry}_final.jpg`);
      fs.writeFileSync(finalFile, Buffer.from(final.url.split(',')[1], 'base64'));
      console.log(`  ✅ 成品版: ${finalFile} (${Math.round(final.url.length * 0.75 / 1024)}KB)`);

    } catch (err) {
      console.error(`  ❌ 失败: ${err.message}`);
      allPassed = false;
    }
  }

  console.log('\n' + (allPassed ? '✅ 全部测试通过！' : '⚠️ 部分测试失败'));
  console.log(`输出目录: ${OUTPUT_DIR}`);
}

main();
