import type { Invoice, InvoiceDetail } from "./schemas";
import { subscriptionOf, type MockState } from "./mock-state";

const date = new Intl.DateTimeFormat("en-US", {
  dateStyle: "medium",
  timeZone: "America/New_York",
});
export const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`;

/** Fills in the rest of an invoice, following Figma 52:5882. */
export function invoiceDetail(
  state: MockState,
  invoice: Invoice,
): InvoiceDetail {
  const { details, billing } = state;
  const { billing: payer } = details;
  const issued = new Date(invoice.issuedAt);
  const monthEnd = new Date(
    Date.UTC(issued.getUTCFullYear(), issued.getUTCMonth() + 1, 0, 12),
  ).toISOString();
  const unit = subscriptionOf(state).pricePerLocation;
  const whole = unit > 0 && invoice.amount % unit === 0;
  const paid = invoice.status === "paid" || invoice.status === "refunded";
  const card = billing.paymentMethod;
  const cardText = card ? `${card.brand} •••• ${card.last4}` : "the card";
  const minuteLater = new Date(issued.getTime() + 60_000).toISOString();
  return {
    ...invoice,
    dueAt: invoice.issuedAt,
    paidAt: paid ? invoice.issuedAt : null,
    period: { from: invoice.issuedAt, to: monthEnd },
    card: card && { brand: card.brand, last4: card.last4 },
    receiptNumber: paid ? invoice.number.replace("INV", "RCPT") : null,
    from: {
      name: "Linnium LLC",
      // As in Figma. The real address comes from the backend.
      addressLines: ["[Business address]", "Atlanta, GA"],
      email: "billing@linnium.com",
    },
    billTo: {
      name: payer.legalName,
      addressLines: [
        payer.street,
        `${payer.city}, ${payer.state} ${payer.postalCode}`,
      ],
      email: payer.invoiceEmail,
    },
    lines: [
      {
        title: `Repyx, ${invoice.description}`,
        details: [
          `Monthly · ${date.format(issued)} to ${date.format(new Date(monthEnd))}`,
        ],
        quantity: whole ? invoice.amount / unit : 1,
        unitPrice: whole ? unit : invoice.amount,
        amount: invoice.amount,
      },
    ],
    subtotal: invoice.amount,
    total: invoice.amount,
    amountPaid: paid ? invoice.amount : 0,
    amountDue: paid ? 0 : invoice.amount,
    history: [
      { at: invoice.issuedAt, text: "Invoice created" },
      ...(paid
        ? [
            { at: invoice.issuedAt, text: `Charged ${cardText}` },
            {
              at: minuteLater,
              text: `Receipt emailed to ${payer.invoiceEmail}`,
            },
          ]
        : [{ at: invoice.issuedAt, text: `${cardText} was declined` }]),
      ...(invoice.status === "refunded"
        ? [{ at: monthEnd, text: `Refunded ${dollars(invoice.amount)}` }]
        : []),
    ],
  };
}

const escape = (text: string) =>
  text
    .replaceAll("••••", "****")
    .replaceAll("·", "-")
    .replace(/[^\x20-\x7e]/g, "'")
    .replace(/[\\()]/g, "\\$&");

/**
 * A plain stand-in for the backend's PDF: right content, none of the design
 * (Figma 52:6429). One US Letter page for each invoice.
 */
export function invoicePdf(invoices: InvoiceDetail[], fileName: string) {
  const pages = invoices.map((invoice) => {
    const lines: [string, number][] = [
      ["Linnium", 20],
      [`Invoice ${invoice.number} (${invoice.status})`, 14],
      ["Sample file from mock mode", 9],
      ["", 11],
      [
        `From: ${invoice.from.name}, ${invoice.from.addressLines.join(", ")}`,
        11,
      ],
      [
        `Bill to: ${invoice.billTo.name}, ${invoice.billTo.addressLines.join(", ")}`,
        11,
      ],
      [`Invoice date: ${date.format(new Date(invoice.issuedAt))}`, 11],
      ["", 11],
      ...invoice.lines.flatMap((line): [string, number][] => [
        [
          `${line.title}   ${line.quantity} x ${dollars(line.unitPrice)}   ${dollars(line.amount)}`,
          11,
        ],
        ...line.details.map((detail): [string, number] => [detail, 9]),
      ]),
      ["", 11],
      [`Total: ${dollars(invoice.total)}`, 11],
      [`Amount paid: ${dollars(invoice.amountPaid)}`, 11],
      [`Amount due: ${dollars(invoice.amountDue)}`, 11],
    ];
    let y = 730;
    return lines
      .map(([text, size]) => {
        const row = `BT /F1 ${size} Tf 48 ${y} Td (${escape(text)}) Tj ET`;
        y -= size + 10;
        return row;
      })
      .join("\n");
  });

  const pageIds = pages.map((_, index) => 4 + index * 2);
  const objects = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(" ")}] /Count ${pages.length} >>`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
    ...pages.flatMap((content, index) => [
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 3 0 R >> >> /Contents ${pageIds[index]! + 1} 0 R >>`,
      `<< /Length ${content.length} >>\nstream\n${content}\nendstream`,
    ]),
  ];
  let file = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => {
    const offset = file.length;
    file += `${index + 1} 0 obj\n${object}\nendobj\n`;
    return offset;
  });
  const start = file.length;
  file += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets
    .map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`)
    .join(
      "",
    )}trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`;
  return new Response(file, {
    headers: {
      "content-type": "application/pdf",
      "content-disposition": `attachment; filename="${fileName}.pdf"`,
    },
  });
}
