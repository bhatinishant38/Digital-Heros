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
  Menu,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut } from "next-auth/react";
import { useState } from "react";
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
    href : "/admin/adminDashboard/donations",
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
  const [menuOpen, setMenuOpen] = useState(false);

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
        className="sticky top-0 z-30 w-full border-b border-white/10 bg-[#083F29] px-4 py-3 text-white lg:hidden"
      >
        <div className="flex items-center justify-between">
          <Link
            href="/admin/adminDashboard"
            className="flex items-center gap-2 font-semibold"
          >
            <ShieldCheck size={19} aria-hidden="true" />
            Admin Panel
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-admin-menu"
            aria-label={menuOpen ? "Close admin menu" : "Open admin menu"}
            className="flex h-10 w-10 items-center justify-center rounded-lg text-emerald-50 hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {menuOpen && (
          <div
            id="mobile-admin-menu"
            className="mt-3 flex flex-col gap-1 border-t border-white/10 pt-3"
          >
            {links.map(({ href, label, icon: Icon, end }) => {
              const isActive = end
                ? pathname === href
                : pathname === href || pathname.startsWith(`${href}/`);
              return (
                <Link
                  key={href}
                  href={href}
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setMenuOpen(false)}
                  className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm ${
                    isActive
                      ? "bg-white/15 font-semibold text-white"
                      : "text-emerald-100/80 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <Icon size={18} aria-hidden="true" />
                  {label}
                </Link>
              );
            })}
            <button
              type="button"
              onClick={() => signOut({ redirectTo: "/" })}
              className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm text-emerald-100/80 hover:bg-white/10 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <LogOut size={18} aria-hidden="true" />
              Log out
            </button>
          </div>
        )}
      </nav>
    </>
  );
}
