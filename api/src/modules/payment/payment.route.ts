import { Router } from "express";
import SSLCommerzPayment from 'sslcommerz-lts'
import 'dotenv/config'
import { randomBytes } from "node:crypto";
import paymentController from "./payment.controller.ts";

export const paymentRouter = Router();

paymentRouter.get('/', paymentController.getAllPayments)

paymentRouter.post('/init', (req, res) =>{
    const paymentData = req.body;
    console.log("Payment init data:", paymentData);

    const data = {
        total_amount: 100,
        currency: 'BDT',
        tran_id: `KH-${Date.now()}-${randomBytes(4).toString("hex").toUpperCase()}`, // unique tran_id for each api call
        success_url: 'http://localhost:3000/payment/success',
        fail_url: 'http://localhost:3000/payment/fail',
        cancel_url: 'http://localhost:3000/payment/cancel',
        ipn_url: 'http://localhost:5000/api/v1/payments/ipn',
        shipping_method: 'Courier',
        product_name: 'Computer.',
        product_category: 'Electronic',
        product_profile: 'general',
        cus_name: 'Customer Name',
        cus_email: 'customer@example.com',
        cus_add1: 'Dhaka',
        cus_add2: 'Dhaka',
        cus_city: 'Dhaka',
        cus_state: 'Dhaka',
        cus_postcode: '1000',
        cus_country: 'Bangladesh',
        cus_phone: '01711111111',
        cus_fax: '01711111111',
        ship_name: 'Customer Name',
        ship_add1: 'Dhaka',
        ship_add2: 'Dhaka',
        ship_city: 'Dhaka',
        ship_state: 'Dhaka',
        ship_postcode: 1000,
        ship_country: 'Bangladesh',
    };
    const sslcz = new SSLCommerzPayment(
        process.env.SSLCOMMERZ_STORE_ID, 
        process.env.SSLCOMMERZ_STORE_PASS, 
        process.env.SSLCOMMERZ_STORE_IS_LIVE === 'true');


    sslcz.init(data).then(apiResponse => {
        // Redirect the user to payment gateway
        let GatewayPageURL = apiResponse.GatewayPageURL
        res.send({success: true, url: GatewayPageURL})
        console.log('Redirecting to: ', GatewayPageURL)
    });
})