/**
 * Canvas 海报合成服务
 *
 * 用 Sharp 将行业背景图 + 活动信息合成为最终海报。
 *
 * 配置优先级：
 *   1. templates/[行业]/config.json — 舒淇给的每个行业独立配置（含配色覆写）
 *   2. templates/sharp_layout.json — 全局布局配置（fallback）
 *
 * 流程：
 *   1. 加载行业配置（优先 config.json，没有则从全局提取）
 *   2. 加载行业背景图
 *   3. 按配置渲染所有有数据的文字元素
 *   4. 叠加重复水印（预览版）
 *   5. 输出 JPEG base64
 */

const path = require('path');
const fs = require('fs');
const sharp = require('sharp');

const TEMPLATES_DIR = process.env.TEMPLATES_DIR || path.join(__dirname, '../../templates');
const GLOBAL_LAYOUT = path.join(TEMPLATES_DIR, 'sharp_layout.json');

// 缓存布局配置
let _globalLayoutCache = null;

/**
 * 获取行业布局配置
 */
function getIndustryConfig(industry) {
  // 1. 优先行业独立 config.json
  const indConfigPath = path.join(TEMPLATES_DIR, industry, 'config.json');
  if (fs.existsSync(indConfigPath)) {
    const config = JSON.parse(fs.readFileSync(indConfigPath, 'utf-8'));
    return config;
  }

  // 2. fallback: 从全局布局提取
  if (!_globalLayoutCache) {
    if (!fs.existsSync(GLOBAL_LAYOUT)) {
      throw new Error(`布局配置未找到: ${GLOBAL_LAYOUT}`);
    }
    _globalLayoutCache = JSON.parse(fs.readFileSync(GLOBAL_LAYOUT, 'utf-8'));
  }

  const global = _globalLayoutCache;
  const override = global.industry_overrides?.[industry];
  return {
    canvas: global.canvas,
    elements: global.elements,
    watermark: global.watermark,
    industry,
    style: override ? {
      colors: override.colors,
      titleFont: override.titleFont,
      style_vibe: override.style_vibe
    } : null
  };
}

/**
 * 生成海报
 * @param {Object} params
 * @param {string} params.brand     - 品牌名
 * @param {string} params.tagline   - 品牌口号（可选）
 * @param {string} params.title     - 活动标题
 * @param {string} params.subtitle  - 副标题/卖点（可选）
 * @param {string} params.startDate - 开始日期
 * @param {string} params.endDate   - 结束日期
 * @param {string} params.location  - 活动地点（可选）
 * @param {string} params.rules     - 活动细则（多行，\n分隔）
 * @param {string} params.cta       - CTA按钮文字（可选）
 * @param {string} params.color     - 用户选择的主色调
 * @param {string} params.industry  - 行业
 * @param {Object} options
 * @param {boolean} options.watermark - 是否加水印
 * @returns {Promise<{ url: string, width: number, height: number }>}
 */
