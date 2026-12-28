import { paymentsCollection, type PaymentStatus } from "./payment.model.ts";

export type AdminTransactionItem = {
  _id: unknown;
  tranId: string;
  buyerEmail: string;
  buyerName: string;
  operatorEmail: string;
  cropName: string;
  amount: number;
  currency: string;
  method: string;
  status: PaymentStatus;
  createdAt: Date;
  orderId: unknown;
  batchId: unknown;
};

export type AdminTransactionsResult = {
  items: AdminTransactionItem[];
  totalValidRevenueBdt: number;
  total: number;
};

function normalizeStatus(value: unknown): PaymentStatus | null {
  if (typeof value !== "string") return null;
  const v = value.trim().toUpperCase();
  if (v === "VALID" || v === "FAILED" || v === "CANCELLED") return v;
  // Accept doc-style "success" as VALID for convenience.
  if (v === "SUCCESS") return "VALID";
  return null;
}

export async function listAdminTransactions(params: {
  status?: unknown;
}): Promise<AdminTransactionsResult> {
  const status = normalizeStatus(params.status);
  const match = status ? { status } : {};

  const [items, revenueRows] = await Promise.all([
    paymentsCollection
      .aggregate<AdminTransactionItem>([
        { $match: match },
        { $sort: { createdAt: -1 } },
        {
          $lookup: {
            from: "orders",
            localField: "orderId",
            foreignField: "_id",
            as: "order",
          },
        },
        { $addFields: { order: { $arrayElemAt: ["$order", 0] } } },
        {
          $project: {
            tranId: 1,
            buyerEmail: 1,
            buyerName: { $ifNull: ["$order.buyerName", ""] },
            operatorEmail: 1,
            cropName: 1,
            amount: 1,
            currency: { $ifNull: ["$currency", "BDT"] },
            method: { $ifNull: ["$cardType", ""] },
            status: 1,
            createdAt: 1,
            orderId: 1,
            batchId: 1,
          },
        },
      ])
      .toArray(),
    paymentsCollection
      .aggregate<{ total: number }>([
        { $match: { status: "VALID" } },
        { $group: { _id: null, total: { $sum: "$amount" } } },
      ])
      .toArray(),
  ]);

  const totalValidRevenueBdt =
    typeof revenueRows[0]?.total === "number" ? revenueRows[0].total : 0;

  return {
    items,
    totalValidRevenueBdt,
    total: items.length,
  };
}
