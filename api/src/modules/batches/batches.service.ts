import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import { batchCollection, type IBatch } from "./batches.model.ts";
import { cropsCollection } from "../crops/crops.model.ts";
import { usersCollection } from "../users/users.model.ts";
import { getOperatorRatings, type OperatorRating } from "../reviews/reviews.service.ts";

class ServiceError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

function toPublicBatch(batch: Record<string, unknown>) {
  return {
    _id: batch._id,
    cropName: batch.cropName ?? "",
    category: batch.category ?? "",
    title: batch.title ?? "",
    description: batch.description ?? "",
    image: batch.image ?? "",
    district: batch.district ?? "",
    harvestDate: batch.harvestDate,
    totalKg: batch.totalKg,
    availableKg: batch.availableKg,
    pricePerKg: batch.pricePerKg,
    minOrderKg: batch.minOrderKg,
    deliveryCharge: batch.deliveryCharge,
    status: batch.status,
    farmName: batch.farmName ?? "",
    operatorName: batch.operatorName ?? "",
  };
}

function attachOperatorRating(
  batch: Record<string, unknown>,
  ratings: Map<string, OperatorRating>,
) {
  const key = asString(batch.operatorEmail).toLowerCase();
  const rating = ratings.get(key);
  const availableKg = Number(batch.availableKg ?? 0);
  return {
    ...toPublicBatch(batch),
    soldOut: availableKg <= 0,
    averageRating: rating?.averageRating ?? null,
    reviewCount: rating?.reviewCount ?? 0,
  };
}

type PublicBatchesQuery = {
  search?: unknown;
  crop?: unknown;
  district?: unknown;
  sort?: unknown;
  page?: unknown;
  limit?: unknown;
};

const loadAllBatches = async (queryInput: PublicBatchesQuery = {}) => {
  const search = asString(queryInput.search);
  const crop = asString(queryInput.crop);
  const district = asString(queryInput.district);
  const sortRaw = asString(queryInput.sort);

  const page = Math.max(1, Number(queryInput.page) || 1);
  const limitRaw = Number(queryInput.limit) || 9;
  const limit = Math.min(50, Math.max(1, limitRaw));

  const query: Record<string, unknown> = { status: "open" };

  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ title: rx }, { cropName: rx }, { district: rx }, { farmName: rx }];
  }
  if (crop && crop !== "all") {
    query.cropName = crop;
  }
  if (district && district !== "all") {
    query.district = district;
  }

  let sortBy: Record<string, 1 | -1> = { harvestDate: 1 }; // default (soonest/harvestDate)
  if (sortRaw === "priceAsc" || sortRaw === "price-asc") sortBy = { pricePerKg: 1, harvestDate: 1 };
  else if (sortRaw === "priceDesc" || sortRaw === "price-desc") sortBy = { pricePerKg: -1, harvestDate: 1 };
  else if (sortRaw === "oldest") sortBy = { harvestDate: 1, createdAt: 1 };
  else if (sortRaw === "newest") sortBy = { harvestDate: -1, createdAt: -1 };
  else if (sortRaw === "harvestDate") sortBy = { harvestDate: 1 };

  const [batches, total] = await Promise.all([
    batchCollection
      .find(query)
      .sort(sortBy)
      .skip((page - 1) * limit)
      .limit(limit)
      .toArray(),
    batchCollection.countDocuments(query),
  ]);

  const ratings = await getOperatorRatings();
  const items = batches.map((batch) => attachOperatorRating(batch as unknown as Record<string, unknown>, ratings));

  return {
    items,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
};

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function asNumber(value: unknown): number {
  if (typeof value === "number") return value;
  if (typeof value === "string" && value.trim() !== "") return Number(value);
  return NaN;
}

