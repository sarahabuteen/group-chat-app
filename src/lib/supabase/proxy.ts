import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { supabasePublishableKey, supabaseUrl } from "./env";

// Refreshes the auth session on each request and passes the new cookies to
// both the server components and the browser.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Until Supabase is configured, let requests through so the app still runs.
  if (!supabaseUrl || !supabasePublishableKey) return response;

  const supabase = createServerClient(supabaseUrl, supabasePublishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // Don't run code between createServerClient and getClaims: it's what
  // refreshes the token.
  const { data } = await supabase.auth.getClaims();
  const signedIn = Boolean(data?.claims?.sub);
  const { pathname } = request.nextUrl;

  // A first check, for a fast redirect. The real protection is the session
  // read on each page and row-level security in the database.
  const isProtected = PROTECTED.some(
    (path) => pathname === path || pathname.startsWith(`${path}/`),
  );
  // Remember where they were going (an invite link, say) for after sign-in.
  if (isProtected && !signedIn)
    return redirectTo(
      "/sign-in",
      request,
      response,
      pathname === "/app" ? undefined : pathname,
    );
  if (AUTH_PAGES.includes(pathname) && signedIn)
    return redirectTo("/app", request, response);

  return response;
}

const PROTECTED = ["/app"];
const AUTH_PAGES = ["/sign-in", "/sign-up"];

// Carries over any refreshed session cookies, so they aren't lost.
function redirectTo(
  path: string,
  request: NextRequest,
  from: NextResponse,
  next?: string,
) {
  const url = request.nextUrl.clone();
  url.pathname = path;
  url.search = "";
  if (next) url.searchParams.set("next", next);
  const redirect = NextResponse.redirect(url);
  from.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
  return redirect;
}
