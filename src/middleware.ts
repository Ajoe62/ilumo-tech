// Protects the Lumi admin pages: anything under /admin needs a signed-in session,
// except the sign-in page itself.

import { defineMiddleware } from "astro:middleware";
import { hasSession } from "./lumi/admin/auth";
import { getLumiServer } from "./lumi/server";

export const onRequest = defineMiddleware(async (context, next) => {
  const { pathname } = context.url;
  const isAdmin = pathname === "/admin" || pathname.startsWith("/admin/");
  if (!isAdmin || pathname === "/admin/login" || context.isPrerendered) {
    return next();
  }

  const { env } = getLumiServer();
  if (!hasSession(context.cookies, env.adminPassword)) {
    return context.redirect(`/admin/login?next=${encodeURIComponent(pathname + context.url.search)}`);
  }

  const response = await next();
  // Admin pages are private: never cache them, never index them.
  response.headers.set("Cache-Control", "no-store");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
});