async function createBatch(params: { userId: string; body: Record<string, unknown> }) {
  const body = params.body;

  const cropIdRaw = asString(body.cropId);
  const district = asString(body.district);
  const title = asString(body.title);
  const description = asString(body.description);
  const image = asString(body.image);
  const harvestDateRaw = asString(body.harvestDate);
  const totalKg = asNumber(body.totalKg);
  const pricePerKg = asNumber(body.pricePerKg);
  const minOrderKg = asNumber(body.minOrderKg);
  const deliveryCharge = asNumber(body.deliveryCharge);

  if (!ObjectId.isValid(cropIdRaw)) throw new ServiceError(400, "A valid crop is required.");
  if (!district) throw new ServiceError(400, "District is required.");
  if (!title) throw new ServiceError(400, "Batch title is required.");
  if (!harvestDateRaw) throw new ServiceError(400, "Harvest date is required.");

  const harvestDate = new Date(harvestDateRaw);
  if (Number.isNaN(harvestDate.getTime())) throw new ServiceError(400, "Harvest date is invalid.");
  // must be future date (compare by date)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const harvestDay = new Date(harvestDate);
  harvestDay.setHours(0, 0, 0, 0);
  if (harvestDay <= today) throw new ServiceError(400, "Harvest date must be a future date.");

  if (!Number.isFinite(totalKg) || totalKg <= 0) throw new ServiceError(400, "Total KG must be greater than 0.");
  if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) throw new ServiceError(400, "Price per KG must be greater than 0.");
  if (!Number.isFinite(minOrderKg) || minOrderKg <= 0) throw new ServiceError(400, "Minimum order must be greater than 0.");
  if (!Number.isInteger(totalKg) || !Number.isInteger(minOrderKg)) {
    // allow decimals? model uses number; keep simple but safe
  }
  if (minOrderKg > totalKg) throw new ServiceError(400, "Minimum order cannot be greater than total quantity.");
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) throw new ServiceError(400, "Delivery charge cannot be negative.");

  const cropObjectId = new ObjectId(cropIdRaw);
  const crop = await cropsCollection.findOne({ _id: cropObjectId });
  if (!crop) throw new ServiceError(404, "Crop not found.");
  if (crop.isActive === false) throw new ServiceError(400, "Selected crop is not active.");

  const userObjectId = ObjectId.isValid(params.userId) ? new ObjectId(params.userId) : null;
  if (!userObjectId) throw new ServiceError(401, "Authentication required.");
  const operator = await usersCollection.findOne({ _id: userObjectId });
  if (!operator) throw new ServiceError(401, "Authentication required.");

    const doc: Omit<IBatch, "_id"> = {
    cropId: cropObjectId,
    cropName: asString((crop as Record<string, unknown>).name) || "Crop",
    category: asString((crop as Record<string, unknown>).category),
    title,
    description: description || undefined,
    image: image || undefined,
    district,
    harvestDate,
    totalKg,
    availableKg: totalKg,
    pricePerKg,
    minOrderKg,
    deliveryCharge,
    status: "open",
    operatorId: userObjectId,
    operatorName: typeof operator.name === "string" ? operator.name : "",
    operatorEmail: typeof operator.email === "string" ? operator.email : "",
    farmName:
      typeof (operator as Record<string, unknown>).farmName === "string"
        ? String((operator as Record<string, unknown>).farmName)
        : "",
    createdAt: new Date(),
  };

  const result = await batchCollection.insertOne(doc as IBatch);
  return { _id: result.insertedId, ...doc };
}

function ownerMatch(userId: string, email: string) {
  const or: Record<string, unknown>[] = [];
  if (ObjectId.isValid(userId)) or.push({ operatorId: new ObjectId(userId) });
  if (email) or.push({ operatorEmail: email });
  // No valid identity -> match nothing.
  if (or.length === 0) return { _id: new ObjectId("000000000000000000000000") } as Record<string, unknown>;
  return { $or: or } as Record<string, unknown>;
}

async function loadMyBatches(params: { userId: string; email: string }) {
  const filter = ownerMatch(params.userId, params.email);
  const batches = await batchCollection.find(filter).sort({ createdAt: -1 }).toArray();

  // Attach confirmed order count so the UI can enforce delete availability.
  let ordersCol: ReturnType<typeof db.collection> | null = null;
  try {
    ordersCol = db.collection("orders");
  } catch {
    ordersCol = null;
  }

  const enriched = await Promise.all(
    batches.map(async (batch) => {
      let confirmedOrderCount = 0;
      if (ordersCol) {
        try {
          confirmedOrderCount = await ordersCol.countDocuments({
            $and: [
              { $or: [{ batchId: batch._id }, { batchId: String(batch._id) }] },
              {
                $or: [
                  { status: { $in: ["confirmed", "dispatched", "delivered"] } },
                  { paymentStatus: { $in: ["paid", "success", "completed"] } },
                ],
              },
              { status: { $nin: ["cancelled", "failed"] } },
            ],
          });
        } catch {
          confirmedOrderCount = 0;
        }
      }
      return { ...batch, confirmedOrderCount };
    }),
  );

  return enriched;
}

