import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2023-10-16" });

export async function POST(req: Request) {
  try {
    const { priceId } = await req.json();
    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: { get(name) { return cookieStore.get(name)?.value; } },
    });
    
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new NextResponse("Unauthorized", { status: 401 });

    const { data: gateway } = await supabase.from('gateways').select('id').eq('user_id', user.id).limit(1).single();
    if (!gateway) return new NextResponse("No gateway found", { status: 400 });

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ["card"],
      mode: "subscription",
      customer_email: user.email,
      line_items: [{ price: priceId, quantity: 1 }],
      subscription_data: { trial_period_days: 15 }, // 15 DAYS TRIAL LOGIC
      success_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?checkout_success=true`,
      cancel_url: `${process.env.NEXT_PUBLIC_SITE_URL}/#pricing`,
      client_reference_id: gateway.id,
    });

    return NextResponse.json({ url: session.url });
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
        }
