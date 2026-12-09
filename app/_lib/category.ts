import { cache } from "react";
import { db } from "@/app/_lib/prisma";

/** Every category in alphabetical order, queried once per request. */
export const getCategories = cache(() =>
  db.category.findMany({
    select: { id: true, name: true, imageUrl: true },
    orderBy: { name: "asc" },
  }),
);
