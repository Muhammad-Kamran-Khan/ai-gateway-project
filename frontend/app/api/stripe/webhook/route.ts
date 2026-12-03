import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createClient } from '@supabase/supabase-js';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2023-10-16" });
const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);

export async function POST(req: Request) {
  const body = await req.text();
  const signature = req.headers.get("Stripe-Signature") as string;
  let event: Stripe.Event;

  try {
    event = stripe.webhooks.constructEvent(body, signature, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch (error: any) {
    return new NextResponse(`Webhook Error: ${error.message}`, { status: 400 });
  }

  const session = event.data.object as Stripe.Checkout.Session;
  const subscription = event.data.object as Stripe.Subscription;

  // Jab user trial start kare
  if (event.type === 'checkout.session.completed') {
    const gatewayId = session.client_reference_id;
    if (gatewayId) {
      await supabaseAdmin.from('gateways').update({
        stripe_subscription_id: session.subscription as string,
        stripe_customer_id: session.customer as string,
        plan_type: 'premium',
        stripe_status: 'trialing'
      }).eq('id', gatewayId);
    }
  }

  // Jab trial expire ho, payment charge ho, ya user cancel kare
  if (event.type === 'customer.subscription.updated' || event.type === 'customer.subscription.deleted') {
    await supabaseAdmin.from('gateways').update({
      stripe_status: subscription.status,
      trial_ends_at: subscription.trial_end ? new Date(subscription.trial_end * 1000).toISOString() : null,
      current_period_end: new Date(subscription.current_period_end * 1000).toISOString(),
    }).eq('stripe_subscription_id', subscription.id);
  }

  return new NextResponse("OK", { status: 200 });
}
