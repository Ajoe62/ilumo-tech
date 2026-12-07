// POST /admin/logout: ends the admin session.
import type { APIRoute } from "astro";
import { endSession } from "../../lumi/admin/auth";

export const prerender = false;

export const POST: APIRoute = ({ cookies, redirect }) => {
  endSession(cookies);
  return redirect("/admin/login");
};
