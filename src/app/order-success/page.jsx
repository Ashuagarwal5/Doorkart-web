import { pageSection } from "@/lib/ui";
import { OrderSuccess } from "@/components/orders";
export const metadata = {
  title: "Order confirmation",
  robots: { index: false, follow: false },
};
export default function Success() {
  return (
    <div className={pageSection}>
      <OrderSuccess />
    </div>
  );
}
