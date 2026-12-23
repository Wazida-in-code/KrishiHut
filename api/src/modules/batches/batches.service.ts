import { ObjectId } from "mongodb";
import { db } from "../../config/db.ts";
import { batchCollection, type IBatch } from "./batches.model.ts";
import { cropsCollection } from "../crops/crops.model.ts";
import { usersCollection } from "../users/users.model.ts";

class ServiceError extends Error {
  statusCode: number;
  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

const loadAllBatches = async () => {
  return batchCollection.find().toArray();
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
  return batchCollection.find(filter).sort({ createdAt: -1 }).toArray();
}

async function getOperatorOverview(params: { userId: string; email: string }) {
  const filter = ownerMatch(params.userId, params.email);
  const batches = (await batchCollection
    .find(filter, {
      projection: { _id: 1, status: 1, totalKg: 1, availableKg: 1, pricePerKg: 1, deliveryCharge: 1 },
    })
    .toArray()) as Array<{
    _id: ObjectId;
    status?: string;
    totalKg?: number;
    availableKg?: number;
    pricePerKg?: number;
  }>;

  const totalBatches = batches.length;
  const openBatches = batches.filter((b) => b.status === "open").length;
  const batchIds = batches.map((b) => b._id);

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

export default {
  loadAllBatches,
  createBatch,
  loadMyBatches,
  getOperatorOverview,
  getMyBatchOrders,
};
