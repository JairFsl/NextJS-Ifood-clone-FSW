"use client";

import { Category } from "@prisma/client";
import Image from "next/image";
import Link from "next/link";
import { Button } from "./ui/button";

interface CategoryItemProps {
  category: Category;
}

const CategoryItem = ({ category }: CategoryItemProps) => {
  return (
    <Button
      variant={"outline"}
      className="h-10 w-full min-w-full justify-start gap-2 border px-3 shadow-md hover:bg-primary hover:text-white sm:gap-4 sm:px-7"
      asChild
    >
      <Link href={`/categories/${category.id}/products`}>
        <Image
          src={category.imageUrl}
          alt={category.name}
          width={25}
          height={25}
          quality={100}
        />
        <span className="truncate text-left text-sm font-semibold">
          {category.name}
        </span>
      </Link>
    </Button>
  );
};

export default CategoryItem;
