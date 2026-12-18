import type { ICrop } from "./crops.model.ts";


const loadAllCrops = async(): Promise<ICrop[]> => {
    return fakeCrops;
}


export default {
    loadAllCrops
}


const fakeCrops:ICrop[] = [
  {
    "_id": "691f1c2a4f8e5b0012345002",
    "name": "Himsagar Mango",
    "category": "Fruit",
    "image": "https://example.com/himsagar-mango.jpg",
    "season": "May to July",
    "description": "Fresh and naturally sweet Himsagar mango from Rajshahi.",
    "isActive": true,
    "createdAt": "2026-11-28T09:00:00.000Z"
  },
  {
    "_id": "691f1c2a4f8e5b0012345003",
    "name": "Deshi Tomato",
    "category": "Vegetable",
    "image": "https://example.com/deshi-tomato.jpg",
    "season": "November to March",
    "description": "Fresh farm-grown tomatoes, perfect for everyday cooking.",
    "isActive": true,
    "createdAt": "2026-11-28T10:00:00.000Z"
  },
  {
    "_id": "691f1c2a4f8e5b0012345004",
    "name": "Miniket Rice",
    "category": "Rice & Grain",
    "image": "https://example.com/miniket-rice.jpg",
    "season": "November to January",
    "description": "Quality local Miniket rice harvested from Bangladeshi farms.",
    "isActive": true,
    "createdAt": "2026-11-28T11:00:00.000Z"
  }
]