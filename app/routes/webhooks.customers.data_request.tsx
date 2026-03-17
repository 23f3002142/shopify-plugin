import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

/**
 * Mandatory compliance webhook: customers/data_request
 * 
 * Shopify sends this webhook when a customer requests their data from a store.
 * The app must respond with any customer data it has stored.
 * 
 * HMAC verification is handled automatically by authenticate.webhook()
 * If HMAC is invalid, it returns 401 Unauthorized automatically.
 * 
 * @see https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);
  console.log("Customer data request payload:", JSON.stringify(payload, null, 2));

  // Extract customer info from payload
  const customerId = payload.customer?.id;
  const customerEmail = payload.customer?.email;
  const shopDomain = payload.shop_domain;

  // Log the data request for compliance tracking
  console.log(`[COMPLIANCE] Data request received for customer ${customerId} (${customerEmail}) from shop ${shopDomain}`);

  // This app stores blog posts associated with shops, not individual customer data.
  // If your app stores customer-specific data, you would:
  // 1. Query your database for all data associated with this customer
  // 2. Format the data according to privacy requirements
  // 3. Send the data to the merchant (usually via email or secure download)
  
  // For this app, we acknowledge the request but have no customer-specific data to return
  // The shop settings and blog posts are merchant data, not customer data.

  // Return 200 OK to acknowledge receipt
  return new Response(JSON.stringify({ 
    received: true,
    message: "Data request acknowledged. This app does not store customer-specific data."
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
};
