import Link from "next/link";
import { BrandMark } from "@/components/BrandMark";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#F6F7F9] px-6 text-center">
      <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md w-full shadow-xs">
        <div className="flex justify-center mb-5">
          <BrandMark theme="light" />
        </div>
        <p className="text-xs font-mono uppercase tracking-wider text-slate-500 mb-2">404</p>
        <h1 className="text-xl font-semibold text-[#0B1220] mb-2">Page not found</h1>
        <p className="text-sm text-slate-600 mb-6">
          That page does not exist. Head back to the home page or open the live Base LP desk.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-[#0B1220] hover:bg-slate-50 transition-colors"
          >
            Back to home
          </Link>
          <Link
            href="/app"
            className="px-4 py-2.5 rounded-lg bg-[#0052FF] text-white text-sm font-medium hover:bg-[#0045D8] transition-colors"
          >
            Open Live Desk
          </Link>
        </div>
      </div>
    </div>
  );
}
