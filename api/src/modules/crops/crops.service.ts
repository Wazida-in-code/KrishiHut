import { cropsCollection, type ICrop } from "./crops.model.ts";


const loadAllCrops = async(): Promise<ICrop[]> => {
    return cropsCollection.find().toArray();
}


export default {
    loadAllCrops
}
