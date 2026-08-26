import { auth } from "@/lib/auth";
import { NextResponse } from "next/server";

// Routes that don't require authentication
const publicRoutes = ["/", "/login", "/signup"];

// Role-based route prefixes
const roleRoutes: Record<string, string> = {
  "/patient": "PATIENT",
  "/caregiver": "CAREGIVER",
  "/admin": "ADMIN",
};

export default auth((req) => {
  const { nextUrl } = req;
  const isAuthenticated = !!req.auth;
  const pathname = nextUrl.pathname;

  // Allow API routes and static assets
  if (
    pathname.startsWith("/api") ||
    pathname.startsWith("/_next") ||
    pathname.startsWith("/favicon") ||
    pathname.includes(".")
  ) {
    return NextResponse.next();
  }

  // Check if current route is public
  const isPublicRoute = publicRoutes.some(
    (route) => pathname === route
  );

  // Redirect authenticated users away from auth pages
  if (isAuthenticated && isPublicRoute) {
    const role = req.auth?.user?.role;
    if (role) {
      const dashboardPath = getDashboardForRole(role);
      return NextResponse.redirect(new URL(dashboardPath, nextUrl));
    }
  }

  // Redirect unauthenticated users to login
  if (!isAuthenticated && !isPublicRoute) {
    const loginUrl = new URL("/login", nextUrl);
    loginUrl.searchParams.set("callbackUrl", pathname);
    return NextResponse.redirect(loginUrl);
  }

  // Role-based route protection
  if (isAuthenticated) {
    const userRole = req.auth?.user?.role;

    for (const [prefix, requiredRole] of Object.entries(roleRoutes)) {
      if (pathname.startsWith(prefix) && userRole !== requiredRole) {
        // User is trying to access a route for a different role
        const dashboardPath = getDashboardForRole(userRole || "PATIENT");
        return NextResponse.redirect(new URL(dashboardPath, nextUrl));
      }
    }
  }

  return NextResponse.next();
});

function getDashboardForRole(role: string): string {
  switch (role) {
    case "PATIENT":
      return "/patient/dashboard";
    case "CAREGIVER":
      return "/caregiver/dashboard";
    case "ADMIN":
      return "/admin/dashboard";
    default:
      return "/login";
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
