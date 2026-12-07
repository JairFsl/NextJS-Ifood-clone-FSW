import ProductCardSkeleton from "./product_card_skeleton";

/** Loading state of the restaurant and product pages: picture, details and a product list. */
const DetailsPageSkeleton = () => (
  <div aria-busy="true">
    <div className="md:grid md:grid-cols-2 md:gap-6 md:px-5 md:pt-6">
      <div className="h-[250px] w-full animate-pulse bg-neutral-400/50 md:h-[360px] md:rounded-2xl"></div>
      <div className="relative z-20 mt-[-20px] space-y-4 rounded-t-3xl bg-white p-5 md:mt-0">
        <div className="h-8 w-2/3 animate-pulse rounded-md bg-neutral-400/50"></div>
        <div className="h-5 w-1/3 animate-pulse rounded-md bg-neutral-400/50"></div>
        <div className="h-24 w-full animate-pulse rounded-3xl bg-neutral-400/50"></div>
      </div>
    </div>
    <div className="flex gap-4 overflow-x-hidden px-5">
      {Array.from({ length: 3 }, (_, index) => (
        <ProductCardSkeleton key={index} />
      ))}
    </div>
  </div>
);

export default DetailsPageSkeleton;
