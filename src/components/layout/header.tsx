"use client";

import { Bell, Menu, X } from "lucide-react";
import { useState } from "react";
import { signOut } from "next-auth/react";
import { Heart, LogOut, UserCircle, Settings } from "lucide-react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import type { SessionUser } from "@/types";

interface HeaderProps {
  user: SessionUser;
  title?: string;
}

export function Header({ user, title }: HeaderProps) {
  const [showUserMenu, setShowUserMenu] = useState(false);

  function getRoleBadge(role: string) {
    switch (role) {
      case "PATIENT":
        return { label: "Patient", className: "bg-primary-100 text-primary-700" };
      case "CAREGIVER":
        return { label: "Caregiver", className: "bg-secondary-100 text-secondary-700" };
      case "ADMIN":
        return { label: "Admin", className: "bg-slate-200 text-slate-700" };
      default:
        return { label: role, className: "bg-slate-100 text-slate-600" };
    }
  }

  const roleBadge = getRoleBadge(user.role);

  return (
    <header className="sticky top-0 z-30 h-16 lg:h-18 bg-white/80 backdrop-blur-md border-b border-slate-200">
      <div className="h-full flex items-center justify-between px-4 lg:px-8">
        {/* Mobile Logo */}
        <div className="flex items-center gap-2.5 lg:hidden">
          <div className="w-9 h-9 rounded-lg bg-primary-600 flex items-center justify-center">
            <Heart className="w-5 h-5 text-white" fill="currentColor" />
          </div>
          <span className="text-lg font-bold text-slate-900">MediCare</span>
        </div>

        {/* Page Title — Desktop */}
        <div className="hidden lg:block">
          {title && (
            <h1 className="text-xl font-bold text-slate-900">{title}</h1>
          )}
        </div>

        {/* Right actions */}
        <div className="flex items-center gap-2">
          {/* Notifications */}
          <Link
            href={`/${user.role.toLowerCase()}/notifications`}
            className="relative w-10 h-10 rounded-xl flex items-center justify-center hover:bg-slate-100 transition-colors"
            aria-label="Notifications"
          >
            <Bell className="w-5 h-5 text-slate-500" />
          </Link>

          {/* User menu */}
          <div className="relative">
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2 px-2 py-1.5 rounded-xl hover:bg-slate-100 transition-colors min-h-0"
              aria-label="User menu"
            >
              <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-semibold text-xs">
                {user.name
                  .split(" ")
                  .map((n) => n[0])
                  .join("")
                  .toUpperCase()
                  .slice(0, 2)}
              </div>
              <span className="hidden md:inline text-sm font-medium text-slate-700">
                {user.name.split(" ")[0]}
              </span>
            </button>

            {/* Dropdown */}
            {showUserMenu && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setShowUserMenu(false)}
                />
                <div className="absolute right-0 top-full mt-2 w-64 bg-white rounded-2xl shadow-lg border border-slate-200 z-50 overflow-hidden animate-fade-in">
                  <div className="p-4 border-b border-slate-100">
                    <p className="text-sm font-semibold text-slate-900">
                      {user.name}
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">{user.email}</p>
                    <span
                      className={cn(
                        "inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-2",
                        roleBadge.className
                      )}
                    >
                      {roleBadge.label}
                    </span>
                  </div>
                  <div className="p-2">
                    <Link
                      href={`/${user.role.toLowerCase()}/profile`}
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-slate-50 transition-colors"
                    >
                      <UserCircle className="w-4 h-4" />
                      <span>Profile</span>
                    </Link>
                    <button
                      onClick={() => signOut({ callbackUrl: "/login" })}
                      className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm text-slate-600 hover:bg-destructive-50 hover:text-destructive-600 transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
