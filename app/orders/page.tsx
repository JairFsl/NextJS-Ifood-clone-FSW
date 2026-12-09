import { Metadata } from "next";
import ListPage from "@/app/_components/vertical_list";
import { requireSession } from "@/app/_lib/auth";
import { OrderCard, orderCardSelect } from "@/app/_lib/order";
import { db } from "@/app/_lib/prisma";
import { serialize } from "@/app/_lib/serialize";
import OrderItem from "./_components/order_item";

export const metadata: Metadata = { title: "Meus Pedidos" };

const OrdersPage = async () => {
  const session = await requireSession("/orders");
  const userId = session.user.id;
  const [orders, reviews] = await Promise.all([
    db.order.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: orderCardSelect,
    }),
    db.restaurantReview.findMany({
      where: { userId },
      select: { restaurantId: true, rating: true, comment: true },
    }),
  ]);

  const reviewsByRestaurant = new Map(
    reviews.map(({ restaurantId, ...review }) => [restaurantId, review]),
  );

  const renderItem = (order: OrderCard) => (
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
      layout="orders"
    />
  );
};

export default OrdersPage;
