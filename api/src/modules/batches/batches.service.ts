import { ObjectId } from "mongodb";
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
    operatorName: typeof operator.name === "string" ? operator.name : "",
    operatorEmail: typeof operator.email === "string" ? operator.email : "",
    farmName: typeof (operator as Record<string, unknown>).farmName === "string" ? String((operator as Record<string, unknown>).farmName) : "",
    createdAt: new Date(),
  };

  const result = await batchCollection.insertOne(doc as IBatch);
  return { _id: result.insertedId, ...doc };
}

export default {
  loadAllBatches,
  createBatch,
};
