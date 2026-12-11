"use client";

import QRCode from "qrcode";
import { toast } from "sonner";

export type handoverLineItem = {
  itemCode: string;
  secondaryCode?: string | null;
  itemName: string;
  serialOrUnit: string;
  qtyLabel?: string;
};

export type handoverExportPayload = {
  handoverNumber: string;
  docTypeLabel: string;
  date: string;
  entityCode: string;
  entityName: string;
  actor: string;
  recipientOrTarget: string;
  supervisorName?: string | null;
  recipientEmail?: string | null;
  department?: string | null;
  location?: string | null;
  expectedReturnDate?: string | null;
  condition?: string | null;
  specifications?: string | null;
  itemCode: string;
  secondaryCode?: string | null;
  itemName: string;
  serialOrUnit: string;
  qtyLabel?: string;
  extraItems?: handoverLineItem[];
  notes: string;
  verificationToken?: string | null;
  signedAt?: string | null;
  signaturePngDataUrl?: string | null;
};

export function toSafehandoverFilename(handoverNumber: string): string {
  return handoverNumber
    .trim()
    .replaceAll("/", "-")
    .replace(/[^A-Za-z0-9._-]/g, "-");
}

function escapeHtml(raw: string | null | undefined): string {
  const str = raw ?? "";
  return str
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function buildhandoverA4Html(
  payload: handoverExportPayload,
  qrDataUrl: string,
  verifyUrl: string,
): string {
  const safehandover = escapeHtml(payload.handoverNumber);
  const safeType = escapeHtml(payload.docTypeLabel);
  const safeDate = escapeHtml(payload.date);
  const safeEntity = escapeHtml(
    `${payload.entityName} (${payload.entityCode})`,
  );
  const safeActor = escapeHtml(payload.actor);
  const safeTarget = escapeHtml(payload.recipientOrTarget);
  const safeNotes = escapeHtml(payload.notes || "-");
  const safeSupervisor = payload.supervisorName
    ? escapeHtml(payload.supervisorName)
    : null;
  const safeSignedAt = payload.signedAt ? escapeHtml(payload.signedAt) : null;
  const safeEmail = payload.recipientEmail ? escapeHtml(payload.recipientEmail) : null;
  const safeDepartment = payload.department ? escapeHtml(payload.department) : null;
  const safeLocation = payload.location ? escapeHtml(payload.location) : null;
  const safeReturnDate = payload.expectedReturnDate ? escapeHtml(payload.expectedReturnDate) : null;
  const safeCondition = payload.condition ? escapeHtml(payload.condition) : null;
  const safeSpecifications = payload.specifications ? escapeHtml(payload.specifications) : null;
  const safeSignaturePng =
    payload.signaturePngDataUrl &&
    payload.signaturePngDataUrl.startsWith("data:image/png;base64,") &&
    !payload.signaturePngDataUrl.toLowerCase().includes("svg")
      ? payload.signaturePngDataUrl
      : null;
  const safeVerifyUrl = escapeHtml(verifyUrl);

  const allItems: handoverLineItem[] = [
    {
      itemCode: payload.itemCode,
      secondaryCode: payload.secondaryCode,
      itemName: payload.itemName,
      serialOrUnit: payload.serialOrUnit,
      qtyLabel: payload.qtyLabel ?? "1 Unit",
    },
    ...(payload.extraItems ?? []),
  ];

  const rowsHtml = allItems
    .map(
      (line, index) => `
        <tr>
          <td class="mono">${index + 1}</td>
          <td class="mono">${escapeHtml(line.itemCode)}</td>
          <td class="mono">${line.secondaryCode ? escapeHtml(line.secondaryCode) : "-"}</td>
          <td>${escapeHtml(line.itemName)}</td>
          <td class="mono">${escapeHtml(line.serialOrUnit)}</td>
          <td class="mono">${escapeHtml(line.qtyLabel ?? "1 Unit")}</td>
        </tr>`,
    )
    .join("");

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>${safehandover}</title>
  <style>
    @page { size: A4; margin: 18mm; }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      padding: 28px;
      font-family: "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      color: #1e1b2e;
      background: #ffffff;
      font-size: 13px;
      line-height: 1.5;
    }
    .sheet {
      max-width: 780px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 20px;
      border-bottom: 2px solid #5e5ce6;
      padding-bottom: 14px;
      margin-bottom: 18px;
    }
    .company-name {
      font-size: 18px;
      font-weight: 700;
      margin: 0 0 4px;
    }
    .company-sub {
      color: #5c5874;
      font-size: 12px;
      margin: 0;
    }
    .doc-badge {
      display: inline-block;
      background: #ece8fc;
      color: #2f2a4a;
      border: 1px solid #dad4eb;
      border-radius: 6px;
      padding: 4px 10px;
      font-size: 11px;
      font-weight: 600;
    }
    .title-block {
      text-align: center;
      margin-bottom: 20px;
    }
    .title-block h1 {
      font-size: 16px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      margin: 0 0 4px;
    }
    .mono {
      font-family: "JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .meta-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 12px;
      margin-bottom: 18px;
    }
    .party-box {
      border: 1px solid #e6e2f2;
      background: #f8f7fc;
      border-radius: 8px;
      padding: 12px;
    }
    .party-label {
      font-size: 11px;
      color: #5c5874;
      font-weight: 600;
      margin-bottom: 4px;
    }
    .party-value {
      font-weight: 600;
      font-size: 13px;
    }
    .section-title {
      margin: 18px 0 8px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: .08em;
      text-transform: uppercase;
      color: #5c5874;
    }
    .detail-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 8px 20px;
      padding: 12px;
      border: 1px solid #e6e2f2;
      border-radius: 8px;
      margin-bottom: 16px;
    }
    .detail-grid div { overflow-wrap: anywhere; }
    .detail-grid strong { display: block; font-size: 10px; color: #5c5874; }
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 16px;
    }
    th, td {
      border: 1px solid #e6e2f2;
      padding: 8px 10px;
      text-align: left;
      vertical-align: top;
      font-size: 12px;
    }
    th {
      background: #ece8fc;
      font-weight: 600;
      color: #1e1b2e;
    }
    .clause {
      border: 1px solid #e6e2f2;
      border-radius: 8px;
      padding: 12px;
      background: #fcfbfe;
      font-size: 12px;
      color: #4f4a66;
      margin-bottom: 24px;
    }
    .signatures {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 24px;
      margin-bottom: 24px;
    }
    .sig-box {
      border: 1px dashed #dad4eb;
      border-radius: 8px;
      padding: 14px;
      min-height: 110px;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
      text-align: center;
    }
    .sig-role {
      font-size: 12px;
      color: #5c5874;
      font-weight: 600;
    }
    .sig-name {
      font-size: 13px;
      font-weight: 600;
      border-top: 1px solid #dad4eb;
      padding-top: 6px;
      margin-top: 42px;
    }
    .footer {
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-top: 1px solid #e6e2f2;
      padding-top: 12px;
      font-size: 11px;
      color: #5c5874;
    }
    .qr-wrap {
      display: flex;
      align-items: center;
      gap: 10px;
    }
    .qr-wrap img {
      width: 64px;
      height: 64px;
      border: 1px solid #e6e2f2;
      border-radius: 6px;
    }
    @media print {
      body { padding: 0; }
    }
  </style>
