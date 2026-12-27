export type ChatRole = "guest" | "user" | "operator" | "admin";

export type FaqItem = {
  id: string;
  question: string;
  answer: string;
  keywords: string[];
  roles: ChatRole[];
};

const ALL_ROLES: ChatRole[] = ["guest", "user", "operator", "admin"];
const AUTH_ROLES: ChatRole[] = ["user", "operator", "admin"];

export const ROLE_ACCESS_MESSAGE =
  "Sorry! This information or feature is not available for your account role. Please access the appropriate account to use this feature.";

export const faqs: FaqItem[] = [
  // Shared / general
  {
    id: "what-is-krishihut",
    question: "What is KrishiHut?",
    answer:
      "KrishiHut is a Farm-to-Home Harvest Pre-Order Platform for Bangladesh. Verified farmer groups (Operators) publish upcoming harvest batches, and Buyers can pre-order fresh produce in whole kilograms before harvest and pay online through SSLCommerz (sandbox).",
    keywords: ["krishihut", "what is", "about", "platform", "farm to home", "pre-order platform"],
    roles: ALL_ROLES,
  },
  {
    id: "how-it-works",
    question: "How does KrishiHut work?",
    answer:
      "Farmers/Operators create harvest batches with crop, quantity, harvest date, district, and price. Buyers browse open batches, place pre-orders in whole kilograms, and pay online in BDT through SSLCommerz sandbox. The platform tracks order and batch status from pre-order to delivery.",
    keywords: ["how it works", "how does", "process", "steps", "work"],
    roles: ALL_ROLES,
  },
  {
    id: "available-crops",
    question: "What crops are available on KrishiHut?",
    answer:
      "Available crops depend on active crops added by Admin and open harvest batches published by verified Operators. You can browse the Batches page and filter by crop, district, and harvest date to see what is currently available.",
    keywords: ["crops", "available", "vegetable", "fruit", "what crops", "seasonal", "produce", "browse crops"],
    roles: ALL_ROLES,
  },
  {
    id: "registration",
    question: "How do I register on KrishiHut?",
    answer:
      "You can register as a Buyer or as an Operator (farmer group) using email and password. Buyers can start browsing and ordering after login. Operators can register, but they must be verified by an Admin before creating harvest batches. Admin accounts are created by a trusted method (not public registration).",
    keywords: ["register", "sign up", "signup", "create account", "registration", "join"],
    roles: ALL_ROLES,
  },

  // Guest / buyer buying flow
  {
    id: "how-to-preorder",
    question: "How do I pre-order a harvest batch?",
    answer:
      "To pre-order: log in as a Buyer, open the Batches page, choose an open batch, enter the quantity in whole kilograms (meeting the minimum order), and confirm. Your order is created and you will be sent to SSLCommerz sandbox payment to complete payment.",
    keywords: ["pre-order", "preorder", "order", "how to buy", "buy", "purchase", "batch order", "buying process"],
    roles: ["guest", "user"],
  },
  {
    id: "payment-method",
    question: "How does payment work?",
    answer:
      "KrishiHut uses SSLCommerz Sandbox for online payment in BDT. When a Buyer places an order, a payment is started. The order is confirmed only after successful payment validation. If payment fails or is cancelled, the order stays unpaid and the Buyer can retry payment until the harvest date.",
    keywords: ["payment", "pay", "sslcommerz", "bkash", "card", "checkout", "gateway", "bdt"],
    roles: ["guest", "user"],
  },
  {
    id: "delivery",
    question: "How does delivery work?",
    answer:
      "Each batch shows a flat delivery charge set by the Operator. Delivery scheduling and logistics coordination are handled outside the platform. KrishiHut tracks batch/order status (dispatched/delivered) but does not provide in-app delivery tracking.",
    keywords: ["delivery", "shipping", "deliver", "charge", "logistics", "track"],
    roles: ["guest", "user"],
  },

  // Buyer
  {
    id: "buyer-order-history",
    question: "Where can I see my order history?",
    answer:
      "As a Buyer, you can see your own orders and payment details in your dashboard (Orders/Payments sections). You can check order status, payment status, quantity, and total amount (BDT).",
    keywords: ["order history", "my orders", "past orders", "dashboard orders", "buyer orders", "track my order"],
    roles: ["user"],
  },
  {
    id: "buyer-cancel-refund",
    question: "Can I cancel my order or get a refund?",
    answer:
      "Buyers cannot cancel a confirmed/paid order from the platform. If an Operator cancels an open batch, confirmed paid orders are marked as refund pending. Actual refund processing is handled outside the platform and is not automatic in KrishiHut.",
    keywords: ["cancel", "refund", "money back", "return", "refund pending", "cancel order"],
    roles: ["user"],
  },
  {
    id: "buyer-storage-tips",
    question: "How should I store fresh crops after delivery?",
    answer:
      "General tips: keep leafy vegetables cool and slightly moist, store tomatoes at room temperature until ripe, keep potatoes/onions in a dry ventilated place, and refrigerate cut or ripe produce in clean containers. Always wash produce before use and follow crop-specific freshness needs.",
    keywords: ["storage", "store", "fresh", "keep", "refrigerate", "preserve", "shelf life"],
    roles: ["user"],
  },
  {
    id: "buyer-recipes",
    question: "Can you suggest simple recipes or usage ideas?",
    answer:
      "Yes. For common harvest crops: use tomatoes/potatoes for mixed vegetable curry, leafy greens for stir-fry or bhaji, cucumbers for salad, and seasonal fruits for fresh juice or fruit bowls. If you tell me the crop name, I can suggest a simple Bangladeshi-style idea.",
    keywords: ["recipe", "cook", "cooking", "meal", "how to use", "food idea", "dish"],
    roles: ["user"],
  },

  // Operator
  {
    id: "operator-verification",
    question: "How does operator verification work?",
    answer:
      "Operator accounts register as unverified. An Admin reviews the application and can approve or reject it. While unverified, an Operator cannot create harvest batches. If rejected, the Operator can update profile details and wait for Admin approval later (no separate re-application flow).",
    keywords: ["verification", "verify", "unverified", "pending", "rejected", "approve", "operator verification"],
    roles: ["operator"],
  },
  {
    id: "operator-create-batch",
    question: "How do I create or manage a harvest batch?",
    answer:
      "A verified Operator can create a batch from the operator dashboard by selecting an active crop and entering district, harvest date (future), total quantity (kg), price per kg (BDT), minimum order kg, and delivery charge. Batches can be edited only while open; status can move open -> dispatched -> delivered, or open -> cancelled.",
    keywords: ["create batch", "add batch", "manage batch", "edit batch", "harvest batch", "batch form", "farm management"],
    roles: ["operator"],
  },
  {
    id: "operator-orders-payments",
    question: "How can operators see orders and payments?",
    answer:
      "Operators can view orders for their own batches in the dashboard. They can track batch/order status and related payment progress for those orders. Operators cannot access other operators' orders or admin-only platform data.",
    keywords: ["operator orders", "batch orders", "operator payment", "received orders", "my batch orders"],
    roles: ["operator"],
  },
  {
    id: "operator-pricing-availability",
    question: "How should I set pricing and availability?",
    answer:
      "Set a clear price per kg in BDT, a realistic total quantity, and a minimum order that fits your harvest. Keep harvest date and availability accurate. You can edit an open batch, but total quantity cannot be reduced below already sold quantity.",
    keywords: ["pricing", "price", "availability", "quantity", "minimum order", "harvest date", "stock"],
    roles: ["operator"],
  },
  {
    id: "operator-dashboard-help",
    question: "What can I do in the operator dashboard?",
    answer:
      "In the operator dashboard you can manage your profile/farm info, create and manage your harvest batches, review orders for your batches, and track batch status updates. Batch creation is available only after Admin verification.",
    keywords: ["operator dashboard", "dashboard", "operator help", "what can operator do"],
    roles: ["operator"],
  },

  // Admin
  {
    id: "admin-user-management",
    question: "How does admin user management work?",
    answer:
      "Admins can view users and manage roles through the admin dashboard/API. Admin accounts are created by a trusted method (not public registration). Admins can also monitor platform activity across users, batches, and payments.",
    keywords: ["user management", "manage users", "change role", "admin users", "roles"],
    roles: ["admin"],
  },
  {
    id: "admin-operator-verification",
    question: "How do admins verify operators?",
    answer:
      "Admins review pending operator applications and can approve or reject them. Approving sets the operator as verified so they can create batches. Rejection keeps them unverified (no rejection reason stored).",
    keywords: ["verify operator", "operator approval", "pending operators", "reject operator", "approve operator"],
    roles: ["admin"],
  },
  {
    id: "admin-crop-management",
    question: "How does crop management work for admins?",
    answer:
      "Admins can create, update, and manage crops (name and optional image). A crop referenced by any batch cannot be deleted; deactivate it instead. Only active crops can be selected for new batches.",
    keywords: ["crop management", "add crop", "edit crop", "delete crop", "deactivate crop", "admin crops"],
    roles: ["admin"],
  },
  {
    id: "admin-batch-monitoring",
    question: "How can admins monitor batches and platform activity?",
    answer:
      "Admins can monitor all batches, users, and transactions from admin views. They can review platform-wide status, operator activity, and order/payment records for oversight and reporting.",
    keywords: ["monitor batches", "platform monitoring", "all batches", "reports", "admin dashboard", "transactions"],
    roles: ["admin"],
  },
  {
    id: "admin-payments-reports",
    question: "What payment/report information can admins see?",
    answer:
      "Admins can monitor payment/transaction records and platform totals in admin dashboards. Financial figures should be based on stored order snapshots and successful payments (not current batch prices).",
    keywords: ["admin payments", "reports", "transactions", "revenue", "platform revenue", "analytics"],
    roles: ["admin"],
  },
];
