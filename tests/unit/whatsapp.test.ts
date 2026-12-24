import { describe, it, expect } from "vitest";
import {
  buildCartOrderMessage,
  buildProductOrderMessage,
  buildWhatsAppUrl,
  WHATSAPP_GENERAL_MESSAGE,
  WHATSAPP_NUMBER,
} from "@/lib/whatsapp";

describe("WhatsApp ordering message & URL builders", () => {
  it("formats a tee order message with colour, size, unit price, and total", () => {
    const msg = buildProductOrderMessage({
      productName: "Normal Tee",
      design: "Black",
      size: "L",
      quantity: 2,
      unitPricePesewas: 25000,
    });

    expect(msg).toContain("- Product: Normal Tee (Black)");
    expect(msg).toContain("- Size: L");
    expect(msg).toContain("- Quantity: 2");
    expect(msg).toContain("- Price: GH₵250 each");
    expect(msg).toContain("- Total: GH₵500");

    const url = buildWhatsAppUrl(msg);
    expect(url).toContain(`https://wa.me/${WHATSAPP_NUMBER}?text=`);
    expect(url).toContain("GH%E2%82%B5250");
    expect(url).toContain("%0A");
  });

  it("omits the Size line for one-size caps", () => {
    const msg = buildProductOrderMessage({
      productName: "Normal Cap",
      design: "Cream/Green",
      size: "ONE_SIZE",
      quantity: 1,
      unitPricePesewas: 15000,
    });

    expect(msg).toContain("- Product: Normal Cap (Cream/Green)");
    expect(msg).not.toContain("- Size:");
    expect(msg).toContain("- Quantity: 1");
    expect(msg).toContain("- Price: GH₵150 each");
    expect(msg).toContain("- Total: GH₵150");
  });

  it("formats a tracksuit order message with GH₵500 unit price and correct total", () => {
    const msg = buildProductOrderMessage({
      productName: "Tracksuit",
      design: "Black / Olive Floral",
      size: "M",
      quantity: 1,
      unitPricePesewas: 50000,
    });

    expect(msg).toContain("- Product: Tracksuit (Black / Olive Floral)");
    expect(msg).toContain("- Size: M");
    expect(msg).toContain("- Price: GH₵500 each");
    expect(msg).toContain("- Total: GH₵500");
  });

  it("formats a multi-item cart order message with grand total", () => {
    const msg = buildCartOrderMessage([
      {
        productName: "Tracksuit",
        design: "Black / Olive Floral",
        size: "L",
        quantity: 1,
        unitPricePesewas: 50000,
      },
      {
        productName: "Normal Cap",
        design: "Green/Yellow",
        size: "ONE_SIZE",
        quantity: 2,
        unitPricePesewas: 15000,
      },
    ]);

    expect(msg).toContain("1. Tracksuit (Black / Olive Floral) | Size: L | Qty: 1 | GH₵500 each (GH₵500)");
    expect(msg).toContain("2. Normal Cap (Green/Yellow) | Qty: 2 | GH₵150 each (GH₵300)");
    expect(msg).toContain("Total: GH₵800");
  });

  it("builds the general floating WhatsApp URL", () => {
    const url = buildWhatsAppUrl(WHATSAPP_GENERAL_MESSAGE);
    expect(url).toBe(
      `https://wa.me/${WHATSAPP_NUMBER}?text=Hello%20Black%20Arena%2C%20I%20have%20a%20question.`
    );
  });
});
