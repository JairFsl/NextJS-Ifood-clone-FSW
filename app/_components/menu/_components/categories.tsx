import Link from "next/link";
import {
  CupSodaIcon,
  FishIcon,
  GrapeIcon,
  IceCreamConeIcon,
  LucideIcon,
  PizzaIcon,
  SandwichIcon,
  UtensilsIcon,
} from "lucide-react";
import { db } from "@/app/_lib/prisma";
import { Button } from "../../ui/button";
import { SheetClose } from "../../ui/sheet";

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  Hambúrgueres: SandwichIcon,
  Lanches: SandwichIcon,
  Pizzas: PizzaIcon,
  Japonesa: FishIcon,
  Sobremesas: IceCreamConeIcon,
  Sucos: GrapeIcon,
  Refrigerantes: CupSodaIcon,
};

/** Side menu links to every category in the database. */
const Categories = async () => {
  const categories = await db.category.findMany({
    select: { id: true, name: true },
    orderBy: { name: "asc" },
  });

  return (
    <nav aria-label="Categorias" className="my-2 flex flex-col gap-3 px-3 py-5">
      {categories.map(({ id, name }) => {
        const Icon = CATEGORY_ICONS[name] ?? UtensilsIcon;

        return (
          <SheetClose key={id} asChild>
            <Button
              variant={"outline"}
              className="flex w-full scale-100 items-center justify-start gap-4 rounded-full border-none transition-transform hover:scale-105 hover:transform hover:transition-transform"
              asChild
            >
              <Link href={`/categories/${id}/products`}>
                <Icon />
                {name}
              </Link>
            </Button>
          </SheetClose>
        );
      })}
    </nav>
  );
};

export default Categories;
