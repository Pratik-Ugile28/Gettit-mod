import { Hono } from 'hono';
import type { MenuItemRequest, UiResponse } from '@devvit/web/shared';
import { analyzeThread } from '../core/threadAnalysis';
import type { ThreadAnalysisResult } from '../core/threadAnalysis';
import { isT3 } from '@devvit/shared-types/tid.js';

export const menu = new Hono();

function getRiskEmoji(risk: string): string {
  return ({ LOW: '🟢', MEDIUM: '🟡', HIGH: '🔴' } as Record<string, string>)[risk] ?? '⚪';
}

function truncate(text: string, maxLen: number): string {
  return text.length > maxLen ? text.slice(0, maxLen - 1) + '…' : text;
}

menu.post('/analyze-thread', async (c) => {
  const request = await c.req.json<MenuItemRequest>();

  if (!isT3(request.targetId)) {
    return c.json<UiResponse>({ showToast: 'Invalid Reddit post ID.' }, 200);
  }

  const result = await analyzeThread({ postId: request.targetId });

  if (!result.success) {
    return c.json<UiResponse>({ showToast: result.message }, 200);
  }

  const r = result as ThreadAnalysisResult;

  const riskDisplay = `${getRiskEmoji(r.risk)} ${r.risk}`;

  const topicsDisplay    = r.topics.length > 0    ? truncate(r.topics.join(', '), 50)    : 'None';
  const concernsDisplay  = r.concerns.length > 0  ? truncate(r.concerns.join(', '), 60)  : 'None';
  const flaggedDisplay   = r.flaggedTerms.length > 0 ? truncate(r.flaggedTerms.join(', '), 40) : 'None';

  return c.json<UiResponse>(
    {
      showForm: {
        name: 'analysisResult',
        form: {
          title: '🛡️ AI Moderation Analysis',
          fields: [
            {
              type: 'string',
              name: 'risk',
              label: '🎯 Risk Level',
              defaultValue: riskDisplay,
            },
            {
              type: 'string',
              name: 'summary',
              label: '📋 Summary',
              defaultValue: truncate(r.summary, 70),
            },
            {
              type: 'string',
              name: 'recommendation',
              label: '📌 Recommendation',
              defaultValue: truncate(r.recommendation, 70),
            },
            {
              type: 'string',
              name: 'concerns',
              label: '⚠️ Concerns',
              defaultValue: concernsDisplay,
            },
            {
              type: 'string',
              name: 'topics',
              label: '🏷️ Topics',
              defaultValue: topicsDisplay,
            },
            {
              type: 'string',
              name: 'flaggedTerms',
              label: '🚩 Flagged Terms',
              defaultValue: flaggedDisplay,
            },
            {
              type: 'string',
              name: 'commentCount',
              label: '💬 Comments Analyzed',
              defaultValue: `${r.totalComments} comments`,
            },
          ],
          acceptLabel: 'Close',
        },
      },
    },
    200
  );
});
