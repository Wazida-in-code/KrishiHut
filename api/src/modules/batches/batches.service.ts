import { batchCollection, type IBatch } from "./batches.model.ts";


const loadAllBatches = async() => {
    return batchCollection.find().toArray();
}

export default {
    loadAllBatches
}
