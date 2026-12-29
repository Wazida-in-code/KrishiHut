import Link from "next/link";
import { CircleAlert } from "lucide-react";

type Props = {
  searchParams: Promise<{ tran_id?: string; batch_id?: string }>;
};

export default async function PaymentCancelPage({ searchParams }: Props) {
  const params = await searchParams;
  const tranId = params?.tran_id;
  const batchId = params?.batch_id;
  const batchHref = batchId ? `/batches/${encodeURIComponent(batchId)}` : "/batches";

  return (
        <main className="preorder-surface min-h-screen bg-[#F6EDEE] px-4 py-14 text-[#171717] sm:px-6">
          <div className="mx-auto max-w-2xl rounded-3xl border border-[#E4DAD9] bg-white p-7 text-center shadow-[0_18px_50px_-28px_rgba(23,23,23,0.3)] sm:p-10">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-amber-50 text-amber-600 ring-8 ring-amber-100">
              <CircleAlert className="size-8" aria-hidden />
            </div>
            <p className="mt-5 text-sm font-semibold tracking-[0.16em] text-amber-700 uppercase">
              Payment
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight">Payment cancelled</h1>
              <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[#171717]/70 sm:text-base">
                Nothing was charged. You cancelled the payment, so your order was not confirmed and no
                stock was reserved.
              </p>
              {tranId ? (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-[#E4DAD9] bg-[#FBF8F7] p-4">
            <p className="text-xs font-medium tracking-wide text-[#171717]/50 uppercase">
              Transaction ID
            </p>
            <p className="mt-1 break-all font-mono text-sm font-medium text-[#171717]">{tranId}</p>
          </div>
              ) : null}
                <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                  <Link
                    href={batchHref}
                    className="inline-flex h-11 items-center justify-center rounded-xl bg-[#2E8B57] px-6 text-sm font-medium text-white hover:bg-[#246F46]"
                  >
                    {batchId ? "Back to batch" : "Browse batches"}
                  </Link>
                  <Link
                    href="/dashboard/user/orders"
                    className="inline-flex h-11 items-center justify-center rounded-xl border border-[#2E8B57]/25 bg-white px-6 text-sm font-medium text-[#2E8B57] hover:bg-[#F3FAF6]"
                  >
                    My Orders
                  </Link>
                </div>
              </div>
            </main>
            );
}
