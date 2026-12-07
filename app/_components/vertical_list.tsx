import { ReactNode } from "react";
import { cn } from "@/app/_lib/utils";
import Header from "./header";

export const LIST_LAYOUTS = {
  products: "grid-cols-2 sm:grid-cols-3 lg:grid-cols-4",
  restaurants: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
  orders: "grid-cols-1 lg:grid-cols-2",
};

export type ListLayout = keyof typeof LIST_LAYOUTS;

interface ListPageProps<T> {
  title: string;
  data: T[];
  renderItem: (item: T) => ReactNode;
  emptyMessage?: string;
  layout?: ListLayout;
}

/** Page with the header, a title and a grid of items, or a message when there are none. */
const ListPage = <T,>({
  title,
  data,
  renderItem,
  emptyMessage = "Nenhum item encontrado.",
  layout = "products",
}: ListPageProps<T>) => {
  return (
    <>
      <Header />
      <div className="mt-7 px-5">
        <h1 className="text-xl font-bold">{title}</h1>
        {data.length > 0 ? (
          <div
            className={cn(
              "mt-4 grid min-w-full gap-x-3 gap-y-4",
              LIST_LAYOUTS[layout],
            )}
          >
            {data.map(renderItem)}
          </div>
        ) : (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            {emptyMessage}
          </p>
        )}
      </div>
    </>
  );
};

export default ListPage;
