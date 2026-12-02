import { Suspense } from "react";
import Sidebar from "@/components/ForUser/sidebar";

export const metadata = {
  title: 'Dashboard | Mystery Message',
  description: 'Manage your messages and profile link.',
};

export default function DashboardLayout({ children }) {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50 lg:flex-row">
      <Suspense fallback={<div aria-hidden className="hidden h-screen w-60 shrink-0 lg:block" />}>
        <Sidebar />
      </Suspense>
      <div className="min-w-0 flex-1">
        <div className="mx-auto min-h-screen w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8">
          {children}
        </div>
      </div>
    </div>
  );
}