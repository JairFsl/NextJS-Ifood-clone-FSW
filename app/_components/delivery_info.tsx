import { AlarmClockIcon, BikeIcon } from "lucide-react";
import { cn, formatPrice } from "@/app/_lib/utils";
import { Card } from "./ui/card";

interface DeliveryInfoProps {
  deliveryFee: number;
  deliveryTimeMinutes: number;
  className?: string;
}

/** Card with the delivery fee and time of a restaurant. */
const DeliveryInfo = ({
  deliveryFee,
  deliveryTimeMinutes,
  className,
}: DeliveryInfoProps) => (
  <Card
    className={cn(
      "mx-5 flex flex-row items-center justify-around border border-solid border-gray-200 shadow-md",
      className,
    )}
  >
    <div className="flex-col">
      <div className="flex items-center gap-2">
        Entrega
        <BikeIcon size={16} className="text-primary" />
      </div>
      <div className="text-center font-bold">
        {deliveryFee > 0 ? formatPrice(deliveryFee) : "Grátis"}
      </div>
    </div>

    <div className="flex-col">
      <div className="flex items-center gap-2">
        Entrega
        <AlarmClockIcon size={16} className="text-primary" />
      </div>
      <div className="text-center font-bold">{deliveryTimeMinutes} min</div>
    </div>
  </Card>
);

export default DeliveryInfo;