async function getOperatorOverview(params: { userId: string; email: string }) {
  const filter = ownerMatch(params.userId, params.email);

  // Overview numbers come from MongoDB aggregation pipelines ($match, $group, $sum).
  const batchStats = (await batchCollection
    .aggregate([
      { $match: filter },
      {
        $group: {
          _id: null,
          totalBatches: { $sum: 1 },
          openBatches: {
            $sum: { $cond: [{ $eq: ["$status", "open"] }, 1, 0] },
          },
          batchIds: { $push: "$_id" },
        },
      },
    ])
    .toArray()) as Array<{
    totalBatches?: number;
    openBatches?: number;
    batchIds?: ObjectId[];
  }>;

  const stats = batchStats[0];
  const totalBatches = typeof stats?.totalBatches === "number" ? stats.totalBatches : 0;
  const openBatches = typeof stats?.openBatches === "number" ? stats.openBatches : 0;
  const batchIds = Array.isArray(stats?.batchIds) ? stats.batchIds : [];

  // Orders/payments collections may not exist yet; return zeros safely.
  let totalKgSold = 0;
  let totalRevenueBdt = 0;

  if (batchIds.length > 0) {
    try {
      const orders = db.collection("orders");
      const rows = (await orders
        .aggregate([
          {
            $match: {
              batchId: { $in: batchIds },
              $and: [
                {
                  $or: [
                    { paymentStatus: { $in: ["paid", "success", "completed"] } },
                    { status: { $in: ["confirmed", "dispatched", "delivered"] } },
                  ],
                },
                { paymentStatus: { $nin: ["refund_pending"] } },
                { status: { $nin: ["cancelled", "failed"] } },
              ],
            },
          },
          {
            $group: {
              _id: null,
              totalKgSold: { $sum: { $ifNull: ["$quantityKg", { $ifNull: ["$quantity", 0] }] } },
              totalRevenueBdt: {
                $sum: {
                  $ifNull: ["$totalAmountBdt", { $ifNull: ["$totalAmount", { $ifNull: ["$totalPrice", 0] }] }],
                },
              },
            },
          },
        ])
        .toArray()) as Array<{ totalKgSold?: number; totalRevenueBdt?: number }>;

      const row = rows[0];
      totalKgSold = typeof row?.totalKgSold === "number" ? row.totalKgSold : 0;
      totalRevenueBdt = typeof row?.totalRevenueBdt === "number" ? row.totalRevenueBdt : 0;
    } catch {
      // keep zeros
    }
  }

  return { totalBatches, openBatches, totalKgSold, totalRevenueBdt };
}

async function getMyBatchOrders(params: { userId: string; email: string; batchId: string }) {
  if (!ObjectId.isValid(params.batchId)) throw new ServiceError(400, "Invalid batch id.");

  const owner = ownerMatch(params.userId, params.email);
  const batchObjectId = new ObjectId(params.batchId);
  const batch = await batchCollection.findOne({ _id: batchObjectId, ...(owner as Record<string, unknown>) });
  if (!batch) throw new ServiceError(404, "Batch not found.");

  let orders: unknown[] = [];
  try {
    const ordersCol = db.collection("orders");
    // Match by ObjectId batchId or string batchId for flexibility.
    orders = await ordersCol
      .find({ $or: [{ batchId: batchObjectId }, { batchId: params.batchId }] })
      .sort({ createdAt: -1 })
      .toArray();
  } catch {
    orders = [];
  }

  return { batch, orders };
}

function toObjectId(id: string): ObjectId {
  if (!ObjectId.isValid(id)) throw new ServiceError(400, "Invalid batch id.");
  return new ObjectId(id);
}

async function findOwnedBatch(batchId: string, userId: string, email: string) {
  const batch = await batchCollection.findOne({
    _id: toObjectId(batchId),
    ...(ownerMatch(userId, email) as Record<string, unknown>),
  });
  if (!batch) throw new ServiceError(404, "Batch not found.");
  return batch;
}

