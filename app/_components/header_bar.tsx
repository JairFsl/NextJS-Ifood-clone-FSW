"use client";

import { ReactNode, useContext, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { MenuIcon, ShoppingBagIcon } from "lucide-react";
import { CartContext } from "@/app/_context/cart";
import Cart from "./cart";
import MenuPage from "./menu/page";
import { Button } from "./ui/button";
import { Sheet, SheetContent } from "./ui/sheet";

interface HeaderBarProps {
  menuCategories: ReactNode;
}

const HeaderBar = ({ menuCategories }: HeaderBarProps) => {
  const { orderInfo } = useContext(CartContext);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isCartOpen, setIsCartOpen] = useState(false);

  return (
    <>
      <div className="flex items-center justify-between px-5 pt-6">
        <Link href={"/"}>
          <Image
            src="/logo.png"
            alt="FSW IFood"
            height={30}
            width={140}
            quality={100}
          />
        </Link>

        <div className="flex items-center gap-1">
          <Button
            size="icon"
            variant="outline"
            aria-label="Abrir sacola"
            className="relative border-none bg-transparent"
            onClick={() => setIsCartOpen(true)}
          >
            <ShoppingBagIcon />
            {orderInfo.quantity > 0 && (
              <span
                data-testid="cart-count"
                className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-primary px-1 text-xs font-semibold text-white"
              >
                {orderInfo.quantity}
              </span>
            )}
          </Button>

          <Button
            size="icon"
            variant="outline"
            aria-label="Abrir menu"
            className="border-none bg-transparent"
            onClick={() => setIsMenuOpen(true)}
          >
            <MenuIcon />
          </Button>
        </div>
      </div>

      <Sheet open={isMenuOpen} onOpenChange={setIsMenuOpen}>
        <SheetContent className="overflow-y-auto sm:max-w-md">
          <MenuPage categories={menuCategories} />
        </SheetContent>
      </Sheet>

      <Cart isOpen={isCartOpen} setOpen={setIsCartOpen} />
    </>
  );
};

export default HeaderBar;
