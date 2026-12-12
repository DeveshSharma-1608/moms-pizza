import { createServerFn } from "@tanstack/react-start";
import { getRequest } from "@tanstack/react-start/server";
import { z } from "zod";

const itemSchema = z.object({
  productId: z.string().uuid(),
  quantity: z.number().int().min(1).max(30),
  optionIds: z.array(z.string().uuid()).max(20).default([]),
  instructions: z.string().trim().max(300).default(""),
});

const placeOrderSchema = z.object({
  customerName: z.string().trim().min(2).max(80),
  customerPhone: z
    .string()
    .trim()
    .regex(/^(\+91[- ]?)?[6-9]\d{9}$/, "Enter a valid Indian mobile number"),
  customerEmail: z.string().trim().email().max(160).optional().or(z.literal("")),
  addressLine: z.string().trim().min(8).max(300),
  landmark: z.string().trim().max(150).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Enter a valid 6 digit pincode")
    .optional()
    .or(z.literal("")),
  deliveryNotes: z.string().trim().max(300).optional().or(z.literal("")),
  paymentMethod: z.literal("cod"),
  items: z.array(itemSchema).min(1).max(40),
});

export type PlaceOrderInput = z.infer<typeof placeOrderSchema>;

function generateOrderNumber(): string {
  const d = new Date();
  const stamp = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, "0")}${String(
    d.getDate(),
  ).padStart(2, "0")}`;
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `MMP-${stamp}-${rand}`;
}

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => placeOrderSchema.parse(data))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    // Optional customer session: guests may order without an account.
    let userId: string | null = null;
    const authHeader = getRequest()?.headers.get("authorization");
    if (authHeader?.startsWith("Bearer ")) {
      const token = authHeader.slice(7);
      const { data: userData } = await supabaseAdmin.auth.getUser(token);
      userId = userData?.user?.id ?? null;
    }

    const { data: settings } = await supabaseAdmin.from("settings").select("*").eq("id", 1).single();
    if (settings && !settings.is_accepting_orders) {
      throw new Error("The kitchen is not accepting orders right now. Please try again later.");
    }

    const productIds = [...new Set(data.items.map((i) => i.productId))];
    const optionIds = [...new Set(data.items.flatMap((i) => i.optionIds))];

    const { data: products, error: productError } = await supabaseAdmin
      .from("products")
      .select("id, name, price, image_url, is_available")
      .in("id", productIds);
    if (productError) throw new Error("Could not verify the menu items.");

    const options = optionIds.length
      ? (
          await supabaseAdmin
            .from("product_options")
            .select("id, name, kind, extra_price")
            .in("id", optionIds)
        ).data ?? []
      : [];

    const productMap = new Map((products ?? []).map((p) => [p.id, p]));
    const optionMap = new Map(options.map((o) => [o.id, o]));

    let itemsTotal = 0;
    const orderItems = data.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) throw new Error("One of the items is no longer on the menu.");
      if (!product.is_available) throw new Error(`${product.name} is currently unavailable.`);

      const chosen = item.optionIds.map((id) => {
        const opt = optionMap.get(id);
        if (!opt) throw new Error("An invalid customisation was selected.");
        return { id: opt.id, name: opt.name, kind: opt.kind, extra_price: Number(opt.extra_price) };
      });

      const unitPrice =
        Number(product.price) + chosen.reduce((sum, o) => sum + Number(o.extra_price), 0);
      const lineTotal = unitPrice * item.quantity;
      itemsTotal += lineTotal;

      return {
        product_id: product.id,
        product_name: product.name,
        image_url: product.image_url,
        unit_price: unitPrice,
        quantity: item.quantity,
        line_total: lineTotal,
        options: chosen,
        special_instructions: item.instructions || null,
      };
    });

    const minOrder = Number(settings?.min_order_amount ?? 0);
    if (itemsTotal < minOrder) {
      throw new Error(`Minimum order value is ₹${minOrder}.`);
    }

    const baseFee = Number(settings?.delivery_fee ?? 0);
    const freeAbove = Number(settings?.free_delivery_above ?? 0);
    const deliveryFee = freeAbove > 0 && itemsTotal >= freeAbove ? 0 : baseFee;
    const grandTotal = itemsTotal + deliveryFee;

    let orderNumber = generateOrderNumber();
    let inserted = null;
    for (let attempt = 0; attempt < 4 && !inserted; attempt++) {
      const { data: order, error } = await supabaseAdmin
        .from("orders")
        .insert({
          order_number: orderNumber,
          user_id: userId,
          customer_name: data.customerName,
          customer_phone: data.customerPhone,
          customer_email: data.customerEmail || null,
          address_line: data.addressLine,
          landmark: data.landmark || null,
          city: data.city || null,
          pincode: data.pincode || null,
          delivery_notes: data.deliveryNotes || null,
          items_total: itemsTotal,
          delivery_fee: deliveryFee,
          grand_total: grandTotal,
          payment_method: "cod",
          payment_status: "pending",
          status: "pending",
          estimated_minutes: 40,
        })
        .select()
        .single();
      if (!error && order) {
        inserted = order;
        break;
      }
      if (error && !error.message.includes("duplicate")) throw new Error("Could not place the order.");
      orderNumber = generateOrderNumber();
    }
    if (!inserted) throw new Error("Could not place the order. Please try again.");

    const { error: itemsError } = await supabaseAdmin
      .from("order_items")
      .insert(orderItems.map((i) => ({ ...i, order_id: inserted.id })));
    if (itemsError) {
      await supabaseAdmin.from("orders").delete().eq("id", inserted.id);
      throw new Error("Could not save the order items.");
    }

    await supabaseAdmin.from("notifications").insert({
      title: `New order ${inserted.order_number}`,
      body: `${data.customerName} • ₹${Math.round(grandTotal)} • ${orderItems.length} item(s)`,
      order_id: inserted.id,
    });

    return {
      orderNumber: inserted.order_number,
      grandTotal,
      estimatedMinutes: inserted.estimated_minutes,
    };
  });

export const getOrderByNumber = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) =>
    z.object({ orderNumber: z.string().trim().min(6).max(40) }).parse(data),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("*, order_items(*)")
      .eq("order_number", data.orderNumber)
      .maybeSingle();
    if (!order) return null;
    return {
      ...order,
      customer_phone: `••••••${order.customer_phone.slice(-4)}`,
      customer_email: null,
    };
  });
