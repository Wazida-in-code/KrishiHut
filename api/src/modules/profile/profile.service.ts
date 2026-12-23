import { ObjectId } from "mongodb";
import { usersCollection } from "../users/users.model.ts";

export class ServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface ProfileResult {
  id: string;
  name: string;
  email: string;
  role: string;
  phone: string;
  district: string;
  address: string;
  farmName: string;
  image: string;
  isVerified: boolean;
}

export interface ProfileUpdateInput {
  name?: unknown;
  phone?: unknown;
  district?: unknown;
  address?: unknown;
  farmName?: unknown;
  image?: unknown;
}

function toObjectId(id: string): ObjectId | null {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

function asString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function toProfile(record: Record<string, unknown>): ProfileResult {
  return {
    id: String(record._id),
    name: typeof record.name === "string" ? record.name : "",
    email: typeof record.email === "string" ? record.email : "",
    role: typeof record.role === "string" ? record.role : "user",
    phone: typeof record.phone === "string" ? record.phone : "",
    district: typeof record.district === "string" ? record.district : "",
    address: typeof record.address === "string" ? record.address : "",
    farmName: typeof record.farmName === "string" ? record.farmName : "",
    image: typeof record.image === "string" ? record.image : "",
    isVerified: record.isVerified === true,
  };
}

const PROFILE_PROJECTION = {
  name: 1,
  email: 1,
  role: 1,
  phone: 1,
  district: 1,
  address: 1,
  farmName: 1,
  image: 1,
  isVerified: 1,
};

export async function getMyProfile(userId: string): Promise<ProfileResult> {
  const objectId = toObjectId(userId);
  if (!objectId) {
    throw new ServiceError(401, "Authentication required.");
  }

  const user = await usersCollection.findOne({ _id: objectId }, { projection: PROFILE_PROJECTION });
  if (!user) {
    throw new ServiceError(404, "User not found.");
  }

  return toProfile(user as Record<string, unknown>);
}

export async function updateMyProfile(params: {
  userId: string;
  role: string;
  input: ProfileUpdateInput;
}): Promise<ProfileResult> {
  const objectId = toObjectId(params.userId);
  if (!objectId) {
    throw new ServiceError(401, "Authentication required.");
  }

  const existing = await usersCollection.findOne({ _id: objectId }, { projection: PROFILE_PROJECTION });
  if (!existing) {
    throw new ServiceError(404, "User not found.");
  }

  // Only allow the documented profile fields. Never allow role/isVerified/email.
  const updates: Record<string, string> = {};

  if (params.input.name !== undefined) {
    const name = asString(params.input.name);
    if (!name) {
      throw new ServiceError(400, "Name is required.");
    }
    updates.name = name;
  }

  if (params.input.phone !== undefined) {
    updates.phone = asString(params.input.phone);
  }

  if (params.input.district !== undefined) {
    updates.district = asString(params.input.district);
  }

  if (params.input.address !== undefined) {
    updates.address = asString(params.input.address);
  }

  if (params.input.image !== undefined) {
    updates.image = asString(params.input.image);
  }

  if (params.input.farmName !== undefined && params.role === "operator") {
    // farmName may be edited by Operators only.
    updates.farmName = asString(params.input.farmName);
  }

  if (Object.keys(updates).length === 0) {
    throw new ServiceError(400, "No valid fields to update.");
  }

  await usersCollection.updateOne({ _id: objectId }, { $set: updates });

  const updated = await usersCollection.findOne({ _id: objectId }, { projection: PROFILE_PROJECTION });
  if (!updated) {
    throw new ServiceError(404, "User not found.");
  }

  return toProfile(updated as Record<string, unknown>);
}
