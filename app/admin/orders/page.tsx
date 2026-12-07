import { Metadata } from "next";
import { getServerSession } from "next-auth";
import { notFound } from "next/navigation";
import Header from "@/app/_components/header";
import { Card, CardContent } from "@/app/_components/ui/card";
import { authOptions, isAdmin } from "@/app/_lib/auth";
import { db } from "@/app/_lib/prisma";
import { formatPrice } from "@/app/_lib/utils";
import OrderStatusSelect from "./_components/order_status_select";

const ORDERS_LIMIT = 100;

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

export const metadata: Metadata = {
  title: "Painel de pedidos",
  robots: { index: false },
};

/** Admin view of the latest orders of every customer; other users get a not found page. */
const AdminOrdersPage = async () => {
  const session = await getServerSession(authOptions);
  if (!isAdmin(session)) notFound();

  const orders = await db.order.findMany({
    orderBy: { createdAt: "desc" },
    take: ORDERS_LIMIT,
    select: {
      id: true,
      status: true,
      createdAt: true,
      totalPrice: true,
      restaurant: { select: { name: true } },
      user: { select: { name: true, email: true } },
      products: {
        select: {
          id: true,
          quantity: true,
          product: { select: { name: true } },
        },
      },
    },
  });

  return (
    <>
      <Header />
      <div className="mt-7 px-5 pb-10">
        <h1 className="text-xl font-bold">Painel de pedidos</h1>
        <p className="text-sm text-muted-foreground">
          Últimos {ORDERS_LIMIT} pedidos de todos os clientes.
        </p>

        {orders.length === 0 ? (
          <p className="mt-10 text-center text-sm text-muted-foreground">
            Nenhum pedido feito ainda.
          </p>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
            {orders.map((order) => (
              <Card key={order.id} data-testid="admin-order">
                <CardContent className="flex flex-col gap-3 p-5">
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="font-semibold">{order.restaurant.name}</h2>
                      <p className="text-xs text-muted-foreground">
                        {order.user.name ?? order.user.email} ·{" "}
                        {dateFormatter.format(order.createdAt)}
                      </p>
                    </div>
                    <OrderStatusSelect
                      orderId={order.id}
                      status={order.status}
                    />
                  </div>

                  <ul className="text-sm text-muted-foreground">
                    {order.products.map(({ id, quantity, product }) => (
                      <li key={id}>
                        {quantity}x {product.name}
                      </li>
                    ))}
                  </ul>

                  <span className="font-semibold">
                    {formatPrice(Number(order.totalPrice))}
                  </span>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </>
  );
};

export default AdminOrdersPage;