async function generatePoster(params, { watermark = true } = {}) {
  const {
    brand = '',
    tagline = '',
    title = '',
    subtitle = '',
    startDate = '',
    endDate = '',
    location = '',
    rules = '',
    cta = '',
    color: userColor = '',
    industry = ''
  } = params;

  // 容错：如果industry为空，放默认
  const ind = industry || '通用';

  try {
    const config = getIndustryConfig(ind);
    const { canvas, elements, watermark: wmCfg, style } = config;

    // 确定使用的配色
    const styleColors = style?.colors || {};
    const industryColor = userColor || styleColors.primary || '#F47A2E';

    // 数据映射：元素ID → 用户提供的值
    const dataMap = {
      brand_name:       brand,
      tagline:          tagline,
      activity_title:   title,
      activity_subtitle: subtitle,
      date_range:       formatDateRange(startDate, endDate),
      location:         location,
      detail_bullets:   rules,
      cta_button:       cta || '立即参与',
      qrcode_hint:      '长按识别 立即咨询',
      brand_footer:     '由「叫卖 · 虾世界」AI生成'
    };

    // 构建 SVG 图层
    const svgLayers = [];

    for (const el of elements) {
      const text = dataMap[el.id];
      if (!text) continue;
      svgLayers.push(renderElement(el, text, styleColors, industryColor));
    }

    // 水印（预览版）
    if (watermark && wmCfg) {
      svgLayers.push(renderWatermark(wmCfg));
    }

    // 加载背景图
    const bgPath = path.join(TEMPLATES_DIR, ind, 'bg.png');
    const bgExists = fs.existsSync(bgPath);

    // 构建完整 SVG
    const { width, height } = canvas;
    const svgContent = svgLayers.join('\n');

    if (bgExists) {
      const buffer = await sharp(bgPath)
        .resize(width, height, { fit: 'cover' })
        .composite([{ input: Buffer.from(`<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">${svgContent}</svg>`), top: 0, left: 0 }])
        .jpeg({ quality: 90 })
        .toBuffer();
      return { url: `data:image/jpeg;base64,${buffer.toString('base64')}`, width, height };
    } else {
      // 降级：纯色背景
      const bgColor = styleColors.background || '#FFFFFF';
      const fullSvg = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg">
        <rect width="100%" height="100%" fill="${bgColor}"/>
        ${svgContent}
      </svg>`;
      const buffer = await sharp(Buffer.from(fullSvg))
        .jpeg({ quality: 90 })
        .toBuffer();
      return { url: `data:image/jpeg;base64,${buffer.toString('base64')}`, width, height };
    }
  } catch (err) {
    console.error(`[canvas] ${ind}合成失败:`, err.message);
    const fallbackColor = (userColor || 'F47A2E').replace('#', '');
    return { url: `https://via.placeholder.com/750x1334/${fallbackColor}/ffffff?text=${encodeURIComponent(title || '活动海报')}`, width: 750, height: 1334 };
  }
}

/**
 * 渲染单个文字元素为 SVG
 * 
 * 颜色优先级：elementOverrides > 行业style.colors > 元素默认值
 */
function renderElement(el, text, styleColors, effectiveColor) {
  const { id, x, y, align, fontSize, fontWeight, color: defaultColor, maxWidth, multiLine, lineGap, maxCharPerLine, lineHeight, background } = el;

  // 颜色优先级：elementOverrides > 行业style.colors规则覆写 > 元素默认值
  let textColor = defaultColor || '#FFFFFF';
  const overrides = styleColors.elementOverrides;

  // 1. 最优先：elementOverrides（舒淇新加机制）
  if (overrides && overrides[id]) {
    if (overrides[id].color) {
      textColor = overrides[id].color;
    }
  } else {
    // 2. 次优先：行业配色规则覆写（原有逻辑）
    if (id === 'brand_name' || id === 'activity_subtitle') {
      textColor = styleColors.primary || textColor;
    } else if (id === 'activity_title') {
      textColor = styleColors.secondary || textColor;
    } else if (id === 'brand_footer') {
      const c = styleColors.primary || textColor;
      textColor = c + '44';
    }
  }

  const anchor = align === 'center' ? 'middle' : align === 'right' ? 'end' : 'start';
  const fontFamily = 'sans-serif';
  const weight = fontWeight || 'normal';
  const fontSizePx = fontSize || 24;
  const lineH = lineHeight || (fontSizePx + 8);

  // 可选字段：最多显示4行
  const lines = splitText(text, { maxCharPerLine, multiLine, maxWidth, fontSize: fontSizePx });

  // 场景1：有背景（CTA 按钮）
  // 背景颜色优先使用 elementOverrides 中的 background.fill
  let bgConfig = background;
  if (overrides && overrides[id] && overrides[id].background) {
    bgConfig = { ...background, ...overrides[id].background };
  }
  if (bgConfig) {
    const btnX = x - bgConfig.width / 2;
    const btnY = y - bgConfig.height / 2;
    const bgFill = bgConfig.fill || styleColors.primary || '#F47A2E';
    return `<rect x="${btnX}" y="${btnY}" width="${bgConfig.width}" height="${bgConfig.height}" rx="${bgConfig.radius || 0}" fill="${bgFill}"/>
<text font-size="${fontSizePx}" fill="${textColor}" font-family="${fontFamily}" font-weight="${weight}" text-anchor="middle" x="${x}" y="${y + fontSizePx / 3}">${escapeXml(text)}</text>`;
  }

  // 场景2：普通文字（可能多行）
  const totalHeight = lines.length * (lineH);
  const startY = lines.length === 1 ? y : y;

  const spans = lines.map((line, i) => {
    const dy = i === 0 ? startY : lineH;
    const lineX = align === 'center' ? (x || 375) : (x || 0);
    return `<tspan x="${lineX}" dy="${i === 0 ? 0 : lineH}" text-anchor="${anchor}">${escapeXml(line)}</tspan>`;
  }).join('');

  return `<text font-size="${fontSizePx}" fill="${textColor}" font-family="${fontFamily}" font-weight="${weight}" text-anchor="${anchor}" x="${align === 'center' ? (x || 375) : (x || 0)}" y="${startY}">${spans}</text>`;
}

/**
 * 文字换行
 */
function splitText(text, opts) {
  if (!text) return [''];

  const { multiLine, maxCharPerLine, maxWidth, fontSize } = opts;

  // 多行模式：按 \n 分割
  if (multiLine) {
    const lines = text.split('\n');
    // 最多显示4行
    return lines.slice(0, 4);
  }

  // 单行模式：按字符数换行
  const charsPerLine = maxCharPerLine || Math.floor((maxWidth || 580) / ((fontSize || 24) * 0.6));
  const result = [];
  for (let i = 0; i < text.length; i += charsPerLine) {
    result.push(text.slice(i, i + charsPerLine));
  }
  return result;
}

/**
 * 渲染水印（旋转 + 重复排列）
 */
function renderWatermark(wmCfg) {
  if (!wmCfg || !wmCfg.repeat) return '';

  const { text, fontSize, color, rotation, spacingX, spacingY, opacity } = wmCfg;
  const fill = color + Math.round((opacity || 0.15) * 255).toString(16).padStart(2, '0');

  let svg = `<g transform="rotate(${rotation || -30})" opacity="${opacity || 0.15}">`;

  for (let x = -400; x < 1200; x += (spacingX || 200)) {
    for (let y = -400; y < 1800; y += (spacingY || 200)) {
      svg += `<text x="${x}" y="${y}" font-size="${fontSize || 40}" fill="${fill}" font-family="sans-serif" font-weight="bold">${escapeXml(text)}</text>`;
    }
  }

  svg += '</g>';
  return svg;
}

/**
 * 格式化日期范围
 */
function formatDateRange(start, end) {
  const parts = [];
  if (start) parts.push(start);
  if (end) parts.push(end);
  return parts.length ? parts.join(' - ') : '';
}

function escapeXml(str) {
  if (!str) return '';
  return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

module.exports = { generatePoster };
