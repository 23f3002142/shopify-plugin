import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import db from "../db.server";

/**
 * Mandatory compliance webhook: shop/redact
 * 
 * Shopify sends this webhook 48 hours after a store owner uninstalls the app.
 * The app must delete all data associated with that shop.
 * 
 * HMAC verification is handled automatically by authenticate.webhook()
 * If HMAC is invalid, it returns 401 Unauthorized automatically.
 * 
 * @see https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance
 */
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic, payload } = await authenticate.webhook(request);

  console.log(`Received ${topic} webhook for ${shop}`);
  console.log("Shop redact payload:", JSON.stringify(payload, null, 2));

  // Extract shop info from payload
  const shopId = payload.shop_id;
  const shopDomain = payload.shop_domain;

  // Log the redaction request for compliance tracking
  console.log(`[COMPLIANCE] Shop redact request received for shop ${shopId} (${shopDomain})`);

  try {
    // Delete all app data for this shop
    // Note: This may have already been done by app/uninstalled webhook,
    // but we ensure complete cleanup here as required by Shopify compliance.

    // 1. Find shop settings
    const shopSettings = await db.shopSettings.findUnique({
      where: { shop: shopDomain },
    });

    if (shopSettings) {
      // 2. Delete all OutblogPost records for this shop
      const deletedPosts = await db.outblogPost.deleteMany({
        where: { shopSettingsId: shopSettings.id },
      });
      console.log(`[COMPLIANCE] Deleted ${deletedPosts.count} blog posts for shop ${shopDomain}`);

      // 3. Delete ShopSettings
      await db.shopSettings.delete({
        where: { shop: shopDomain },
      });
      console.log(`[COMPLIANCE] Deleted shop settings for ${shopDomain}`);
    }

    // 4. Delete ALL sessions for this shop
    const deletedSessions = await db.session.deleteMany({
      where: { shop: shopDomain },
    });
    console.log(`[COMPLIANCE] Deleted ${deletedSessions.count} sessions for shop ${shopDomain}`);

    console.log(`[COMPLIANCE] Shop redact completed successfully for ${shopDomain}`);

    // Return 200 OK to confirm data deletion
    return new Response(JSON.stringify({ 
      received: true,
      message: "Shop data redacted successfully."
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });

  } catch (error) {
    console.error(`[COMPLIANCE] Error during shop redact for ${shopDomain}:`, error);
    
    // Still return 200 to acknowledge receipt - Shopify expects this
    // Log the error for manual follow-up if needed
    return new Response(JSON.stringify({ 
      received: true,
      message: "Shop redact request received. Some data may require manual cleanup.",
      error: error instanceof Error ? error.message : "Unknown error"
    }), {
      status: 200,
      headers: { "Content-Type": "application/json" }
    });
  }
};