</head>
<body>
  <div class="sheet">
    <div class="header">
      <div>
        <p class="company-name">${safeEntity}</p>
        <p class="company-sub">IT Service Management &amp; IT Asset Operations</p>
      </div>
      <div style="text-align: right;">
        <span class="doc-badge">${safeType}</span>
        <p class="company-sub mono" style="margin-top: 6px;">Date: ${safeDate}</p>
      </div>
    </div>

    <div class="title-block">
      <h1>Equipment Handover Note</h1>
      <div class="mono" style="font-size: 13px; font-weight: 700; color: #5e5ce6;">${safehandover}</div>
    </div>

    <div class="meta-grid">
      <div class="party-box">
        <div class="party-label">First Party (Handover / IT Admin)</div>
        <div class="party-value">${safeActor}</div>
        <div class="company-sub">${safeEntity}</div>
      </div>
      <div class="party-box">
        <div class="party-label">Second Party (Recipient / Destination)</div>
        <div class="party-value">${safeTarget}</div>
        <div class="company-sub">${safeEntity}</div>
      </div>
    </div>

    <div class="section-title">Document &amp; delivery details</div>
    <div class="detail-grid">
      <div><strong>Document number</strong><span class="mono">${safehandover}</span></div>
      <div><strong>Issue date</strong><span class="mono">${safeDate}</span></div>
      ${safeDepartment ? `<div><strong>Recipient department</strong>${safeDepartment}</div>` : ""}
      ${safeEmail ? `<div><strong>Recipient email</strong>${safeEmail}</div>` : ""}
      ${safeLocation ? `<div><strong>Delivery / return location</strong>${safeLocation}</div>` : ""}
      ${safeReturnDate ? `<div><strong>Expected return</strong><span class="mono">${safeReturnDate}</span></div>` : ""}
      ${safeSupervisor ? `<div><strong>Knowing supervisor</strong>${safeSupervisor}</div>` : ""}
    </div>

    <div class="section-title">Items transferred · ${allItems.length} line item${allItems.length === 1 ? "" : "s"}</div>
    <table>
      <thead>
        <tr>
          <th style="width: 36px;">No</th>
          <th>Primary Tag / SKU</th>
          <th>Device Name / Ref</th>
          <th>Item Description</th>
          <th>Serial / Spec</th>
          <th>Qty</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}
      </tbody>
    </table>

    ${(safeCondition || safeSpecifications) ? `<div class="section-title">Condition &amp; configuration at handover</div><div class="detail-grid">${safeCondition ? `<div><strong>Condition</strong>${safeCondition}</div>` : ""}${safeSpecifications ? `<div><strong>Device specifications</strong>${safeSpecifications}</div>` : ""}</div>` : ""}

    <div class="clause">
      <strong>Handover notes</strong><br />${safeNotes}<br /><br />
      <strong>Custody acknowledgement</strong><br />
      By signing, the recipient acknowledges receipt of the listed items and their recorded condition, agrees to use and safeguard them under company IT policy, and will report loss, damage, or faults to IT. A return date applies only when shown above.
    </div>

    <div class="signatures">
      <div class="sig-box">
        <div class="sig-role">Handed Over By (First Party)</div>
        <div class="sig-name">${safeActor}</div>
      </div>
      <div class="sig-box">
        <div class="sig-role">Received By (Second Party)</div>
        ${
          safeSignaturePng
            ? `<div style="padding: 8px 0;"><img src="${safeSignaturePng}" alt="Digital Signature" style="max-height: 54px; max-width: 180px; object-fit: contain;" /></div>`
            : ""
        }
        <div class="sig-name" style="${safeSignaturePng ? "margin-top: 8px;" : ""}">
          ${safeTarget}
          ${safeSignedAt ? `<div class="mono" style="font-size: 10px; font-weight: 400; color: #5c5874; margin-top: 2px;">Signed: ${safeSignedAt}</div>` : ""}
        </div>
      </div>
    </div>

    <div class="footer">
      <div>
        <div>Generated by ITSM &amp; ITAM Platform</div>
        <div class="mono">Verify: ${safeVerifyUrl}</div>
      </div>
      <div class="qr-wrap">
        ${qrDataUrl ? `<img src="${qrDataUrl}" alt="Verification QR" />` : ""}
      </div>
    </div>
  </div>
