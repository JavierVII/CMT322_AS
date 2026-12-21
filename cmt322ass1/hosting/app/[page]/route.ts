import { portalPage } from '../../lib/portal-pages';
export const dynamic = 'force-dynamic';
export function GET(request: Request) { return portalPage(request); }
