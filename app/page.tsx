import { Suspense } from "react";
import Link from "next/link";
import { ChevronRightIcon } from "lucide-react";
import Banner from "./_components/banner";
import CategoryList from "./_components/category_list";
import Header from "./_components/header";
import HorizontalList from "./_components/horizontal_list";
import Search from "./_components/search";
import HorizontalListSkeleton from "./_components/skeletons/horizontal_list_skeleton";
import { Button } from "./_components/ui/button";

export default async function Home() {
  return (
    <>
      <Header />

      <div className="px-5 pt-6">
        <Search />
      </div>

      <div className="px-5 pt-6">
        <Suspense
          fallback={
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }, (_, index) => (
                <div
                  className="w-full animate-pulse space-y-2 rounded-lg"
                  key={index}
                >
                  <div className="h-10 w-full rounded-md bg-neutral-400/50"></div>
                </div>
              ))}
            </div>
          }
        >
          <CategoryList />
        </Suspense>
      </div>

      <div className="px-5 pt-6">
        <Banner
          url="/homePage/Banner@3.png"
          alt="até 30% de desconto em Pizzas"
        />
      </div>

      <div className="space-y-1 pt-6">
        <div className="flex items-center justify-between px-5">
          <h2 className="text-lg font-semibold">Ofertas recomendadas</h2>
          <Button variant="link" className="px-0 text-primary" asChild>
            <Link href={"/products/recommended"}>
              Ver todos
              <ChevronRightIcon size={16} />
            </Link>
          </Button>
        </div>

        <Suspense fallback={<HorizontalListSkeleton item="product" />}>
          <HorizontalList product={true} />
        </Suspense>
      </div>

      <div className="px-5 pt-6">
        <Banner
          url="/homePage/Banner2@3.png"
          alt="a partir de R$17,90 em Lanches"
        />
      </div>

      <div className="space-y-1 py-6">
        <div className="flex items-center justify-between px-5">
          <h2 className="text-lg font-semibold">Restaurantes recomendados</h2>
          <Button variant="link" className="flex px-0 text-primary" asChild>
            <Link href={"/restaurants/recommended"}>
              Ver todos
              <ChevronRightIcon size={16} />
            </Link>
          </Button>
        </div>

        <Suspense fallback={<HorizontalListSkeleton item="restaurant" />}>
          <HorizontalList restaurant={true} />
        </Suspense>
      </div>
    </>
  );
}
