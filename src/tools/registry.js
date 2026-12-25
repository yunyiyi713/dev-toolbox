import { pipelineTool } from './pipelineTool.js';
import { jsonTool } from './jsonTool.js';
import { codecTool } from './codecTool.js';
import { markdownTool } from './markdownTool.js';
import { idPasswordTool } from './idPasswordTool.js';
import { timestampTool } from './timestampTool.js';

/**
 * 所有已注册的工具插件列表。
 * 新增工具只需在 src/tools/ 下导出标准插件对象并加入此数组。
 */
export const tools = [
  pipelineTool,
  jsonTool,
  codecTool,
  markdownTool,
  idPasswordTool,
  timestampTool
];

/**
 * 根据工具 ID 查找对应插件
 */
export function getToolById(id) {
  return tools.find((tool) => tool.id === id) || null;
}

/**
 * 按名称、分类、简介或关键词过滤工具
 */
export function searchTools(query) {
  const normalized = String(query || '').trim().toLowerCase();
  if (!normalized) {
    return tools;
  }
  return tools.filter((tool) => {
    const haystack = [
      tool.name,
      tool.category,
      tool.description,
      ...(tool.keywords || [])
    ].join(' ').toLowerCase();
    return haystack.includes(normalized);
  });
}
