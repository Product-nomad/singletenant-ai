// /.well-known/security.txt (RFC 9116). Expires is six months after the build, so it renews with each deploy.
import { securityTxt } from '../../lib/security-txt.mjs';

export const GET = () =>
  new Response(securityTxt(new Date()), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
