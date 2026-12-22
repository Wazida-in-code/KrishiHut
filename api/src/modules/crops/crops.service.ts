import { ObjectId } from "mongodb";
import { batchCollection } from "../batches/batches.model.ts";
import { cropsCollection, type ICrop } from "./crops.model.ts";

/** Error that carries the HTTP status code (same idea as the users module). */
export class CropServiceError extends Error {
  statusCode: number;

  constructor(statusCode: number, message: string) {
    super(message);
    this.statusCode = statusCode;
  }
}

export interface CropInput {
  name?: string;
  image?: string;
  category?: string;
  season?: string;
  description?: string;
  isActive?: boolean;
}

function toObjectId(id: string): ObjectId | null {
  if (!ObjectId.isValid(id)) return null;
  return new ObjectId(id);
}

// Images are stored inline as data URLs, so keep them within a sane size
// (a 2 MB photo becomes about 2.7 million base64 characters).
const MAX_IMAGE_CHARS = 2_800_000;

function assertImageSize(image: string) {
  if (image.length > MAX_IMAGE_CHARS) {
    throw new CropServiceError(
      400,
      "Image is too large. Please upload an image smaller than 2 MB.",
    );
  }
}

const loadAllCrops = async (): Promise<ICrop[]> => {
  return cropsCollection.find().toArray();
};

/** CM-01: only Admin creates crops. Name is required; the other fields are optional. */
const createCrop = async (input: CropInput): Promise<ICrop> => {
  const name = (input.name ?? "").trim();
  if (!name) {
    throw new CropServiceError(400, "Crop name is required.");
  }

  const existing = await cropsCollection.findOne({ name });
  if (existing) {
    throw new CropServiceError(409, "A crop with this name already exists.");
  }

  const image = (input.image ?? "").trim();
  const category = (input.category ?? "").trim();
  const season = (input.season ?? "").trim();
  const description = (input.description ?? "").trim();

  const crop: ICrop = {
    _id: new ObjectId(),
    name,
    category,
    isActive: true,
    createdAt: new Date(),
  };
  if (image) {
    assertImageSize(image);
    crop.image = image;
  }
  if (season) crop.season = season;
  if (description) crop.description = description;

  await cropsCollection.insertOne(crop);
  return crop;
};

/** Updates the fields that were sent; `isActive` is toggled from the table. */
const updateCrop = async (id: string, patch: CropInput): Promise<ICrop> => {
  const objectId = toObjectId(id);
  if (!objectId) {
    throw new CropServiceError(404, "Crop not found.");
  }

  const existing = await cropsCollection.findOne({ _id: objectId });
  if (!existing) {
    throw new CropServiceError(404, "Crop not found.");
  }

  const set: Partial<Omit<ICrop, "_id">> = {};

  if (patch.name !== undefined) {
    const name = patch.name.trim();
    if (!name) {
      throw new CropServiceError(400, "Crop name is required.");
    }
    set.name = name;
  }
  if (patch.image !== undefined) {
    const image = patch.image.trim();
    assertImageSize(image);
    set.image = image;
  }
  if (patch.category !== undefined) set.category = patch.category.trim();
  if (patch.season !== undefined) set.season = patch.season.trim();
  if (patch.description !== undefined) set.description = patch.description.trim();
  if (patch.isActive !== undefined) set.isActive = patch.isActive === true;

  if (Object.keys(set).length === 0) {
    throw new CropServiceError(400, "Nothing to update.");
  }

  await cropsCollection.updateOne({ _id: objectId }, { $set: set });

  const updated = await cropsCollection.findOne({ _id: objectId });
  if (!updated) {
    throw new CropServiceError(404, "Crop not found.");
  }
  return updated;
};

/** CM-04: a crop used by any batch cannot be deleted (409) — deactivate it. */
const deleteCrop = async (id: string): Promise<void> => {
  const objectId = toObjectId(id);
  if (!objectId) {
    throw new CropServiceError(404, "Crop not found.");
  }

  const existing = await cropsCollection.findOne({ _id: objectId });
  if (!existing) {
    throw new CropServiceError(404, "Crop not found.");
  }

  const usedByBatch = await batchCollection.findOne(
    { cropId: objectId },
    { projection: { _id: 1 } },
  );
  if (usedByBatch) {
    throw new CropServiceError(
      409,
      "This crop is used by a batch. Deactivate it instead.",
    );
  }

  await cropsCollection.deleteOne({ _id: objectId });
};

export default {
  loadAllCrops,
  createCrop,
  updateCrop,
  deleteCrop,
};