function parseBatchInput(body: Record<string, unknown>) {
  const cropIdRaw = asString(body.cropId);
  const district = asString(body.district);
  const title = asString(body.title);
  const description = asString(body.description);
  const image = asString(body.image);
  const harvestDateRaw = asString(body.harvestDate);
  const totalKg = asNumber(body.totalKg);
  const pricePerKg = asNumber(body.pricePerKg);
  const minOrderKg = asNumber(body.minOrderKg);
  const deliveryCharge = asNumber(body.deliveryCharge);

  if (!ObjectId.isValid(cropIdRaw)) throw new ServiceError(400, "A valid crop is required.");
  if (!district) throw new ServiceError(400, "District is required.");
  if (!title) throw new ServiceError(400, "Batch title is required.");
  if (!harvestDateRaw) throw new ServiceError(400, "Harvest date is required.");

  const harvestDate = new Date(harvestDateRaw);
  if (Number.isNaN(harvestDate.getTime())) throw new ServiceError(400, "Harvest date is invalid.");
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const harvestDay = new Date(harvestDate);
  harvestDay.setHours(0, 0, 0, 0);
  if (harvestDay <= today) throw new ServiceError(400, "Harvest date must be a future date.");

  if (!Number.isFinite(totalKg) || totalKg <= 0) throw new ServiceError(400, "Total KG must be greater than 0.");
  if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) throw new ServiceError(400, "Price per KG must be greater than 0.");
  if (!Number.isFinite(minOrderKg) || minOrderKg <= 0) throw new ServiceError(400, "Minimum order must be greater than 0.");
  if (minOrderKg > totalKg) throw new ServiceError(400, "Minimum order cannot be greater than total quantity.");
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) throw new ServiceError(400, "Delivery charge cannot be negative.");

  return { cropIdRaw, district, title, description, image, harvestDate, totalKg, pricePerKg, minOrderKg, deliveryCharge };
}

async function updateBatch(params: { batchId: string; userId: string; email: string; body: Record<string, unknown> }) {
  const batch = await findOwnedBatch(params.batchId, params.userId, params.email);
  if (batch.status !== "open") throw new ServiceError(400, "Only open batches can be edited.");

  const input = parseBatchInput(params.body);
  const cropObjectId = new ObjectId(input.cropIdRaw);
  const crop = await cropsCollection.findOne({ _id: cropObjectId });
  if (!crop) throw new ServiceError(404, "Crop not found.");
  if (crop.isActive === false) throw new ServiceError(400, "Selected crop is not active.");

  const soldKg = Number(batch.totalKg ?? 0) - Number(batch.availableKg ?? 0);
  if (input.totalKg < soldKg) {
    throw new ServiceError(409, "Total KG cannot be less than the quantity already sold.");
  }
  const nextAvailableKg = input.totalKg - soldKg;

  await batchCollection.updateOne(
    { _id: batch._id },
    {
      $set: {
        cropId: cropObjectId,
        cropName: asString((crop as Record<string, unknown>).name) || "Crop",
        category: asString((crop as Record<string, unknown>).category),
        title: input.title,
        description: input.description || undefined,
        image: input.image || undefined,
        district: input.district,
        harvestDate: input.harvestDate,
        totalKg: input.totalKg,
        availableKg: nextAvailableKg,
        pricePerKg: input.pricePerKg,
        minOrderKg: input.minOrderKg,
        deliveryCharge: input.deliveryCharge,
      },
    },
  );

  const updated = await batchCollection.findOne({ _id: batch._id });
  return updated;
}

async function countConfirmedOrders(batchId: ObjectId): Promise<number> {
  try {
    const orders = db.collection("orders");
    return await orders.countDocuments({
      $and: [
        { $or: [{ batchId }, { batchId: String(batchId) }] },
        {
          $or: [
            { status: { $in: ["confirmed", "dispatched", "delivered"] } },
            { paymentStatus: { $in: ["paid", "success", "completed"] } },
          ],
        },
        { status: { $nin: ["cancelled", "failed"] } },
      ],
    });
  } catch {
    return 0;
  }
}

async function markDispatched(params: { batchId: string; userId: string; email: string }) {
  const batch = await findOwnedBatch(params.batchId, params.userId, params.email);
  if (batch.status !== "open") throw new ServiceError(400, "Only open batches can be marked as dispatched.");

  await batchCollection.updateOne({ _id: batch._id, status: "open" }, { $set: { status: "dispatched" } });

  try {
    const orders = db.collection("orders");
    await orders.updateMany(
      { $or: [{ batchId: batch._id }, { batchId: String(batch._id) }], status: "confirmed" },
      { $set: { status: "dispatched" } },
    );
  } catch {
    // orders collection may not exist
  }

  return batchCollection.findOne({ _id: batch._id });
}

