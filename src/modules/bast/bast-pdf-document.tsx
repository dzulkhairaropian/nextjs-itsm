import {
  Document,
  Image,
  Page,
  renderToBuffer,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

export interface BastPdfLineItem {
  itemType: string;
  itemCode: string;
  itemName: string;
  quantity: number;
  unit: string;
  conditionNote?: string | null;
}

export interface BastPdfViewModel {
  bastNumber: string;
  bastTypeCode: string;
  statusCode: string;
  entityName: string;
  entityCode: string;
  entityAddress?: string | null;
  departmentName: string;
  issuerName: string;
  receivedByName: string;
  verificationToken: string;
  notes?: string | null;
  createdAtIso: string;
  signedAtIso?: string | null;
  rejectedReason?: string | null;
  signaturePngDataUrl?: string | null;
  items: BastPdfLineItem[];
}

const DOC_TYPE_TITLES: Record<string, string> = {
  HO: "BERITA ACARA SERAH TERIMA PERANGKAT (HANDOVER)",
  LN: "BERITA ACARA PEMINJAMAN PERANGKAT (LOAN)",
  RT: "BERITA ACARA PENGEMBALIAN PERANGKAT (RETURN)",
  TRF: "BERITA ACARA MUTASI / TRANSFER ASET",
};

const styles = StyleSheet.create({
  page: {
    padding: 36,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#1c1917",
    backgroundColor: "#ffffff",
  },
  header: {
    borderBottomWidth: 2,
    borderBottomColor: "#1d4ed8",
    paddingBottom: 12,
    marginBottom: 16,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  brandTitle: {
    fontSize: 14,
    fontFamily: "Helvetica-Bold",
    color: "#0f172a",
  },
  brandSub: {
    fontSize: 9,
    color: "#57534e",
    marginTop: 3,
  },
  docBadge: {
    backgroundColor: "#eff6ff",
    borderWidth: 1,
    borderColor: "#bfdbfe",
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 5,
    alignItems: "flex-end",
  },
  docBadgeNumber: {
    fontSize: 10,
    fontFamily: "Helvetica-Bold",
    color: "#1e40af",
  },
  docBadgeStatus: {
    fontSize: 8,
    color: "#334155",
    marginTop: 2,
  },
  titleBlock: {
    textAlign: "center",
    marginBottom: 16,
  },
  titleText: {
    fontSize: 12,
    fontFamily: "Helvetica-Bold",
    textDecoration: "underline",
  },
  subTitleText: {
    fontSize: 9,
    color: "#57534e",
    marginTop: 4,
  },
  metaGrid: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 16,
  },
  metaCol: {
    flex: 1,
    backgroundColor: "#fafaf9",
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 4,
    padding: 10,
  },
  metaRow: {
    flexDirection: "row",
    marginBottom: 4,
  },
  metaLabel: {
    width: 78,
    fontSize: 8.5,
    color: "#57534e",
  },
  metaValue: {
    flex: 1,
    fontSize: 8.5,
    fontFamily: "Helvetica-Bold",
  },
  table: {
    borderWidth: 1,
    borderColor: "#d6d3d1",
    borderRadius: 4,
    marginBottom: 14,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#f5f5f4",
    borderBottomWidth: 1,
    borderBottomColor: "#d6d3d1",
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontFamily: "Helvetica-Bold",
    fontSize: 8.5,
  },
  tableRow: {
    flexDirection: "row",
    borderBottomWidth: 1,
    borderBottomColor: "#e7e5e4",
    paddingVertical: 6,
    paddingHorizontal: 8,
    fontSize: 8.5,
  },
  colNo: { width: 24 },
  colCode: { width: 112 },
  colName: { flex: 1 },
  colQty: { width: 64, textAlign: "right" },
  colNote: { width: 96, paddingLeft: 8 },
  notesBox: {
    borderWidth: 1,
    borderColor: "#e7e5e4",
    backgroundColor: "#fafaf9",
    borderRadius: 4,
    padding: 8,
    marginBottom: 20,
  },
  notesLabel: {
    fontSize: 8,
    fontFamily: "Helvetica-Bold",
    color: "#57534e",
    marginBottom: 3,
  },
  notesText: {
    fontSize: 8.5,
    lineHeight: 1.4,
  },
  sigSection: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 24,
    marginTop: 8,
  },
  sigBox: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#e7e5e4",
    borderRadius: 4,
    padding: 10,
    minHeight: 112,
    justifyContent: "space-between",
  },
  sigRole: {
    fontSize: 8.5,
    color: "#57534e",
    textAlign: "center",
  },
  sigImageWrap: {
    height: 52,
    alignItems: "center",
    justifyContent: "center",
    marginVertical: 4,
  },
  sigImage: {
    maxHeight: 48,
    maxWidth: 160,
    objectFit: "contain",
  },
  sigPlaceholder: {
    fontSize: 8,
    color: "#a8a29e",
    fontStyle: "italic",
  },
  sigName: {
    fontSize: 9,
    fontFamily: "Helvetica-Bold",
    textAlign: "center",
    borderTopWidth: 1,
    borderTopColor: "#d6d3d1",
    paddingTop: 4,
  },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    borderTopWidth: 1,
    borderTopColor: "#e7e5e4",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7.5,
    color: "#78716c",
  },
});

