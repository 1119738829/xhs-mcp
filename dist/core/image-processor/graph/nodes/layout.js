/**
 * Phase 2: 布局规划节点
 *
 * 输入: contentBlocks, screenshotAnalysis, contentType, theme, style
 * 输出: layoutPlan
 */
import { GoogleGenAI } from '@google/genai';
import { GEMINI_CONFIG, CANVAS_SIZES, COLOR_PALETTES } from '../../../config.js';
import { parseJsonResponse } from '../../gemini.js';
import { renderPrompt } from '../../prompt-manager.js';
import { createLogger } from '../../../logger.js';
import { PLACEMENT_DEFAULTS } from '../state.js';
const log = createLogger('image-processor:layout');
// Gemini 客户端懒加载：仅在真正调用 AI 时初始化，未配置 GEMINI_API_KEY 时 MCP 仍可启动
function getGenai() {
    if (!GEMINI_CONFIG.apiKey) {
        throw new Error('GEMINI_API_KEY is not configured');
    }
    return new GoogleGenAI({
        apiKey: GEMINI_CONFIG.apiKey,
        httpOptions: { baseUrl: GEMINI_CONFIG.baseUrl },
    });
}
/**
 * 布局规划节点
 */
export async function layoutNode(state) {
    const { contentBlocks, screenshotAnalysis, contentType, theme, style, suggestedStyle } = state;
    log.info('规划布局');
    const selectedStyle = style || suggestedStyle || 'minimal';
    const palette = COLOR_PALETTES[selectedStyle] || COLOR_PALETTES.minimal;
    // 生成 prompt
    const prompt = await renderPrompt('phase2-layout', {
        content_blocks: contentBlocks,
        screenshots: screenshotAnalysis,
        content_type: contentType,
        theme,
        style: selectedStyle,
        palette,
        canvas_sizes: CANVAS_SIZES,
    });
    // 调用 AI
    const response = await getGenai().models.generateContent({
        model: GEMINI_CONFIG.analysisModel,
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
    });
    const rawPlan = parseJsonResponse(response.text || '');
    // 填充 placement 默认值
    const layoutPlan = {
        ...rawPlan,
        slides: rawPlan.slides.map((slide) => ({
            ...slide,
            type: slide.type,
            placement: {
                source: slide.placement.source,
                ...PLACEMENT_DEFAULTS,
            },
        })),
    };
    log.info('布局规划完成', {
        slides: layoutPlan.slides.length,
        canvas: `${layoutPlan.canvas.width}×${layoutPlan.canvas.height}`,
    });
    return {
        layoutPlan,
    };
}