async function markDelivered(params: { batchId: string; userId: string; email: string }) {
  const batch = await findOwnedBatch(params.batchId, params.userId, params.email);
  if (batch.status !== "dispatched") throw new ServiceError(400, "Only dispatched batches can be marked as delivered.");

  await batchCollection.updateOne({ _id: batch._id, status: "dispatched" }, { $set: { status: "delivered" } });

  try {
    const orders = db.collection("orders");
    await orders.updateMany(
      { $or: [{ batchId: batch._id }, { batchId: String(batch._id) }], status: "dispatched" },
      { $set: { status: "delivered" } },
    );
  } catch {
    // orders collection may not exist
  }

  return batchCollection.findOne({ _id: batch._id });
}

async function cancelBatch(params: { batchId: string; userId: string; email: string }) {
  const batch = await findOwnedBatch(params.batchId, params.userId, params.email);
  if (batch.status !== "open") throw new ServiceError(400, "Only open batches can be cancelled.");

  await batchCollection.updateOne({ _id: batch._id, status: "open" }, { $set: { status: "cancelled" } });

  try {
    const orders = db.collection("orders");
    const batchMatch = { $or: [{ batchId: batch._id }, { batchId: String(batch._id) }] };

    // Confirmed + paid orders -> cancelled + refund_pending
    await orders.updateMany(
      {
        ...batchMatch,
        $or: [
          { status: "confirmed", paymentStatus: { $in: ["paid", "success", "completed"] } },
          { paymentStatus: { $in: ["paid", "success", "completed"] }, status: { $ne: "cancelled" } },
        ],
      } as Record<string, unknown>,
      { $set: { status: "cancelled", paymentStatus: "refund_pending" } },
    );

    // Pending/unpaid and failed orders -> cancelled (payment status stays unpaid)
    await orders.updateMany(
      {
        ...batchMatch,
        status: { $in: ["pending", "failed"] },
        paymentStatus: { $nin: ["paid", "success", "completed", "refund_pending"] },
      } as Record<string, unknown>,
      { $set: { status: "cancelled" } },
    );
  } catch {
    // orders collection may not exist
  }

  return batchCollection.findOne({ _id: batch._id });
}

async function loadBatchById(batchId: string) {
  if (!ObjectId.isValid(batchId)) throw new ServiceError(400, "Invalid batch id.");

  const batch = await batchCollection.findOne({ _id: new ObjectId(batchId) });
  if (!batch) throw new ServiceError(404, "Batch not found.");

  let operator: Record<string, unknown> | null = null;
  if (batch.operatorId && ObjectId.isValid(String(batch.operatorId))) {
    operator = (await usersCollection.findOne(
      { _id: new ObjectId(String(batch.operatorId)) },
      { projection: { name: 1, farmName: 1, district: 1, address: 1, isVerified: 1 } },
    )) as Record<string, unknown> | null;
  } else if (batch.operatorEmail) {
    operator = (await usersCollection.findOne(
      { email: batch.operatorEmail },
      { projection: { name: 1, farmName: 1, district: 1, address: 1, isVerified: 1 } },
    )) as Record<string, unknown> | null;
  }

  const ratings = await getOperatorRatings();
  const publicBatch = attachOperatorRating(batch as unknown as Record<string, unknown>, ratings);

  return {
    ...publicBatch,
    operator: {
      name: typeof operator?.name === "string" ? operator.name : batch.operatorName || "",
      farmName:
        typeof operator?.farmName === "string" ? operator.farmName : batch.farmName || "",
      location:
        typeof operator?.district === "string" && operator.district
          ? operator.district
          : typeof operator?.address === "string"
            ? operator.address
            : batch.district || "",
      isVerified: operator?.isVerified === true,
    },
  };
}

async function deleteBatch(params: { batchId: string; userId: string; email: string }) {
  const batch = await findOwnedBatch(params.batchId, params.userId, params.email);
  const confirmedCount = await countConfirmedOrders(batch._id);
  if (confirmedCount > 0) {
    throw new ServiceError(409, "This batch has confirmed orders and cannot be deleted. Cancel it instead.");
  }

  await batchCollection.deleteOne({ _id: batch._id });
  return { deleted: true };
}

export default {
  loadAllBatches,
  loadBatchById,
  createBatch,
  loadMyBatches,
  getOperatorOverview,
  getMyBatchOrders,
  updateBatch,
  markDispatched,
  markDelivered,
  cancelBatch,
  deleteBatch,
};


