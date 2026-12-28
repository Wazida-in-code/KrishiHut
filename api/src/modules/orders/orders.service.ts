import { randomBytes } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { batchCollection } from '../batches/batches.model.ts';
import { usersCollection } from '../users/users.model.ts';
import { ensureOrderIndexes, ordersCollection, type IOrder } from './orders.model.ts';

export class ServiceError extends Error {
  statusCode: number;
  errors: string[];

  constructor(statusCode: number, message: string, errors: string[] = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

export interface OrderUser {
  id: string;
  name: string;
  email: string;
}

function asString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function asNumber(value: unknown): number {
  if (typeof value === 'number') return value;
  if (typeof value === 'string' && value.trim() !== '') return Number(value);
  return NaN;
}

function generateTranId(): string {
  return `KH-${Date.now()}-${randomBytes(6).toString('hex').toUpperCase()}`;
}

/**
 * Saves a new pre-order with status 'pending' and paymentStatus 'unpaid'
 * (docs/05 §3.4, docs/07 §6). No payment gateway call and no stock deduction.
 */
export interface MyOrderListItem {
  _id: ObjectId;
  batchId: ObjectId;
  batchTitle: unknown;
  cropName: unknown;
  image?: unknown;
  harvestDate: unknown;
  farmName: string;
  quantityKg: number;
  pricePerKg: number;
  deliveryCharge: number;
  totalAmount: number;
  status: IOrder["status"];
  paymentStatus: IOrder["paymentStatus"];
  tranId: string;
  buyerPhone: string;
  deliveryAddress: string;
  deliveryDistrict: string;
  createdAt: Date;
  season?: string;
  review?: { rating: number; comment: string } | null;
}

/** Returns the logged-in buyer's own orders (docs/06 §6.1). */
export async function listMyOrders(user: OrderUser): Promise<MyOrderListItem[]> {
  const email = asString(user.email).toLowerCase();
  if (!email) {
    throw new ServiceError(401, "Authentication required.");
  }

  await ensureOrderIndexes();

  const orders = await ordersCollection
    .aggregate<MyOrderListItem>([
      { $match: { buyerEmail: email } },
      { $sort: { createdAt: -1 } },
      {
        $lookup: {
          from: "batches",
          localField: "batchId",
          foreignField: "_id",
          as: "batch",
        },
      },
      { $addFields: { season: { $ifNull: [{ $arrayElemAt: ["$batch.category", 0] }, ""] } } },
      {
        $lookup: {
          from: "reviews",
          localField: "_id",
          foreignField: "orderId",
          as: "review",
        },
      },
      { $addFields: { review: { $arrayElemAt: ["$review", 0] } } },
      {
        $project: {
          batch: 0,
          buyerName: 0,
          buyerEmail: 0,
          "review._id": 0,
          "review.orderId": 0,
          "review.batchId": 0,
          "review.operatorKey": 0,
          "review.createdAt": 0,
        },
      },
    ])
    .toArray();

  return orders;
}

export async function createOrder(params: {
  user: OrderUser;
  body: Record<string, unknown>;
}): Promise<IOrder> {
  const body = params.body;

  const batchIdRaw = asString(body.batchId);
  const buyerPhone = asString(body.buyerPhone);
  const deliveryAddress = asString(body.deliveryAddress);
  const deliveryDistrict = asString(body.deliveryDistrict);
  const quantityKg = asNumber(body.quantityKg);

  const errors: string[] = [];
  if (!ObjectId.isValid(batchIdRaw)) errors.push('A valid batchId is required.');
  if (!buyerPhone) errors.push('buyerPhone is required.');
  if (!deliveryAddress) errors.push('deliveryAddress is required.');
  if (!deliveryDistrict) errors.push('deliveryDistrict is required.');
  if (!Number.isInteger(quantityKg) || quantityKg <= 0) {
    errors.push('quantityKg must be a positive whole number.');
  }
  if (errors.length > 0) {
    throw new ServiceError(400, 'Invalid order details.', errors);
  }

  const userObjectId = ObjectId.isValid(params.user.id) ? new ObjectId(params.user.id) : null;
  if (!userObjectId) throw new ServiceError(401, 'Authentication required.');

  const buyer = await usersCollection.findOne(
    { _id: userObjectId },
    { projection: { name: 1, email: 1 } },
  );
  if (!buyer) throw new ServiceError(401, 'Authentication required.');

  const batch = await batchCollection.findOne({ _id: new ObjectId(batchIdRaw) });
  if (!batch) throw new ServiceError(404, 'Batch not found.');
  if (batch.status !== 'open') {
    throw new ServiceError(400, 'This batch is not open for pre-orders.');
  }

  const harvestDate = batch.harvestDate ? new Date(batch.harvestDate) : null;
  if (!harvestDate || Number.isNaN(harvestDate.getTime())) {
    throw new ServiceError(400, 'Batch harvest date is invalid.');
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const harvestDay = new Date(harvestDate);
  harvestDay.setHours(0, 0, 0, 0);
  if (harvestDay <= today) {
    throw new ServiceError(400, 'Pre-orders are closed for this harvest date.');
  }

  const availableKg = Number(batch.availableKg ?? 0);
  if (availableKg <= 0) throw new ServiceError(409, 'This batch is sold out.');

  const minOrderKg = Number(batch.minOrderKg ?? 0);
  if (quantityKg < minOrderKg) {
    throw new ServiceError(400, `Minimum order is ${minOrderKg} kg.`);
  }
  if (quantityKg > availableKg) {
    throw new ServiceError(409, 'Requested quantity exceeds the available stock.');
  }

  const pricePerKg = Number(batch.pricePerKg);
  const deliveryCharge = Number(batch.deliveryCharge ?? 0);
  if (!Number.isFinite(pricePerKg) || pricePerKg <= 0) {
    throw new ServiceError(400, 'Batch price is invalid.');
  }
  if (!Number.isFinite(deliveryCharge) || deliveryCharge < 0) {
    throw new ServiceError(400, 'Batch delivery charge is invalid.');
  }

  // Total is always calculated on the server from the batch's price snapshot.
  const totalAmount = quantityKg * pricePerKg + deliveryCharge;

  const doc: Omit<IOrder, '_id'> = {
    batchId: new ObjectId(batchIdRaw),
    batchTitle: batch.title,
    cropName: batch.cropName,
    image: batch.image,
    harvestDate: batch.harvestDate,
    operatorEmail: typeof batch.operatorEmail === 'string' ? batch.operatorEmail : '',
    farmName: typeof batch.farmName === 'string' ? batch.farmName : '',
    buyerName: typeof buyer.name === 'string' ? buyer.name : params.user.name,
    buyerEmail: typeof buyer.email === 'string' ? buyer.email : params.user.email,
    buyerPhone,
    deliveryAddress,
    deliveryDistrict,
    quantityKg,
    pricePerKg,
    deliveryCharge,
    totalAmount,
    status: 'pending',
    paymentStatus: 'unpaid',
    tranId: generateTranId(),
    createdAt: new Date(),
  };

  await ensureOrderIndexes();
  const result = await ordersCollection.insertOne(doc);

  return { _id: result.insertedId, ...doc };
}
