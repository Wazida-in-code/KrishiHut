import "dotenv/config";
import SSLCommerzPayment from "sslcommerz-lts";
import { ObjectId } from "mongodb";
import { ordersCollection } from "../orders/orders.model.ts";
import { paymentsCollection } from "./payment.model.ts";

const getSSLCz = () =>
  new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === "true"
  );

const loadAllPayments = async () => {
  const cursor = paymentsCollection.find();
  const result = await cursor.toArray();
  return result;
};

const initPayment = async (paymentData: Record<string, unknown>) => {
  console.log("Payment init data:", paymentData);

  const orderId = typeof paymentData?.orderId === "string" ? paymentData.orderId : "";
  if (!ObjectId.isValid(orderId)) {
    return { status: 400, body: { success: false, message: "A valid orderId is required." } };
  }

  const order = await ordersCollection.findOne({ _id: new ObjectId(orderId) });
  if (!order) {
    return { status: 404, body: { success: false, message: "Order not found." } };
  }

  const total_amount = Number(order.quantityKg) * Number(order.pricePerKg) + Number(order.deliveryCharge);
  const tran_id = order.tranId; // use stored order tranId so callback can match this order

  console.log("Payment init order:", { orderId: order._id?.toString(), total_amount, tran_id });

  const data = {
    total_amount,
    currency: "BDT",
    tran_id,
    success_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/success`,
    fail_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/fail`,
    cancel_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/cancel`,
    ipn_url: `${process.env.SERVER_HOST_URL || "http://localhost:5000"}/api/v1/payments/ipn`,
    shipping_method: "Courier",
    product_name: String(order.cropName || "Harvest Pre-order"),
    product_category: "Agriculture",
    product_profile: "general",
    cus_name: order.buyerName || "Customer",
    cus_email: order.buyerEmail || "customer@example.com",
    cus_add1: order.deliveryAddress || "Bangladesh",
    cus_add2: order.deliveryDistrict || "Dhaka",
    cus_city: order.deliveryDistrict || "Dhaka",
    cus_state: order.deliveryDistrict || "Dhaka",
    cus_postcode: "1000",
    cus_country: "Bangladesh",
    cus_phone: order.buyerPhone || "01711111111",
    cus_fax: order.buyerPhone || "01711111111",
    ship_name: order.buyerName || "Customer",
    ship_add1: order.deliveryAddress || "Bangladesh",
    ship_add2: order.deliveryDistrict || "Dhaka",
    ship_city: order.deliveryDistrict || "Dhaka",
    ship_state: order.deliveryDistrict || "Dhaka",
    ship_postcode: "1000",
    ship_country: "Bangladesh",
  };

  const apiResponse = await getSSLCz().init(data);
  const GatewayPageURL = apiResponse.GatewayPageURL;
  console.log("Redirecting to: ", GatewayPageURL);
  return { status: 200, body: { success: true, url: GatewayPageURL } };
};

const validateAndConfirmSuccess = async (tranId: string, valId: string) => {
  const validationRes = await getSSLCz().validate({ val_id: valId });
  console.log("after validation: ", validationRes);

  if (validationRes.status === "VALID" || validationRes.status === "VALIDATED") {
    // update payment status
    await ordersCollection.updateOne(
      { tranId: String(tranId) },
      { $set: { paymentStatus: "paid", status: "confirmed" } }
    );
    return true;
  }

  return false;
};

export default {
  loadAllPayments,
  initPayment,
  validateAndConfirmSuccess,
};
