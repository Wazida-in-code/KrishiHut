import type { Request, Response } from "express"
import cropsService from "./crops.service.ts"

const getAllCrops = async(req: Request, res: Response) => {
    const crops = await cropsService.loadAllCrops();
    res.send({data: crops})
}


export default {
    getAllCrops
}