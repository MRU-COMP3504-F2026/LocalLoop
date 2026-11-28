import { NextResponse } from "next/server";
import { createClient } from "@/supabase/server";

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase.from("products").select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("products")
      .insert({
        product_id: body.product_id ?? crypto.randomUUID(),
        business_id: body.business_id,
        name: body.name,
        description: body.description,
        price: body.price,
        quantity: body.quantity,
        image_url: body.image_url,
        type: body.type,
        details: body.details,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data }, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload or server error" },
      { status: 500 },
    );
  }
}