export function BastPdfDocument({ data }: { data: BastPdfViewModel }) {
  const title =
    DOC_TYPE_TITLES[data.bastTypeCode] ??
    "BERITA ACARA SERAH TERIMA ASET & INVENTORY";

  return (
    <Document
      title={data.bastNumber}
      author={data.entityName}
      subject="BAST IT Service Management Handover"
    >
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brandTitle}>
              {data.entityName} ({data.entityCode})
            </Text>
            <Text style={styles.brandSub}>
              {data.entityAddress || "Group A Enterprise IT Service Management"}
            </Text>
          </View>
          <View style={styles.docBadge}>
            <Text style={styles.docBadgeNumber}>{data.bastNumber}</Text>
            <Text style={styles.docBadgeStatus}>Status: {data.statusCode}</Text>
          </View>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.titleText}>{title}</Text>
          <Text style={styles.subTitleText}>
            Document Verification Token: {data.verificationToken}
          </Text>
        </View>

        <View style={styles.metaGrid}>
          <View style={styles.metaCol}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issued Date</Text>
              <Text style={styles.metaValue}>{data.createdAtIso.slice(0, 10)}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Issued By (IT)</Text>
              <Text style={styles.metaValue}>{data.issuerName}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Document Type</Text>
              <Text style={styles.metaValue}>{data.bastTypeCode}</Text>
            </View>
          </View>
          <View style={styles.metaCol}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Recipient</Text>
              <Text style={styles.metaValue}>{data.receivedByName}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Department</Text>
              <Text style={styles.metaValue}>{data.departmentName}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>Signed Date</Text>
              <Text style={styles.metaValue}>
                {data.signedAtIso ? data.signedAtIso.slice(0, 10) : "Pending"}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.table}>
          <View style={styles.tableHeader}>
            <Text style={styles.colNo}>#</Text>
            <Text style={styles.colCode}>Item / Asset Code</Text>
            <Text style={styles.colName}>Description</Text>
            <Text style={styles.colQty}>Qty</Text>
            <Text style={styles.colNote}>Condition</Text>
          </View>
          {data.items.map((item, index) => (
            <View key={`${item.itemCode}-${index}`} style={styles.tableRow}>
              <Text style={styles.colNo}>{index + 1}</Text>
              <Text style={styles.colCode}>{item.itemCode}</Text>
              <Text style={styles.colName}>{item.itemName}</Text>
              <Text style={styles.colQty}>
                {item.quantity} {item.unit}
              </Text>
              <Text style={styles.colNote}>
                {item.conditionNote || "Baik / Normal"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.notesBox}>
          <Text style={styles.notesLabel}>NOTES & CUSTODY TERMS</Text>
          <Text style={styles.notesText}>
            {data.notes ||
              "Recipient confirms hardware/consumables listed above are received in good working condition and agrees to Group A IT Acceptable Use Policy."}
            {data.rejectedReason ? `\nRejection Reason: ${data.rejectedReason}` : ""}
          </Text>
        </View>

        <View style={styles.sigSection}>
          <View style={styles.sigBox}>
            <Text style={styles.sigRole}>Handed Over By (IT Custodian)</Text>
            <View style={styles.sigImageWrap}>
              <Text style={styles.sigPlaceholder}>System Verified Issuer</Text>
            </View>
            <Text style={styles.sigName}>{data.issuerName}</Text>
          </View>

          <View style={styles.sigBox}>
            <Text style={styles.sigRole}>Received By (Custodian)</Text>
            <View style={styles.sigImageWrap}>
              {data.signaturePngDataUrl ? (
                <Image
                  src={data.signaturePngDataUrl}
                  style={styles.sigImage}
                />
              ) : (
                <Text style={styles.sigPlaceholder}>
                  {data.statusCode === "SIGNED"
                    ? "Digitally Signed"
                    : "Awaiting Digital Signature"}
                </Text>
              )}
            </View>
            <Text style={styles.sigName}>{data.receivedByName}</Text>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            {data.entityName} · Unified BAST ({data.bastNumber})
          </Text>
          <Text>Verification Token: {data.verificationToken}</Text>
        </View>
      </Page>
    </Document>
  );
}

export async function renderBastPdfBuffer(
  data: BastPdfViewModel,
): Promise<Buffer> {
  return renderToBuffer(<BastPdfDocument data={data} />);
}
