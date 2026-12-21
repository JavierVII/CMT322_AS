import home from '../site-pages/index.html?raw';
import project from '../site-pages/project.html?raw';
import announcements from '../site-pages/announcements.html?raw';
import map from '../site-pages/map.html?raw';
import directory from '../site-pages/directory.html?raw';
import feedback from '../site-pages/feedback.html?raw';
import track from '../site-pages/track.html?raw';
import admin from '../site-pages/admin.html?raw';
import login from '../site-pages/login.html?raw';
import account from '../site-pages/account.html?raw';

const pages: Record<string, string> = { index: home, project, announcements, map, directory, feedback, track, admin, login, account };
export function portalPage(request: Request) {
  const url = new URL(request.url);
  const name = url.pathname.replace(/^\//, '').replace(/\/$/, '').replace(/\.html$/, '') || 'index';
  if (!Object.hasOwn(pages, name)) return new Response('Page not found', { status: 404 });
  const canonical = name === 'index' ? '/' : `/${name}`;
  if (url.pathname !== canonical) {
    url.pathname = canonical;
    return Response.redirect(url.href, 307);
  }
  return new Response(pages[name], { headers: {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'Referrer-Policy': 'no-referrer',
    'X-Content-Type-Options': 'nosniff',
    ...(['admin', 'login', 'account'].includes(name) ? { 'X-Robots-Tag': 'noindex, nofollow', 'X-Frame-Options': 'DENY' } : {})
  }});
}
