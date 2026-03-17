import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

/**
 * Mandatory compliance webhook: customers/redact
 * 
 * Shopify sends this webhook when a store owner requests deletion of customer data
 * on behalf of a customer (GDPR/privacy law compliance).
 * 
 * HMAC verification is handled automatically by authenticate.webhook()
 * If HMAC is invalid, it returns 401 Unauthorized automatically.
 * 
 * @see https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);
  console.log("Customer redact payload:", JSON.stringify(payload, null, 2));

  // Extract customer info from payload
  const customerId = payload.customer?.id;
  const customerEmail = payload.customer?.email;
  const shopDomain = payload.shop_domain;
  const ordersToRedact = payload.orders_to_redact || [];

  // Log the redaction request for compliance tracking
  console.log(`[COMPLIANCE] Redact request received for customer ${customerId} (${customerEmail}) from shop ${shopDomain}`);
  console.log(`[COMPLIANCE] Orders to redact: ${ordersToRedact.length}`);

  // This app stores blog posts associated with shops, not individual customer data.
  // If your app stores customer-specific data, you would:
  // 1. Delete all data associated with this customer ID
  // 2. Delete any data associated with the orders listed in orders_to_redact
  // 3. Log the deletion for compliance audit trail
  
  // For this app, we acknowledge the request but have no customer-specific data to delete
  // The shop settings and blog posts are merchant data, not customer data.

  // Return 200 OK to acknowledge receipt and confirm no customer data exists
  return new Response(JSON.stringify({ 
    received: true,
    message: "Redact request acknowledged. This app does not store customer-specific data."
  }), {
    status: 200,
    headers: { "Content-Type": "application/json" }
  });
};
