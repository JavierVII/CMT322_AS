import { env } from 'cloudflare:workers';
import { handleFeedbackRequest } from '../../../server/feedback-api.js';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return handleFeedbackRequest(request, env); }
export function POST(request: Request) { return handleFeedbackRequest(request, env); }
