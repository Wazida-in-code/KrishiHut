import { Router } from "express";
import SSLCommerzPayment from 'sslcommerz-lts'
import 'dotenv/config'
import { randomBytes } from "node:crypto";
import { ObjectId } from "mongodb";
import { ordersCollection } from "../orders/orders.model.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get('/', paymentController.getAllPayments)

paymentRouter.post('/init', async (req, res) => {
    try {
        const paymentData = req.body;
        console.log("Payment init data:", paymentData);

        const orderId = typeof paymentData?.orderId === 'string' ? paymentData.orderId : '';
        if (!ObjectId.isValid(orderId)) {
            return res.status(400).json({ success: false, message: 'A valid orderId is required.' });
        }

        const order = await ordersCollection.findOne({ _id: new ObjectId(orderId) });
        if (!order) {
            return res.status(404).json({ success: false, message: 'Order not found.' });
        }

        const total_amount = Number(order.quantityKg) * Number(order.pricePerKg) + Number(order.deliveryCharge);
        const tran_id = `KH-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`; // unique for each api call

        console.log("Payment init order:", { orderId: order._id?.toString(), total_amount, tran_id });

        const data = {
            total_amount,
            currency: 'BDT',
            tran_id,
            success_url: 'http://localhost:3000/payment/success',
            fail_url: 'http://localhost:3000/payment/fail',
            cancel_url: 'http://localhost:3000/payment/cancel',
            ipn_url: 'http://localhost:5000/api/v1/payments/ipn',
            shipping_method: 'Courier',
            product_name: String(order.cropName || 'Harvest Pre-order'),
            product_category: 'Agriculture',
            product_profile: 'general',
            cus_name: order.buyerName || 'Customer',
            cus_email: order.buyerEmail || 'customer@example.com',
            cus_add1: order.deliveryAddress || 'Bangladesh',
            cus_add2: order.deliveryDistrict || 'Dhaka',
            cus_city: order.deliveryDistrict || 'Dhaka',
            cus_state: order.deliveryDistrict || 'Dhaka',
            cus_postcode: '1000',
            cus_country: 'Bangladesh',
            cus_phone: order.buyerPhone || '01711111111',
            cus_fax: order.buyerPhone || '01711111111',
            ship_name: order.buyerName || 'Customer',
            ship_add1: order.deliveryAddress || 'Bangladesh',
            ship_add2: order.deliveryDistrict || 'Dhaka',
            ship_city: order.deliveryDistrict || 'Dhaka',
            ship_state: order.deliveryDistrict || 'Dhaka',
            ship_postcode: '1000',
            ship_country: 'Bangladesh',
        };

        const sslcz = new SSLCommerzPayment(
            process.env.SSLCOMMERZ_STORE_ID,
            process.env.SSLCOMMERZ_STORE_PASS,
            process.env.SSLCOMMERZ_STORE_IS_LIVE === 'true');

        const apiResponse = await sslcz.init(data);
        // Redirect the user to payment gateway
        const GatewayPageURL = apiResponse.GatewayPageURL;
        console.log('Redirecting to: ', GatewayPageURL);
        return res.send({ success: true, url: GatewayPageURL });
    } catch (error) {
        console.error('Payment init failed:', error);
        return res.status(500).json({ success: false, message: 'Payment initiation failed.' });
    }
})