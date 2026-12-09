import { ReactNode } from "react";

interface HorizontalListProps {
  children: ReactNode;
}

/** Row of cards that scrolls sideways. */
const HorizontalList = ({ children }: HorizontalListProps) => (
  <div className="flex gap-4 overflow-x-scroll px-5 [&::-webkit-scrollbar]:hidden">
    {children}
  </div>
);

export default HorizontalList;
