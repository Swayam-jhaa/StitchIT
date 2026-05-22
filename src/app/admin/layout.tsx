import { redirect } from "next/navigation";
import Link from "next/link";
import { getAuthFromRequest } from "@/server/auth";
import { promoteCurrentUserToAdmin } from "@/app/actions/admin";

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
  const isDev = process.env.NODE_ENV === "development";

  if (!isSuperAdmin) {
    if (!isDev) {
      // Production Access Denied (403 Forbidden)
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
              You do not have the required administrative permissions to access this portal.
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

    // Development Access Denied Page (with Promote User to Admin Button)
    return (
      <div className="min-h-screen bg-neutral-950 text-neutral-100 flex flex-col items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full border border-yellow-500/20 bg-neutral-900/60 backdrop-blur-xl p-8 rounded-2xl shadow-2xl text-center space-y-6">
          <div className="w-16 h-16 bg-yellow-500/10 border border-yellow-500/30 text-yellow-500 flex items-center justify-center rounded-full mx-auto text-3xl font-light">
            !
          </div>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold tracking-tight text-neutral-200">
              Admin Access Required
            </h1>
            <p className="text-xs font-mono px-2.5 py-1 bg-neutral-800/80 rounded-md inline-block text-neutral-400">
              Current Role: {authContext.user.role}
            </p>
          </div>
          <p className="text-sm text-neutral-400 leading-relaxed">
            You are logged in as <span className="text-neutral-200 font-medium">{authContext.user.fullName}</span>, but your account role is not <span className="text-yellow-500/90 font-medium">super_admin</span>.
          </p>

          <div className="p-4 rounded-xl bg-yellow-950/20 border border-yellow-500/10 text-xs text-yellow-400/90 leading-normal text-left">
            <strong className="block mb-1 text-yellow-300">Dev Mode Override Enabled:</strong>
            You can bypass this restriction in local development by promoting your current Clerk account to <code className="bg-yellow-950/50 px-1 py-0.5 rounded font-mono text-yellow-200">super_admin</code> in the database.
          </div>

          <form
            action={async () => {
              "use server";
              await promoteCurrentUserToAdmin();
            }}
            className="w-full"
          >
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center px-5 py-3 rounded-xl text-sm font-semibold bg-gradient-to-r from-yellow-500 to-amber-600 hover:from-yellow-400 hover:to-amber-500 text-neutral-950 transition-all duration-200 shadow-lg shadow-amber-950/30 hover:scale-[1.01]"
            >
              Promote to Admin (Dev Only)
            </button>
          </form>

          <div className="pt-2">
            <Link
              href="/"
              className="text-xs text-neutral-500 hover:text-neutral-400 transition-colors underline underline-offset-4"
            >
              Cancel & Return Home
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
