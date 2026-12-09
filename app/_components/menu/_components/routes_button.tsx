"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CircleUserIcon,
  ClipboardListIcon,
  HeartIcon,
  HomeIcon,
  LucideIcon,
  ReceiptTextIcon,
} from "lucide-react";
import { cn } from "@/app/_lib/utils";
import { Button } from "../../ui/button";

interface Route {
  href: string;
  label: string;
  Icon: LucideIcon;
}

const ROUTES: Route[] = [
  { href: "/", label: "Home", Icon: HomeIcon },
  { href: "/orders", label: "Meus Pedidos", Icon: ReceiptTextIcon },
  {
    href: "/favoriteRestaurants",
    label: "Restaurantes Favoritos",
    Icon: HeartIcon,
  },
  { href: "/account", label: "Minha conta", Icon: CircleUserIcon },
];

const ADMIN_ROUTE: Route = {
  href: "/admin/orders",
  label: "Painel de pedidos",
  Icon: ClipboardListIcon,
};

interface RoutesButtonProps {
  isAdmin: boolean;
}

/** Signed-in user's pages, plus the orders panel for admins; the current page is highlighted. */
const RoutesButton = ({ isAdmin }: RoutesButtonProps) => {
  const pathName = usePathname();
  const routes = isAdmin ? [...ROUTES, ADMIN_ROUTE] : ROUTES;

  return (
    <>
      <div className="border border-solid"></div>
      <div className="my-5 flex flex-col gap-4 p-3">
        {routes.map(({ href, label, Icon }) => {
          const isCurrent = pathName === href;

          return (
            <Button
              key={href}
              variant={isCurrent ? "default" : "outline"}
              className={cn(
                "flex w-full scale-100 items-center justify-start gap-4 rounded-full transition-transform hover:scale-105 hover:transform hover:transition-transform",
                !isCurrent && "border-none",
              )}
              asChild
            >
              <Link href={href}>
                <Icon className="shrink-0" />
                <span>{label}</span>
              </Link>
            </Button>
          );
        })}
      </div>
    </>
  );
};

export default RoutesButton;
