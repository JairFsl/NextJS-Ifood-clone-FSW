import { ReactNode } from "react";
import { cn } from "@/app/_lib/utils";
import Header from "./header";

interface ListPageProps<T> {
  title: string;
  data: T[];
  renderItem: (item: T) => ReactNode;
  className?: string;
}

/** Page with the header, a title and a grid of items. */
const ListPage = <T,>({
  title,
  data,
  renderItem,
  className,
}: ListPageProps<T>) => {
  return (
    <>
      <Header />
      <div className="mt-7 px-5">
        <h1 className="text-xl font-bold">{title}</h1>
        <div
          className={cn(
            "mt-4 grid min-w-full grid-cols-2 gap-x-3 gap-y-4",
            className,
          )}
        >
          {data.map(renderItem)}
        </div>
      </div>
    </>
  );
};

export default ListPage;
