"use client";

import { ReactNode } from "react";
import { useSession } from "next-auth/react";
import { getInitials } from "@/app/_lib/utils";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/app/_components/ui/avatar";
import LogInButton from "./_components/login_button";
import LogOutButton from "./_components/logout_button";
import RoutesButton from "./_components/routes_button";

interface MenuProps {
  categories: ReactNode;
}

const Menu = ({ categories }: MenuProps) => {
  const { data } = useSession();
  const user = data?.user;
  const displayName = user?.name ?? user?.email;

  return (
    <>
      <h1 className="text-xl font-semibold">Menu</h1>
      <div className="mt-4 flex h-full flex-col">
        {user ? (
          <div className="my-5 flex justify-between">
            <div className="flex items-center gap-3 p-1">
              <Avatar>
                <AvatarImage src={user.image ?? undefined} />
                <AvatarFallback>{getInitials(displayName)}</AvatarFallback>
              </Avatar>

              <div>
                <h3 className="font-semibold">{displayName}</h3>
                <span className="block text-xs text-muted-foreground">
                  {user.email}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <LogInButton />
        )}

        {user && <RoutesButton isAdmin={user.role === "ADMIN"} />}

        <div className="mt-2 border border-solid"></div>

        {categories}

        {user && <LogOutButton />}
      </div>
    </>
  );
};

export default Menu;
