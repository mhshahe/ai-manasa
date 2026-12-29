import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Phase 1: pass-through. Phase 2: protect /admin and /student with Convex Auth.
export function middleware(_req: NextRequest) {
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*", "/student/:path*"],
};