</body>
</html>`;
}

function triggerHiddenPrint(html: string) {
  if (typeof document === "undefined") return;
  const iframe = document.createElement("iframe");
  iframe.style.position = "fixed";
  iframe.style.right = "0";
  iframe.style.bottom = "0";
  iframe.style.width = "0";
  iframe.style.height = "0";
  iframe.style.border = "0";
  document.body.appendChild(iframe);

  const frameDoc = iframe.contentWindow?.document;
  if (!frameDoc || !iframe.contentWindow) {
    document.body.removeChild(iframe);
    return;
  }

  frameDoc.open();
  frameDoc.write(html);
  frameDoc.close();

  window.setTimeout(() => {
    iframe.contentWindow?.focus();
    iframe.contentWindow?.print();
    window.setTimeout(() => {
      if (iframe.parentNode) {
        document.body.removeChild(iframe);
      }
    }, 1000);
  }, 150);
}

export async function downloadhandoverDocument(
  payload: handoverExportPayload,
): Promise<void> {
  if (typeof window === "undefined") return;
  const safeName = toSafehandoverFilename(
    payload.verificationToken?.trim() || payload.handoverNumber,
  );
  const verifyUrl = `${window.location.origin}/verify/${safeName}`;

  let qrDataUrl = "";
  try {
    qrDataUrl = await QRCode.toDataURL(verifyUrl, {
      width: 140,
      margin: 1,
      color: { dark: "#1e1b2e", light: "#ffffff" },
    });
  } catch {
    qrDataUrl = "";
  }

  const html = buildhandoverA4Html(payload, qrDataUrl, verifyUrl);
  const blob = new Blob([html], { type: "text/html;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `${safeName}.html`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);

  toast.success(`Downloaded ${payload.handoverNumber}`, {
    description: `Saved printable A4 Handover Note (${safeName}.html).`,
    action: {
      label: "Print / Save PDF",
      onClick: () => triggerHiddenPrint(html),
    },
  });
}
