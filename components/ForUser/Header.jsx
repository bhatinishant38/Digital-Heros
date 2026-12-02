"use client";

import { useContext } from "react";
import Image from "next/image";
import { AppContext } from "@/context/AppContext";

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good Morning";
  if (h < 17) return "Good Afternoon";
  return "Good Evening";
};

const Header = ({ user }) => {
  const { profileData } = useContext(AppContext);
  const currentProfile =
    profileData?.id && profileData.id === user.id ? profileData : null;
  const displayUser = currentProfile
    ? {
      name: currentProfile.name || currentProfile.username || user.name || "User",
      image: currentProfile.image || "",
      }
    : user;

  return (
    <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div>
        <h1 className="text-xl font-bold text-gray-900 sm:text-2xl">
          <span className="hidden min-[671px]:inline">
            {getGreeting()}, {displayUser.name} 👋
          </span>
          <span className="min-[671px]:hidden">{getGreeting()} 👋</span>
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          Here&apos;s what&apos;s happening with your account.
        </p>
      </div>

      <div className="flex max-w-full items-center gap-2 max-[670px]:hidden">
        {displayUser.image ? (
          <Image
            src={displayUser.image}
            alt={`${displayUser.name}'s profile`}
            width={36}
            height={36}
            unoptimized
            className="h-9 w-9 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#0B5D3B] text-sm font-semibold text-white">
            {displayUser.name?.[0]?.toUpperCase()}
          </div>
        )}
        <span className="max-w-48 truncate text-sm font-medium text-gray-800">
          {displayUser.name}
        </span>
      </div>
    </header>
  );
};

export default Header;
