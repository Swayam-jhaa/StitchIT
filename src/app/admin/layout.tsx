import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthFromRequest } from "@/server/auth";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const authContext = await getAuthFromRequest();

  if (!authContext) {
    redirect(`/login?redirect=/admin`);
  }

  const isSuperAdmin = authContext.user.role === "super_admin";

  if (!isSuperAdmin) {
    // Access Denied — same in dev and production. No self-promotion.
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col items-center justify-center p-6">
        <div className="max-w-md w-full border border-neutral-800 bg-neutral-900/50 backdrop-blur-xl p-8 rounded-2xl shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 bg-red-950/50 border border-red-500/30 text-red-400 flex items-center justify-center rounded-full mx-auto text-3xl">
            ✕
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-neutral-200">
            Access Denied
          </h1>
          <p className="text-sm text-neutral-400 leading-relaxed">
            You do not have the required administrative permissions to access
            this portal. Contact a system administrator if you believe this is
            an error.
          </p>
          <div className="pt-4 border-t border-neutral-800">
            <Link
              href="/"
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl text-sm font-medium bg-neutral-800 hover:bg-neutral-700 text-neutral-200 transition-colors shadow-lg"
            >
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  // Render Admin Portal Layout
  return (
    <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col font-sans">
      {/* Admin Navbar */}
      <header className="border-b border-neutral-900 bg-neutral-950/80 backdrop-blur-md sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <span className="text-xl font-bold bg-gradient-to-r from-amber-400 via-yellow-500 to-amber-600 bg-clip-text text-transparent tracking-wider uppercase">
              StitchIT
            </span>
            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400">
              Admin Portal
            </span>
          </div>
          <div className="flex items-center space-x-4">
            <div className="text-right hidden sm:block">
              <p className="text-xs text-neutral-400">Logged in as</p>
              <p className="text-sm font-medium text-neutral-200">{authContext.user.fullName}</p>
            </div>
            <Link
              href="/"
              className="text-xs px-3 py-1.5 rounded-lg border border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900/50 transition-all"
            >
              Back to Store
            </Link>
          </div>
        </div>
      </header>

      {/* Main Admin Area */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>
    </div>
  );
}
