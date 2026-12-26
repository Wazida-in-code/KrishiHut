import { Router } from "express";
import SSLCommerzPayment from 'sslcommerz-lts'
import 'dotenv/config'
import { ObjectId } from "mongodb";
import { ordersCollection } from "../orders/orders.model.ts";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

const getSSLCz = () =>
  new SSLCommerzPayment(
    process.env.SSLCOMMERZ_STORE_ID,
    process.env.SSLCOMMERZ_STORE_PASS,
    process.env.SSLCOMMERZ_STORE_IS_LIVE === 'true'
  );

paymentRouter.get('/', paymentController.getAllPayments)

// Browser redirect from SSLCommerz (temporary: validates/updates here per instructor flow; move to IPN later).
paymentRouter.post('/success', async (req, res) => {
  console.log('success on server', req.body);
  const tranId = req.body?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : '';
  const { val_id } = req.body;
  const validationData = {
    val_id,
  };

  try {
    const validationRes = await getSSLCz().validate(validationData);
    console.log('after validation: ', validationRes);

    if (validationRes.status === 'VALID' || validationRes.status === 'VALIDATED') {
      // update payment status
      await ordersCollection.updateOne(
        { tranId: String(tranId) },
        { $set: { paymentStatus: 'paid', status: 'confirmed' } }
      );
      return res.redirect(`${process.env.CLIENT_HOST_URL || 'http://localhost:3000'}/payment/success${q}`);
    }
  } catch (error) {
    console.error('Payment success validation failed:', error);
  }

  return res.redirect(`${process.env.CLIENT_HOST_URL || 'http://localhost:3000'}/payment/fail${q}`);
});

paymentRouter.post('/fail', (req, res) => {
  console.log('fail on server', req.body);
  const tranId = req.body?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : '';
  return res.redirect(`${process.env.CLIENT_HOST_URL || 'http://localhost:3000'}/payment/fail${q}`);
});

paymentRouter.post('/cancel', (req, res) => {
  console.log('cancel on server', req.body);
  const tranId = req.body?.tran_id;
  const q = tranId ? `?tran_id=${encodeURIComponent(String(tranId))}` : '';
  return res.redirect(`${process.env.CLIENT_HOST_URL || 'http://localhost:3000'}/payment/cancel${q}`);
});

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
        const tran_id = order.tranId; // use stored order tranId so callback can match this order

        console.log("Payment init order:", { orderId: order._id?.toString(), total_amount, tran_id });

        const data = {
            total_amount,
            currency: 'BDT',
            tran_id,
            success_url: `${process.env.SERVER_HOST_URL || 'http://localhost:5000'}/api/v1/payments/success`,
            fail_url: `${process.env.SERVER_HOST_URL || 'http://localhost:5000'}/api/v1/payments/fail`,
            cancel_url: `${process.env.SERVER_HOST_URL || 'http://localhost:5000'}/api/v1/payments/cancel`,
            ipn_url: `${process.env.SERVER_HOST_URL || 'http://localhost:5000'}/api/v1/payments/ipn`,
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


        const apiResponse = await getSSLCz().init(data);
        // Redirect the user to payment gateway
        const GatewayPageURL = apiResponse.GatewayPageURL;
        console.log('Redirecting to: ', GatewayPageURL);
        return res.send({ success: true, url: GatewayPageURL });
    } catch (error) {
        console.error('Payment init failed:', error);
        return res.status(500).json({ success: false, message: 'Payment initiation failed.' });
    }
})
