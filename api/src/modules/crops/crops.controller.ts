import type { Request, Response } from "express";
import cropsService, { CropServiceError, type CropInput } from "./crops.service.ts";

/** Documented error shape: `{ success, message, errors }`. */
function sendError(res: Response, error: unknown, fallback: string) {
  if (error instanceof CropServiceError) {
    return res.status(error.statusCode).json({
      success: false,
      message: error.message,
      errors: [],
    });
  }
  return res.status(500).json({ success: false, message: fallback, errors: [] });
}

const getAllCrops = async (req: Request, res: Response) => {
    const crops = await cropsService.loadAllCrops();
    res.send({data: crops})
}

const createCrop = async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const input: CropInput = {
      name: typeof body.name === "string" ? body.name : "",
      image: typeof body.image === "string" ? body.image : "",
      category: typeof body.category === "string" ? body.category : "",
      season: typeof body.season === "string" ? body.season : "",
      description: typeof body.description === "string" ? body.description : "",
    };

    const crop = await cropsService.createCrop(input);

    return res.status(201).json({
      success: true,
      message: "Crop created.",
      data: crop,
    });
  } catch (error) {
    return sendError(res, error, "Failed to create crop.");
  }
};

const updateCrop = async (req: Request, res: Response) => {
  try {
    const body = (req.body ?? {}) as Record<string, unknown>;
    const patch: CropInput = {};
    if (typeof body.name === "string") patch.name = body.name;
    if (typeof body.image === "string") patch.image = body.image;
    if (typeof body.category === "string") patch.category = body.category;
    if (typeof body.season === "string") patch.season = body.season;
    if (typeof body.description === "string") patch.description = body.description;
    if (typeof body.isActive === "boolean") patch.isActive = body.isActive;

    const crop = await cropsService.updateCrop(String(req.params.id ?? ""), patch);

    return res.status(200).json({
      success: true,
      message: "Crop updated.",
      data: crop,
    });
  } catch (error) {
    return sendError(res, error, "Failed to update crop.");
  }
};

const deleteCrop = async (req: Request, res: Response) => {
  try {
    await cropsService.deleteCrop(String(req.params.id ?? ""));

    return res.status(200).json({
      success: true,
      message: "Crop deleted",
      data: null,
    });
  } catch (error) {
    return sendError(res, error, "Failed to delete crop.");
  }
};

export default {
  getAllCrops,
  createCrop,
  updateCrop,
  deleteCrop,
}
