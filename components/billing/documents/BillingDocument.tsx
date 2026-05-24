"use client";

import type { ReactNode } from "react";
import type { CompanySettings } from "@/lib/billing/company";

export type DocumentLine = {
  description: string;
  quantity: number;
  unitPrice: number;
  vatRate: number;
  totalHt: number;
  totalTtc: number;
};

export type BillingDocumentProps = {
  company: CompanySettings;
  documentType: "invoice" | "credit_note" | "quote" | "proforma" | "receipt";
  documentNumber: string;
  issueDate: string;
  dueDate?: string;
  client: {
    name: string;
    address?: string;
    ice?: string;
    email?: string;
    phone?: string;
  };
  lines?: DocumentLine[];
  subtotal?: number;
  vatAmount?: number;
  discountAmount?: number;
  total?: number;
  paidAmount?: number;
  remainingAmount?: number;
  paymentMethod?: string;
  paymentReference?: string;
  paymentDate?: string;
  relatedInvoiceNumber?: string;
  notes?: string;
  showStamp?: boolean;
  showSignature?: boolean;
  currency?: string;
  children?: ReactNode;
};

const DOC_TYPE_LABELS: Record<string, string> = {
  invoice: "FACTURE",
  credit_note: "AVOIR",
  quote: "DEVIS",
  proforma: "FACTURE PROFORMA",
  receipt: "REÇU DE PAIEMENT",
};

const PAYMENT_METHOD_LABELS: Record<string, string> = {
  cash: "Espèces",
  bank_transfer: "Virement bancaire",
  cheque: "Chèque",
  card: "Carte bancaire",
  lcn: "LCN",
  online: "Paiement en ligne",
  other: "Autre",
};

