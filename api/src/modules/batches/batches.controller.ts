import type { Request, Response } from "express";
import batchesService from "./batches.service.ts"

const getAllBatch = async(req: Request, res: Response) => {
    const batches = await batchesService.loadAllBatches();
    res.send({data: batches})
}


export default {
    getAllBatch
}