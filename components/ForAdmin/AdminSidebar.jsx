"use client";

import {
  LayoutDashboard,
  Users,
  CreditCard,
  Ticket,
  Heart,
  Trophy,
  ShieldCheck,
  LogOut,
  
  
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { FaDonate } from "react-icons/fa";
FaDonate


const links = [
  {
    href: "/admin/adminDashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    end: true,
  },
  { href: "/admin/adminDashboard/Users", label: "Users", icon: Users },
  {
    href: "/admin/adminDashboard/Charities",
    label: "Charities",
    icon: Heart,
  },{
    href : "/admin/adminDashboard/Donations",
    label : "Donations",
    icon : FaDonate
  },
  {
    href: "/admin/adminDashboard/Subscriptions",
    label: "Subscriptions",
    icon: CreditCard,
  },
  { href: "/admin/adminDashboard/Draws", label: "Draws", icon: Ticket },
  { href: "/admin/adminDashboard/Winners", label: "Winners", icon: Trophy },
];

function NavItem({ href, label, icon: Icon, end, pathname }) {
  const isActive = end
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);

  return (
    <Link
      href={href}
      aria-label={label}
      aria-current={isActive ? "page" : undefined}
      title={label}
      className={`flex items-center justify-center gap-3 rounded-lg px-2 py-2.5 text-sm transition-colors md:justify-start md:px-3 ${
        isActive
          ? "bg-white/15 font-semibold text-white ring-1 ring-white/25"
          : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
      }`}
    >
      <Icon size={18} aria-hidden="true" className="shrink-0" />
      <span className="hidden md:inline">{label}</span>
    </Link>
  );
}

export default function AdminSidebar() {
  const pathname = usePathname();

  return (
    <>
      <aside className="sticky top-0 z-20 hidden h-screen w-60 shrink-0 flex-col overflow-y-auto bg-linear-to-b from-[#0B5D3B] to-[#083F29] px-4 py-6 text-white shadow-lg lg:flex">
        <Link
          href="/admin/adminDashboard"
          className="mb-8 flex items-center gap-2.5 px-2"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15">
            <ShieldCheck size={18} aria-hidden="true" />
          </span>
          <span className="text-lg font-bold tracking-tight">Admin Panel</span>
        </Link>

        <nav aria-label="Admin navigation" className="flex flex-col gap-1">
          {links.map((link) => (
            <NavItem key={link.href} {...link} pathname={pathname} />
          ))}
        </nav>

        <button
          type="button"
          onClick={() => signOut({ redirectTo: "/" })}
          className="mt-auto flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-emerald-100/80 transition-colors hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <LogOut size={18} aria-hidden="true" className="shrink-0" />
          <span>Log out</span>
        </button>
      </aside>

      <nav
        aria-label="Mobile admin navigation"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#083F29] px-2 pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] lg:hidden"
      >
        <div className="flex overflow-x-auto overscroll-x-contain">
          {links.map(({ href, label, icon: Icon }) => {
            const isActive =
              pathname === href || pathname.startsWith(`${href}/`);
            return (
              <Link
                key={href}
                href={href}
                aria-label={label}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-w-[4.25rem] shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center text-[10px] leading-tight ${
                  isActive ? "text-white" : "text-emerald-100/75"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                <span>{label}</span>
              </Link>
            );
          })}
          <button
            type="button"
            onClick={() => signOut({ redirectTo: "/" })}
            aria-label="Log out"
            className="flex min-w-[4.25rem] shrink-0 flex-col items-center gap-1 rounded-lg px-1 py-1.5 text-center text-[10px] leading-tight text-emerald-100/75"
          >
            <LogOut size={18} aria-hidden="true" />
            <span>Log out</span>
          </button>
        </div>
      </nav>
    </>
  );
}
