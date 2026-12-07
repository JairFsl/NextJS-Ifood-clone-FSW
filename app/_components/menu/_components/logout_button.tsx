"use client";

import { useContext } from "react";
import { LogOutIcon } from "lucide-react";
import { signOut } from "next-auth/react";
import { CartContext } from "@/app/_context/cart";
import { Button } from "../../ui/button";

/** Signs out and empties the saved cart, so the next person on this browser does not see it. */
const LogOutButton = () => {
  const { clearCart } = useContext(CartContext);

  const handleSignOutClick = () => {
    clearCart();
    signOut();
  };

  return (
    <>
      <div className="mt-2 border border-solid"></div>
      <div className="my-5 flex flex-col gap-4 p-3">
        <Button
          variant={"outline"}
          className="flex w-full scale-100 items-center justify-start gap-4 rounded-full border-none transition-transform hover:scale-105 hover:transform hover:transition-transform"
          onClick={handleSignOutClick}
        >
          <LogOutIcon size={16} />
          Sair da conta
        </Button>
      </div>
    </>
  );
};

export default LogOutButton;
