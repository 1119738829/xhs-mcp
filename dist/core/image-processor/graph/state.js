/**
 * LangGraph 状态定义
 */
import { Annotation } from '@langchain/langgraph';
// 固定的 placement 默认值
export const PLACEMENT_DEFAULTS = {
    mode: 'fit',
    position: 'center',
    padding: 60,
    borderRadius: 16,
    shadow: true,
};
// ============ Graph 状态 ============
export const GraphState = Annotation.Root({
    // 输入参数
    content: Annotation(), // Markdown 笔记内容
    screenshots: Annotation(), // 截图路径列表
    style: Annotation(), // 视觉风格
    requirements: Annotation(), // 额外要求
    outputDir: Annotation(), // 输出目录（可选，默认使用 drafts/{sessionId}）
    // Phase 1: 内容分析输出
    contentBlocks: Annotation(),
    screenshotAnalysis: Annotation(),
    contentType: Annotation(),
    theme: Annotation(),
    suggestedStyle: Annotation(),
    // Phase 2: 布局规划输出
    layoutPlan: Annotation(),
    // Phase 3: 图片处理输出
    baseSlides: Annotation(),
    // Phase 4: 美化输出
    beautifiedSlides: Annotation(),
    // Phase 5: 质量检查输出
    qualityReport: Annotation(),
    // 控制状态
    sessionId: Annotation(),
    retryCount: Annotation(),
    maxRetries: Annotation(),
    error: Annotation(),
});