export function BillingDocument({
  company,
  documentType,
  documentNumber,
  issueDate,
  dueDate,
  client,
  lines = [],
  subtotal = 0,
  vatAmount = 0,
  discountAmount = 0,
  total = 0,
  paidAmount,
  remainingAmount,
  paymentMethod,
  paymentReference,
  paymentDate,
  relatedInvoiceNumber,
  notes,
  showStamp = true,
  showSignature = true,
  currency = "MAD",
}: BillingDocumentProps) {
  const isReceipt = documentType === "receipt";

  return (
    <div className="billing-document bg-white" id="billing-document-content">
      <div className="mx-auto w-[210mm] min-h-[297mm] p-[15mm] flex flex-col text-[11px] leading-relaxed text-gray-800 font-['Inter',sans-serif] print:p-0 print:w-full">
        {/* Header / Letterhead */}
        <header className="flex items-start justify-between border-b-2 border-[#1a365d] pb-4 mb-6">
          <div className="flex items-center gap-4">
            {company.logo_url ? (
              <img src={company.logo_url} alt="Logo" className="h-16 w-auto object-contain" />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-[#1a365d] text-white font-bold text-lg">
                CCME
              </div>
            )}
            <div>
              <h1 className="text-[16px] font-bold text-[#1a365d] tracking-tight">
                {company.company_name}
              </h1>
              {company.address && (
                <p className="text-[10px] text-gray-600">{company.address}</p>
              )}
              <p className="text-[10px] text-gray-600">
                {[company.phone, company.email].filter(Boolean).join(" | ")}
              </p>
              {company.website && (
                <p className="text-[10px] text-gray-600">{company.website}</p>
              )}
            </div>
          </div>
          <div className="text-right text-[9px] text-gray-500 space-y-0.5">
            {company.ice && <p>ICE: {company.ice}</p>}
            {company.if_number && <p>IF: {company.if_number}</p>}
            {company.rc && <p>RC: {company.rc}</p>}
            {company.cnss && <p>CNSS: {company.cnss}</p>}
            {company.tp && <p>TP: {company.tp}</p>}
          </div>
        </header>

        {/* Document title & meta */}
        <div className="mb-6">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-[20px] font-bold text-[#1a365d] uppercase tracking-wide">
                {DOC_TYPE_LABELS[documentType] ?? documentType}
              </h2>
              <p className="text-[13px] font-semibold text-gray-700 mt-1">
                N° {documentNumber}
              </p>
            </div>
            <div className="text-right text-[11px] space-y-1">
              <p>
                <span className="text-gray-500">Date :</span>{" "}
                <span className="font-medium">{issueDate}</span>
              </p>
              {dueDate && (
                <p>
                  <span className="text-gray-500">Échéance :</span>{" "}
                  <span className="font-medium">{dueDate}</span>
                </p>
              )}
              {isReceipt && paymentDate && (
                <p>
                  <span className="text-gray-500">Date paiement :</span>{" "}
                  <span className="font-medium">{paymentDate}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Client info */}
        <div className="mb-6 rounded-lg border border-gray-200 bg-gray-50 p-4">
          <p className="text-[9px] font-semibold uppercase text-gray-500 mb-1">Client</p>
          <p className="text-[13px] font-bold text-gray-900">{client.name}</p>
          {client.address && <p className="text-gray-600">{client.address}</p>}
          {client.ice && <p className="text-gray-600">ICE: {client.ice}</p>}
          {client.email && <p className="text-gray-600">{client.email}</p>}
          {client.phone && <p className="text-gray-600">{client.phone}</p>}
        </div>

        {/* Related invoice for receipts */}
        {isReceipt && relatedInvoiceNumber && (
          <div className="mb-4 rounded-lg border border-blue-200 bg-blue-50 p-3">
            <p className="text-[10px] text-blue-800">
              Règlement relatif à la facture N° <span className="font-bold">{relatedInvoiceNumber}</span>
            </p>
          </div>
        )}

        {/* Lines table (not for receipts) */}
        {!isReceipt && lines.length > 0 && (
          <div className="mb-6 flex-1">
            <table className="w-full border-collapse text-[10px]">
              <thead>
                <tr className="bg-[#1a365d] text-white">
                  <th className="px-3 py-2 text-left font-semibold">#</th>
                  <th className="px-3 py-2 text-left font-semibold">Désignation</th>
                  <th className="px-3 py-2 text-right font-semibold">Qté</th>
                  <th className="px-3 py-2 text-right font-semibold">P.U. HT</th>
                  <th className="px-3 py-2 text-right font-semibold">TVA</th>
                  <th className="px-3 py-2 text-right font-semibold">Total HT</th>
                </tr>
              </thead>
              <tbody>
                {lines.map((line, idx) => (
                  <tr
                    key={idx}
                    className={idx % 2 === 0 ? "bg-white" : "bg-gray-50"}
                  >
                    <td className="px-3 py-2 border-b border-gray-100">{idx + 1}</td>
                    <td className="px-3 py-2 border-b border-gray-100 font-medium">{line.description}</td>
                    <td className="px-3 py-2 border-b border-gray-100 text-right tabular-nums">{line.quantity}</td>
                    <td className="px-3 py-2 border-b border-gray-100 text-right tabular-nums">{line.unitPrice.toLocaleString("fr-MA")}</td>
                    <td className="px-3 py-2 border-b border-gray-100 text-right">{line.vatRate}%</td>
                    <td className="px-3 py-2 border-b border-gray-100 text-right tabular-nums font-medium">{line.totalHt.toLocaleString("fr-MA")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Totals */}
        <div className="mb-6 ml-auto w-[280px]">
          {!isReceipt ? (
            <div className="space-y-1 text-[11px]">
              <div className="flex justify-between py-1">
                <span className="text-gray-600">Total HT</span>
                <span className="font-medium tabular-nums">{subtotal.toLocaleString("fr-MA")} {currency}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between py-1">
                  <span className="text-gray-600">Remise</span>
                  <span className="font-medium tabular-nums text-red-600">-{discountAmount.toLocaleString("fr-MA")} {currency}</span>
                </div>
              )}
              <div className="flex justify-between py-1">
                <span className="text-gray-600">TVA</span>
                <span className="font-medium tabular-nums">{vatAmount.toLocaleString("fr-MA")} {currency}</span>
              </div>
              <div className="flex justify-between border-t-2 border-[#1a365d] pt-2 mt-2">
                <span className="text-[13px] font-bold text-[#1a365d]">Total TTC</span>
                <span className="text-[15px] font-bold tabular-nums text-[#1a365d]">{total.toLocaleString("fr-MA")} {currency}</span>
              </div>
              {paidAmount !== undefined && paidAmount > 0 && (
                <>
                  <div className="flex justify-between py-1">
                    <span className="text-gray-600">Montant payé</span>
                    <span className="font-medium tabular-nums text-emerald-700">{paidAmount.toLocaleString("fr-MA")} {currency}</span>
                  </div>
                  {remainingAmount !== undefined && remainingAmount > 0 && (
                    <div className="flex justify-between py-1">
                      <span className="text-gray-600 font-medium">Reste à payer</span>
                      <span className="font-bold tabular-nums text-red-700">{remainingAmount.toLocaleString("fr-MA")} {currency}</span>
                    </div>
                  )}
                </>
              )}
            </div>
          ) : (
            <div className="space-y-2 text-[11px] rounded-lg border border-emerald-200 bg-emerald-50 p-4">
              <div className="flex justify-between">
                <span className="text-gray-700 font-medium">Montant réglé</span>
                <span className="text-[15px] font-bold tabular-nums text-emerald-800">{total.toLocaleString("fr-MA")} {currency}</span>
              </div>
              {paymentMethod && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Mode de paiement</span>
                  <span className="font-medium">{PAYMENT_METHOD_LABELS[paymentMethod] ?? paymentMethod}</span>
                </div>
              )}
              {paymentReference && (
                <div className="flex justify-between">
                  <span className="text-gray-600">Référence</span>
                  <span className="font-medium">{paymentReference}</span>
                </div>
              )}
              {remainingAmount !== undefined && (
                <div className="flex justify-between border-t border-emerald-200 pt-2">
                  <span className="text-gray-700 font-medium">Solde restant</span>
                  <span className={`font-bold tabular-nums ${remainingAmount <= 0 ? "text-emerald-800" : "text-red-700"}`}>
                    {remainingAmount.toLocaleString("fr-MA")} {currency}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Notes */}
        {notes && (
          <div className="mb-6 rounded border border-gray-200 bg-gray-50 p-3">
            <p className="text-[9px] font-semibold uppercase text-gray-500 mb-1">Notes</p>
            <p className="text-gray-700 whitespace-pre-wrap">{notes}</p>
          </div>
        )}

        {/* Spacer to push stamp/signature to bottom */}
        <div className="flex-1" />

        {/* Stamp + Signature combined block */}
        {(showStamp || showSignature) && (company.stamp_url || company.signature_url) && (
          <div className="mt-8 flex justify-end border-t border-gray-200 pt-6">
            <div className="relative h-24 w-40">
              {showStamp && company.stamp_url && (
                <img
                  src={company.stamp_url}
                  alt=""
                  className="absolute inset-0 h-full w-full object-contain opacity-85"
                />
              )}
              {showSignature && company.signature_url && (
                <img
                  src={company.signature_url}
                  alt=""
                  className="absolute inset-0 h-full w-full object-contain"
                />
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <footer className="mt-6 border-t border-gray-200 pt-3 text-center text-[8px] text-gray-500">
          <p>{company.footer_text}</p>
          <p className="mt-1">
            {[
              company.ice && `ICE: ${company.ice}`,
              company.if_number && `IF: ${company.if_number}`,
              company.rc && `RC: ${company.rc}`,
            ]
              .filter(Boolean)
              .join(" | ")}
          </p>
        </footer>
      </div>
    </div>
  );
}
