export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
};

export const faqs: FaqItem[] = [
  {
    id: "what-is-krishihut",
    question: "What is KrishiHut?",
    answer:
      "KrishiHut is a Farm-to-Home Harvest Pre-Order Platform for Bangladesh. Verified farmer groups (Operators) publish upcoming harvest batches, and Buyers can pre-order fresh produce in whole kilograms before harvest and pay online through SSLCommerz (sandbox).",
    keywords: ["krishihut", "what is", "about", "platform", "farm to home", "pre-order platform"],
  },
  {
    id: "how-to-preorder",
    question: "How do I pre-order a harvest batch?",
    answer:
      "To pre-order: log in as a Buyer, open the Batches page, choose an open batch, enter the quantity in whole kilograms (meeting the minimum order), and confirm. Your order is created and you will be sent to SSLCommerz sandbox payment to complete payment.",
    keywords: ["pre-order", "preorder", "order", "how to buy", "buy", "purchase", "batch order"],
  },
  {
    id: "payment-method",
    question: "How does payment work?",
    answer:
      "KrishiHut uses SSLCommerz Sandbox for online payment in BDT. When you place an order, a payment is started. Your order is confirmed only after successful payment validation. If payment fails or is cancelled, the order stays unpaid and you can retry payment until the harvest date.",
    keywords: ["payment", "pay", "sslcommerz", "bkash", "card", "checkout", "gateway"],
  },
  {
    id: "who-can-sell",
    question: "Who can sell products on KrishiHut?",
    answer:
      "Only verified Operator (farmer group) accounts can create and manage harvest batches. Operators must register and wait for Admin verification before they can publish batches.",
    keywords: ["sell", "seller", "farmer", "operator", "verified", "who can create", "vendor"],
  },
  {
    id: "operator-verification",
    question: "Why is my operator account not verified yet?",
    answer:
      "New Operator accounts start as unverified. An Admin reviews the application and approves or rejects it. While unverified, you cannot create batches. If rejected, you can update your profile and wait for an Admin to approve you manually later.",
    keywords: ["verification", "verify", "unverified", "pending", "rejected", "approve", "admin approval"],
  },
  {
    id: "order-status",
    question: "What do order and batch statuses mean?",
    answer:
      "Batches move from open to dispatched to delivered (or cancelled while open). Orders start as pending/unpaid. After successful payment an order becomes confirmed/paid. When the operator dispatches or delivers the batch, related orders move to dispatched or delivered. A failed payment makes the order failed so you can retry.",
    keywords: ["status", "pending", "confirmed", "dispatched", "delivered", "cancelled", "failed", "order status", "batch status"],
  },
  {
    id: "cancel-refund",
    question: "Can I cancel my order or get a refund?",
    answer:
      "Buyers cannot cancel a confirmed/paid order from the platform. If an Operator cancels an open batch, confirmed paid orders are marked as refund pending. Actual refund processing is handled outside the platform and is not automatic in KrishiHut.",
    keywords: ["cancel", "refund", "money back", "return", "refund pending"],
  },
  {
    id: "delivery",
    question: "How does delivery work?",
    answer:
      "Each batch shows a flat delivery charge set by the Operator. Delivery scheduling and logistics coordination are handled outside the platform. KrishiHut tracks the batch/order status (dispatched/delivered) but does not provide in-app delivery tracking.",
    keywords: ["delivery", "shipping", "deliver", "charge", "logistics", "track"],
  },
  {
    id: "available-crops",
    question: "What crops are available on KrishiHut?",
    answer:
      "Available crops depend on the active crops added by Admin and the open harvest batches published by verified Operators. You can browse the Batches page and filter by crop, district, and harvest date to see what is currently available.",
    keywords: ["crops", "available", "vegetable", "fruit", "what crops", "seasonal", "produce"],
  },
  {
    id: "contact-support",
    question: "How can I contact support?",
    answer:
      "KrishiHut does not have an in-app support ticket system. For help with an order, check your order details in your dashboard. For platform issues, contact the KrishiHut admin/team through the project's provided contact channel.",
    keywords: ["support", "contact", "help", "problem", "issue", "complaint"],
  },
];
