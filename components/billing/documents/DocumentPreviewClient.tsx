"use client";

import { useState } from "react";
import Link from "next/link";
import { Download, Mail, MessageCircle, Printer, ArrowLeft, Share2 } from "lucide-react";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingDocument, type BillingDocumentProps } from "./BillingDocument";
import { SendDocumentModal } from "./SendDocumentModal";
import { BILLING_BASE } from "@/lib/billing/constants";
import { billingApi } from "@/lib/billing/client-api";

type Props = {
  docProps: BillingDocumentProps;
  documentId: string;
  documentType: string;
  clientEmail?: string;
  clientPhone?: string;
  clientName: string;
};

export function DocumentPreviewClient({
  docProps,
  documentId,
  documentType,
  clientEmail,
  clientPhone,
  clientName,
}: Props) {
  const [sendModal, setSendModal] = useState<"email" | "whatsapp" | null>(null);
  const [generating, setGenerating] = useState(false);

  async function handlePrint() {
    window.print();
  }

  async function handleDownloadPdf() {
    setGenerating(true);
    try {
      const res = await fetch("/api/admin/billing/pdf/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ document_id: documentId, document_type: documentType }),
      });
      const data = await res.json();
      if (data.pdf_url) {
        window.open(data.pdf_url, "_blank");
      } else {
        // Fallback: print to PDF
        window.print();
      }
    } catch {
      window.print();
    }
    setGenerating(false);
  }

  function handleWhatsApp() {
    setSendModal("whatsapp");
  }

  function handleEmail() {
    setSendModal("email");
  }

  function handleShareLink() {
    const url = `${window.location.origin}/admin/facturation/documents/${documentId}?type=${documentType}`;
    navigator.clipboard.writeText(url);
    alert("Lien copié dans le presse-papiers !");
  }

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white">
      {/* Action bar - hidden when printing */}
      <div className="print:hidden sticky top-0 z-50 border-b border-gray-200 bg-white/95 backdrop-blur-sm px-4 py-3">
        <div className="mx-auto max-w-[900px] flex items-center justify-between">
          <Link href={`${BILLING_BASE}/factures`} className="flex items-center gap-2 text-[13px] text-gray-600 hover:text-gray-900">
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
          <div className="flex items-center gap-2">
            <BillingButton variant="ghost" size="sm" onClick={handlePrint}>
              <Printer className="h-4 w-4" /> Imprimer
            </BillingButton>
            <BillingButton variant="ghost" size="sm" onClick={handleDownloadPdf} loading={generating}>
              <Download className="h-4 w-4" /> PDF
            </BillingButton>
            <BillingButton variant="ghost" size="sm" onClick={handleEmail}>
              <Mail className="h-4 w-4" /> Email
            </BillingButton>
            <BillingButton variant="ghost" size="sm" onClick={handleWhatsApp}>
              <MessageCircle className="h-4 w-4" /> WhatsApp
            </BillingButton>
            <BillingButton variant="ghost" size="sm" onClick={handleShareLink}>
              <Share2 className="h-4 w-4" /> Lien
            </BillingButton>
          </div>
        </div>
      </div>

      {/* Document preview */}
      <div className="py-8 print:py-0">
        <div className="mx-auto max-w-[210mm] shadow-2xl print:shadow-none">
          <BillingDocument {...docProps} />
        </div>
      </div>

      {/* Send modals */}
      {sendModal && (
        <SendDocumentModal
          mode={sendModal}
          documentId={documentId}
          documentType={documentType}
          documentNumber={docProps.documentNumber}
          clientName={clientName}
          clientEmail={clientEmail}
          clientPhone={clientPhone}
          totalAmount={docProps.total ?? 0}
          currency={docProps.currency ?? "MAD"}
          relatedInvoiceNumber={docProps.relatedInvoiceNumber}
          onClose={() => setSendModal(null)}
        />
      )}
    </div>
  );
}
