import { NextResponse } from "next/server";
import Stripe from "stripe";
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, { apiVersion: "2023-10-16" });

export async function POST(req: Request) {
  try {
    const cookieStore = await cookies();
    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      cookies: { get(name) { return cookieStore.get(name)?.value; } },
    });

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new NextResponse("Unauthorized", { status: 401 });

    const { data: gateway } = await supabase.from('gateways').select('stripe_customer_id').eq('user_id', user.id).limit(1).single();
    if (!gateway?.stripe_customer_id) return new NextResponse("No active subscription", { status: 400 });

    const portalSession = await stripe.billingPortal.sessions.create({
      customer: gateway.stripe_customer_id,
      return_url: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard`,
    });

    return NextResponse.json({ url: portalSession.url });
  } catch (error) {
    return new NextResponse("Internal Error", { status: 500 });
  }
}
