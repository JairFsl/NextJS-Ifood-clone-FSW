"use client";

import { ChevronLeftIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { cn } from "@/app/_lib/utils";
import { Button } from "./ui/button";

interface BackButtonProps {
  className?: string;
}

const BackButton = ({ className }: BackButtonProps) => {
  const router = useRouter();

  return (
    <Button
      onClick={() => router.back()}
      size="icon"
      aria-label="Voltar"
      className={cn(
        "rounded-full bg-white text-foreground shadow-sm hover:text-white",
        className,
      )}
    >
      <ChevronLeftIcon />
    </Button>
  );
};

export default BackButton;
