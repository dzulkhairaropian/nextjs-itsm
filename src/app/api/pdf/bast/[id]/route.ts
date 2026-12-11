import { NextResponse } from "next/server";
import { canPermission } from "@/core/auth/ability";
import { getCurrentActor } from "@/core/auth/session";
import { isS3Configured, uploadBufferToS3 } from "@/lib/s3";
import {
  type handoverPdfViewModel,
  renderhandoverPdfBuffer,
} from "@/modules/handover/handover-pdf-document";
import { gethandoverPdfDataFromDb } from "@/modules/handover/handover.service";
import { MOCK_handover_DOCUMENTS } from "@/modules/handover/mock-handover";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const actor = await getCurrentActor();
  if (!actor) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const decodedId = decodeURIComponent(id).trim();
  if (!decodedId) {
    return NextResponse.json({ error: "Missing handover note identifier" }, { status: 400 });
  }

  let pdfModel: handoverPdfViewModel | null = null;

  if (actor.authSource === "better-auth") {
    const activePath =
      actor.allowedPaths.find((p) => p === "grpa") ?? actor.allowedPaths[0];
    if (!activePath) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const dbData = await gethandoverPdfDataFromDb(actor, activePath, decodedId);
    if (!dbData) {
      return NextResponse.json({ error: "Handover note not found" }, { status: 404 });
    }

    const isRecipient = dbData.doc.receivedById === actor.userId;
    const canReadhandover =
      canPermission(actor.ability, "handover:read", dbData.entityCode) ||
      canPermission(actor.ability, "handover:issue", dbData.entityCode);
    if (!isRecipient && !canReadhandover) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const sigObj = dbData.doc.signaturePayload as
      | { pngDataUrl?: string | null }
      | null
      | undefined;

    pdfModel = {
      handoverNumber: dbData.doc.handoverNumber,
      handoverTypeCode: dbData.doc.handoverTypeCode,
      statusCode: dbData.doc.statusCode,
      entityName: dbData.entityName,
      entityCode: dbData.entityCode,
      entityAddress: dbData.entityAddress,
      departmentName: dbData.departmentName,
      issuerName: dbData.issuerName,
      receivedByName: dbData.doc.receivedByName,
      verificationToken: dbData.doc.verificationToken,
      notes: dbData.doc.notes,
      createdAtIso: dbData.doc.createdAt.toISOString(),
      signedAtIso: dbData.doc.signedAt?.toISOString() ?? null,
      rejectedReason: dbData.doc.rejectedReason,
      signaturePngDataUrl: sigObj?.pngDataUrl ?? null,
      items: dbData.items.map((item) => ({
        itemType: item.itemType,
        itemCode: item.itemCode,
        itemName: item.itemName,
        quantity: item.quantity,
        unit: item.unit,
        conditionNote: item.conditionNote,
      })),
    };
  } else {
    const mockDoc = MOCK_handover_DOCUMENTS.find(
      (d) =>
        d.id === decodedId ||
        d.handoverNumber === decodedId ||
        d.verificationToken === decodedId,
    );
    if (!mockDoc) {
      return NextResponse.json({ error: "Handover note not found" }, { status: 404 });
    }

    pdfModel = {
      handoverNumber: mockDoc.handoverNumber,
      handoverTypeCode: mockDoc.docType,
      statusCode: mockDoc.status.code,
      entityName: mockDoc.entityName,
      entityCode: mockDoc.entityCode,
      entityAddress: "Jakarta Enterprise Hub",
      departmentName: mockDoc.departmentName,
      issuerName: mockDoc.issuedByName,
      receivedByName: mockDoc.receivedByName,
      verificationToken: mockDoc.verificationToken,
      notes: mockDoc.notes,
      createdAtIso: mockDoc.issuedAt,
      signedAtIso: mockDoc.signedAt,
      rejectedReason: mockDoc.rejectionReason,
      signaturePngDataUrl: mockDoc.signature?.pngDataUrl ?? null,
      items: mockDoc.items.map((item) => ({
        itemType: item.itemKind,
        itemCode: item.primaryCode,
        itemName: item.name,
        quantity: item.qty,
        unit: item.unitLabel,
        conditionNote: item.serialOrUnit,
      })),
    };
  }

  const pdfBuffer = await renderhandoverPdfBuffer(pdfModel);
  const safeFilename = pdfModel.handoverNumber.replace(/[^a-zA-Z0-9._-]/g, "-");

  const url = new URL(request.url);
  if (url.searchParams.get("archive") === "1" && isS3Configured()) {
    await uploadBufferToS3({
      key: `handover/${pdfModel.entityCode}/${safeFilename}.pdf`,
      body: pdfBuffer,
      contentType: "application/pdf",
      metadata: {
        handoverNumber: pdfModel.handoverNumber,
        entityCode: pdfModel.entityCode,
      },
    }).catch(() => undefined);
  }

  const downloadMode =
    url.searchParams.get("download") === "1" ? "attachment" : "inline";

  return new Response(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${downloadMode}; filename="${safeFilename}.pdf"`,
      "Cache-Control": "no-store",
    },
  });
}
