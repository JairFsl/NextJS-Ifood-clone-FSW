"use server";

import { OrderStatus } from "@prisma/client";
import { getServerSession } from "next-auth";
import { revalidatePath } from "next/cache";
import { authOptions, isAdmin } from "@/app/_lib/auth";
import { isOrderStatus } from "@/app/_lib/order_status";
import { db } from "@/app/_lib/prisma";

interface UpdateOrderStatusInput {
  orderId: string;
  status: OrderStatus;
}

export type UpdateOrderStatusResult =
  | { ok: true }
  | {
      ok: false;
      error:
        | "UNAUTHENTICATED"
        | "FORBIDDEN"
        | "INVALID_STATUS"
        | "INVALID_ORDER";
    };

/** Lets an admin move any order to another status; everyone else is refused. */
export const updateOrderStatus = async ({
  orderId,
  status,
}: UpdateOrderStatusInput): Promise<UpdateOrderStatusResult> => {
  const session = await getServerSession(authOptions);
  if (!session?.user) return { ok: false, error: "UNAUTHENTICATED" };
  if (!isAdmin(session)) return { ok: false, error: "FORBIDDEN" };

  if (!isOrderStatus(status)) return { ok: false, error: "INVALID_STATUS" };
  if (typeof orderId !== "string" || !orderId) {
    return { ok: false, error: "INVALID_ORDER" };
  }

  const { count } = await db.order.updateMany({
    where: { id: orderId },
    data: { status },
  });
  if (count === 0) return { ok: false, error: "INVALID_ORDER" };

  revalidatePath("/admin/orders");
  revalidatePath("/orders");
  return { ok: true };
};
