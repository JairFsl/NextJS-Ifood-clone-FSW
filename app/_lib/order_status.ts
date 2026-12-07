import type { OrderStatus } from "@prisma/client";

/** Label and badge color of each order status, in the order an order goes through them. */
export const ORDER_STATUSES: Record<
  OrderStatus,
  { label: string; className: string }
> = {
  CONFIRMED: { label: "Confirmado", className: "bg-[#4CAF50]" },
  PREPARING: { label: "Preparando", className: "bg-[#FFEB3B]" },
  DELIVERING: { label: "Em transporte", className: "bg-[#2196F3]" },
  FINISHED: { label: "Finalizado", className: "bg-[#9E9E9E]" },
  CANCELED: { label: "Cancelado", className: "bg-[#F44336]" },
};

export const isOrderStatus = (value: unknown): value is OrderStatus =>
  typeof value === "string" && Object.hasOwn(ORDER_STATUSES, value);
