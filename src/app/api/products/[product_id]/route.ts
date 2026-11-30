import { NextResponse } from "next/server";
import { createClient } from "@/supabase/server";

type Context = { params: Promise<{ product_id: string }> };

export async function PUT(request: Request, { params }: Context) {
  try {
    const { product_id } = await params;
    const body = await request.json();
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("products")
      .update({
        name: body.name,
        description: body.description,
        price: body.price,
        quantity: body.quantity,
        image_url: body.image_url,
        type: body.type,
        details: body.details,
      })
      .eq("product_id", product_id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json(
      { error: "Invalid request body or server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  try {
    const { product_id } = await params;
    const supabase = await createClient();

    const { error } = await supabase.from("products").delete().eq("product_id", product_id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}
