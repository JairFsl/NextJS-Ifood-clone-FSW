import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { db } from "../_lib/prisma";
import { serialize } from "../_lib/serialize";
import { authOptions } from "../_lib/auth";
import ListPage from "../_components/vertical_list";
import { OrderItemProps } from "../_types/Order/OrderItem";
import OrderItem from "./_components/order_item";

export const metadata: Metadata = { title: "Meus Pedidos" };

const OrdersPage = async () => {
  const session = await getServerSession(authOptions);
  if (!session?.user) {
    return redirect("/");
  }
  const userId = session.user.id;
  const [orders, reviews] = await Promise.all([
    db.order.findMany({
      where: {
        userId,
      },
      orderBy: { createdAt: "desc" },
      include: {
        restaurant: true,
        products: {
          include: {
            product: {
              include: {
                restaurant: true,
              },
            },
          },
        },
      },
    }),
    db.restaurantReview.findMany({
      where: { userId },
      select: { restaurantId: true, rating: true, comment: true },
    }),
  ]);

  const reviewsByRestaurant = new Map(
    reviews.map(({ restaurantId, ...review }) => [restaurantId, review]),
  );

  const renderItem = (order: OrderItemProps) => (
    <OrderItem
      key={order.id}
      order={order}
      review={reviewsByRestaurant.get(order.restaurantId) ?? null}
    />
  );

  return (
    <ListPage
      title="Meus Pedidos"
      emptyMessage="Você ainda não fez nenhum pedido."
      data={serialize(orders)}
      renderItem={renderItem}
      className="flex flex-col"
    />
  );
};

export default OrdersPage;
