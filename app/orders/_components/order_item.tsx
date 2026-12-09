"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import AddToCartButton from "@/app/_components/add_to_cart_button";
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@/app/_components/ui/avatar";
import { Button } from "@/app/_components/ui/button";
import { Card, CardContent } from "@/app/_components/ui/card";
import { OrderCard } from "@/app/_lib/order";
import { ORDER_STATUSES } from "@/app/_lib/order_status";
import { SavedReview } from "@/app/_lib/review";
import { cn, formatPrice } from "@/app/_lib/utils";
import ReviewDialog from "./review_dialog";

interface OrderItemProps {
  order: OrderCard;
  review: SavedReview | null;
}

const OrderItem = ({ order, review }: OrderItemProps) => {
  const status = ORDER_STATUSES[order.status];
  const items = order.products.map(({ product, quantity }) => ({
    product,
    quantity,
  }));

  return (
    <Card>
      <CardContent className="p-5">
        <div
          className={cn(
            "mb-1 w-32 rounded-full px-1 text-center",
            status.className,
          )}
        >
          <span className="text-sm font-semibold text-white">
            {status.label}
          </span>
        </div>

        <Link
          href={`/restaurants/${order.restaurantId}`}
          className="flex h-10 flex-row items-center justify-between"
        >
          <div className="flex flex-row items-center justify-center gap-2">
            <Avatar className="h-7 w-7">
              <AvatarImage src={order.restaurant.imageUrl} />
              <AvatarFallback>
                <div className="h-6 w-6 animate-pulse rounded-full bg-gray-500"></div>
              </AvatarFallback>
            </Avatar>
            <span className="font-semibold">{order.restaurant.name}</span>
          </div>
          <ChevronRightIcon />
        </Link>

        <div className="my-3 border border-solid"></div>

        <div className="flex flex-col items-center justify-center">
          {order.products.map((product) => (
            <div
              key={product.id}
              className="flex w-full flex-row items-center gap-2"
            >
              <div className="flex h-5 w-5 items-center justify-center rounded-full bg-muted-foreground text-white">
                {product.quantity}
              </div>
              <span className="font-semibold text-muted-foreground">
                {product.product.name}
              </span>
            </div>
          ))}
        </div>

        <div className="my-3 border border-solid"></div>

        <div className="flex flex-row items-center justify-between">
          <span className="font-semibold">
            {formatPrice(Number(order.totalPrice))}
          </span>
          <AddToCartButton items={items}>
            <Button variant={"ghost"}>
              <span className="font-semibold text-primary">
                Adicionar à Sacola
              </span>
            </Button>
          </AddToCartButton>
        </div>

        {order.status === "FINISHED" && (
          <div className="mt-2 flex justify-end border-t pt-2">
            <ReviewDialog
              restaurantId={order.restaurantId}
              restaurantName={order.restaurant.name}
              review={review}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default OrderItem;
