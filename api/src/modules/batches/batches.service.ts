import type { IBatch } from "./batches.model.ts";


const loadAllBatches = async() => {
    return fakeBatches;
}

export default {
    loadAllBatches
}


const fakeBatches:IBatch[] = [
  {
    "_id": "691f1c2a4f8e5b0012345003",
    "cropId": "691f1c2a4f8e5b0012345002",
    "cropName": "Himsagar Mango",
    "category": "Fruit",
    "title": "Rajshahi Himsagar Mango, early harvest",
    "description": "Fresh farm-grown Himsagar mangoes with careful packaging.",
    "image": "https://example.com/mango-batch.jpg",
    "district": "Rajshahi",
    "harvestDate": "2027-05-20T00:00:00.000Z",
    "totalKg": 500,
    "availableKg": 500,
    "pricePerKg": 120,
    "minOrderKg": 5,
    "deliveryCharge": 100,
    "status": "open",
    "operatorName": "Rahim Uddin",
    "operatorEmail": "rahim@example.com",
    "farmName": "Barind Mango Farm",
    "createdAt": "2026-12-10T09:00:00.000Z"
  },
  {
    "_id": "691f1c2a4f8e5b0012345006",
    "cropId": "691f1c2a4f8e5b0012345007",
    "cropName": "Deshi Tomato",
    "category": "Vegetable",
    "title": "Fresh Organic Tomato from Bogura",
    "description": "Naturally grown fresh tomatoes collected from local farms.",
    "image": "https://example.com/tomato-batch.jpg",
    "district": "Bogura",
    "harvestDate": "2027-01-15T00:00:00.000Z",
    "totalKg": 300,
    "availableKg": 220,
    "pricePerKg": 45,
    "minOrderKg": 5,
    "deliveryCharge": 80,
    "status": "open",
    "operatorName": "Karim Ahmed",
    "operatorEmail": "karim@example.com",
    "farmName": "Bogura Fresh Farm",
    "createdAt": "2026-12-11T10:30:00.000Z"
  },
  {
    "_id": "691f1c2a4f8e5b0012345008",
    "cropId": "691f1c2a4f8e5b0012345009",
    "cropName": "Miniket Rice",
    "category": "Rice & Grain",
    "title": "Premium Miniket Rice from Dinajpur",
    "description": "Quality locally harvested Miniket rice, carefully processed and packed.",
    "image": "https://example.com/miniket-rice.jpg",
    "district": "Dinajpur",
    "harvestDate": "2027-01-25T00:00:00.000Z",
    "totalKg": 1000,
    "availableKg": 750,
    "pricePerKg": 65,
    "minOrderKg": 10,
    "deliveryCharge": 120,
    "status": "open",
    "operatorName": "Abdul Karim",
    "operatorEmail": "abdul@example.com",
    "farmName": "Dinajpur Grain House",
    "createdAt": "2026-12-12T08:00:00.000Z"
  }
]