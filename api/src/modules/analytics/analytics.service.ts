import { db } from "../../config/db.ts";
import { usersCollection } from "../users/users.model.ts";
import { batchCollection } from "../batches/batches.model.ts";

export interface AnalyticsSummary {
  totalUsers: number;
  totalOperators: number;
  pendingOperators: number;
  totalBatches: number;
  totalRevenueBdt: number;
}

export interface MonthlyOrderPoint {
  month: string; // YYYY-MM
  label: string; // e.g. "Jan 2026"
  orders: number;
  revenueBdt: number;
}

export interface AdminAnalytics {
  summary: AnalyticsSummary;
  monthlyOrders: MonthlyOrderPoint[];
}

const MONTH_LABELS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function monthLabel(yearMonth: string): string {
  // yearMonth is "YYYY-MM"
  const parts = yearMonth.split("-");
  const year = parts[0] ?? yearMonth;
  const monthIndex = Math.max(1, Math.min(12, parseInt(parts[1] ?? "1", 10))) - 1;
  const name = MONTH_LABELS[monthIndex] ?? parts[1] ?? "";
  return `${name} ${year}`;
}

/**
 * Sums valid (successful/paid) payment amounts from the `payments` collection.
 * The payments collection may not exist yet — in that case we return 0
 * instead of throwing, as required.
 */
async function getTotalRevenueBdt(): Promise<number> {
  try {
    const payments = db.collection("payments");

    const rows = (await payments
      .aggregate([
        {
          $match: {
            status: { $in: ["VALID", "success", "paid", "completed"] },
          },
        },
        {
          $group: {
            _id: null,
            // Support both amountBdt (docs naming) and amount (fallback).
            total: {
              $sum: {
                $ifNull: ["$amountBdt", { $ifNull: ["$amount", 0] }],
              },
            },
          },
        },
      ])
      .toArray()) as Array<{ total?: number }>;

    const total = rows[0]?.total;
    return typeof total === "number" && Number.isFinite(total) ? total : 0;
  } catch {
    // Collection missing or query failed — keep the dashboard working.
    return 0;
  }
}

/**
 * Monthly order counts (and revenue) for the last 6 months.
 * Uses the `orders` collection. If it does not exist or is empty, returns [].
 */
async function getMonthlyOrders(): Promise<MonthlyOrderPoint[]> {
  try {
    const orders = db.collection("orders");

    // Build the last 6 month windows (including current month).
    const now = new Date();
    const start = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1, 0, 0, 0, 0));

    const rows = (await orders
      .aggregate([
        { $match: { createdAt: { $gte: start } } },
        {
          $group: {
            _id: {
              year: { $year: "$createdAt" },
              month: { $month: "$createdAt" },
            },
            orders: { $sum: 1 },
            revenueBdt: {
              $sum: {
                $cond: [
                  { $in: ["$paymentStatus", ["paid", "success", "completed"]] },
                  { $ifNull: ["$totalAmountBdt", { $ifNull: ["$totalAmount", 0] }] },
                  0,
                ],
              },
            },
          },
        },
        { $sort: { "_id.year": 1, "_id.month": 1 } },
      ])
      .toArray()) as Array<{
      _id: { year: number; month: number };
      orders: number;
      revenueBdt: number;
    }>;

    // Index results by YYYY-MM for easy lookup.
    const byMonth = new Map<string, { orders: number; revenueBdt: number }>();
    for (const row of rows) {
      const y = row._id?.year;
      const m = row._id?.month;
      if (typeof y !== "number" || typeof m !== "number") continue;
      const key = `${y}-${String(m).padStart(2, "0")}`;
      byMonth.set(key, {
        orders: typeof row.orders === "number" ? row.orders : 0,
        revenueBdt: typeof row.revenueBdt === "number" ? row.revenueBdt : 0,
      });
    }

    // Return a continuous 6-month series so the chart has stable labels.
    const points: MonthlyOrderPoint[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      const key = `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      const found = byMonth.get(key);
      points.push({
        month: key,
        label: monthLabel(key),
        orders: found?.orders ?? 0,
        revenueBdt: found?.revenueBdt ?? 0,
      });
    }

    return points;
  } catch {
    return [];
  }
}

/**
 * Overview counts for the admin dashboard.
 * Uses MongoDB aggregation pipelines ($match, $group, $sum) as required.
 */
async function getUserOverviewCounts(): Promise<{
  totalUsers: number;
  totalOperators: number;
  pendingOperators: number;
}> {
  const rows = (await usersCollection
    .aggregate([
      { $match: { role: { $in: ["user", "operator"] } } },
      {
        $group: {
          _id: null,
          totalUsers: {
            $sum: { $cond: [{ $eq: ["$role", "user"] }, 1, 0] },
          },
          totalOperators: {
            $sum: { $cond: [{ $eq: ["$role", "operator"] }, 1, 0] },
          },
          pendingOperators: {
            $sum: {
              $cond: [
                {
                  $and: [
                    { $eq: ["$role", "operator"] },
                    { $ne: ["$isVerified", true] },
                  ],
                },
                1,
                0,
              ],
            },
          },
        },
      },
    ])
    .toArray()) as Array<{
    totalUsers?: number;
    totalOperators?: number;
    pendingOperators?: number;
  }>;

  const row = rows[0];
  return {
    totalUsers: typeof row?.totalUsers === "number" ? row.totalUsers : 0,
    totalOperators: typeof row?.totalOperators === "number" ? row.totalOperators : 0,
    pendingOperators:
      typeof row?.pendingOperators === "number" ? row.pendingOperators : 0,
  };
}

/**
 * Total harvest batches on the platform.
 * Uses MongoDB aggregation pipeline ($group, $sum).
 */
async function getTotalBatchesCount(): Promise<number> {
  const rows = (await batchCollection
    .aggregate([{ $group: { _id: null, total: { $sum: 1 } } }])
    .toArray()) as Array<{ total?: number }>;

  const total = rows[0]?.total;
  return typeof total === "number" ? total : 0;
}

/** Admin dashboard overview analytics (real MongoDB aggregation). */
export async function getAdminAnalytics(): Promise<AdminAnalytics> {
  const [userCounts, totalBatches, totalRevenueBdt, monthlyOrders] =
    await Promise.all([
      getUserOverviewCounts(),
      getTotalBatchesCount(),
      getTotalRevenueBdt(),
      getMonthlyOrders(),
    ]);

  return {
    summary: {
      totalUsers: userCounts.totalUsers,
      totalOperators: userCounts.totalOperators,
      pendingOperators: userCounts.pendingOperators,
      totalBatches,
      totalRevenueBdt,
    },
    monthlyOrders,
  };
}
