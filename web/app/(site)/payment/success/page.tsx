import Link from "next/link";
import { CircleCheck } from "lucide-react";

type Props = {
  searchParams: Promise<{ tran_id?: string; status?: string }>;
};

export default async function PaymentSuccessPage({ searchParams }: Props) {
  const params = await searchParams;
  const tranId = params?.tran_id;

  return (
    <main className="preorder-surface min-h-screen bg-[#F6EDEE] text-[#171717]">
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-[#EAF6EF] text-[#2E8B57] ring-8 ring-[#2E8B57]/10">
          <CircleCheck className="size-8" aria-hidden />
        </div>
        <p className="mt-5 text-sm font-semibold tracking-[0.16em] text-[#2E8B57] uppercase">
          Payment
        </p>
        <h1 className="mt-2 text-3xl font-bold tracking-tight">Payment successful</h1>
        <p className="mx-auto mt-3 max-w-lg text-[#171717]/70">
          Your payment was completed. Your order status will be updated once the payment is
          confirmed by the server.
        </p>
        {tranId ? (
          <p className="mt-4 text-sm text-[#171717]/60">
            Transaction ID: <span className="font-medium text-[#171717]">{tranId}</span>
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/dashboard/user/orders"
            className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2E8B57] px-5 text-sm font-medium text-white hover:bg-[#246F46]"
          >
            View my pre-orders
          </Link>
          <Link
            href="/batches"
            className="inline-flex h-11 items-center justify-center rounded-xl border border-[#2E8B57]/25 bg-white px-5 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
          >
            Browse batches
          </Link>
        </div>
        <p className="mt-5 text-xs leading-relaxed text-[#171717]/50">
          Final payment confirmation is handled by the server.
        </p>
      </div>
    </main>
  );
}
