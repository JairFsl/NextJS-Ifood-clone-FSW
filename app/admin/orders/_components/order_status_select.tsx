"use client";

import { ChangeEvent, useState } from "react";
import type { OrderStatus } from "@prisma/client";
import { updateOrderStatus } from "@/app/_actions/admin";
import { ORDER_STATUSES } from "@/app/_lib/order_status";

const STATUS_ERROR_MESSAGE = "Não foi possível alterar o status.";

interface OrderStatusSelectProps {
  orderId: string;
  status: OrderStatus;
}

/** Saves the new status as soon as the admin picks it, going back to the saved one on failure. */
const OrderStatusSelect = ({ orderId, status }: OrderStatusSelectProps) => {
  const [value, setValue] = useState(status);
  const [savedStatus, setSavedStatus] = useState(status);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleChange = async (event: ChangeEvent<HTMLSelectElement>) => {
    const nextStatus = event.target.value as OrderStatus;
    setValue(nextStatus);
    setIsSaving(true);
    setErrorMessage(null);

    try {
      const result = await updateOrderStatus({ orderId, status: nextStatus });
      if (!result.ok) throw new Error(result.error);
      setSavedStatus(nextStatus);
    } catch {
      setValue(savedStatus);
      setErrorMessage(STATUS_ERROR_MESSAGE);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-1">
      <select
        aria-label="Status do pedido"
        value={value}
        disabled={isSaving}
        onChange={handleChange}
        className="h-9 rounded-md border border-input bg-background px-2 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
      >
        {Object.entries(ORDER_STATUSES).map(([key, { label }]) => (
          <option key={key} value={key}>
            {label}
          </option>
        ))}
      </select>
      {errorMessage && (
        <p role="alert" className="text-xs text-destructive">
          {errorMessage}
        </p>
      )}
    </div>
  );
};

export default OrderStatusSelect;
