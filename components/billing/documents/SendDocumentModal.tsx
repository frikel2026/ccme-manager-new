"use client";

import { useMemo, useState } from "react";
import { Mail, MessageCircle, Send } from "lucide-react";
import { BillingButton } from "@/components/billing/ui/BillingButton";
import { BillingModal } from "@/components/billing/ui/BillingModal";
import { billingApi } from "@/lib/billing/client-api";

type Props = {
  mode: "email" | "whatsapp";
  documentId: string;
  documentType: string;
  documentNumber: string;
  clientName: string;
  clientEmail?: string;
  clientPhone?: string;
  totalAmount: number;
  currency: string;
  relatedInvoiceNumber?: string;
  onClose: () => void;
};

const DOC_LABELS: Record<string, string> = {
  invoice: "Facture",
  credit_note: "Avoir",
  quote: "Devis",
  proforma: "Facture Proforma",
  receipt: "Reçu de paiement",
};

function getEmailTemplate(
  docType: string,
  docNumber: string,
  clientName: string,
  totalAmount: number,
  currency: string,
  invoiceNumber?: string
) {
  const label = DOC_LABELS[docType] ?? "Document";
  const subject = `${label} ${docNumber} - Consulting Maghreb Expertise`;

  let body: string;
  if (docType === "receipt") {
    body = `Bonjour ${clientName},\n\nNous vous confirmons la réception de votre règlement${invoiceNumber ? ` relatif à la facture n° ${invoiceNumber}` : ""}.\n\nVeuillez trouver ci-joint l'accusé de règlement n° ${docNumber}.\n\nCordialement,\nConsulting Maghreb Expertise`;
  } else if (docType === "credit_note") {
    body = `Bonjour ${clientName},\n\nVeuillez trouver ci-joint votre avoir n° ${docNumber}.\n\nCordialement,\nConsulting Maghreb Expertise`;
  } else if (docType === "quote" || docType === "proforma") {
    body = `Bonjour ${clientName},\n\nVeuillez trouver ci-joint notre ${label.toLowerCase()} n° ${docNumber}.\n\nNous restons à votre disposition pour toute information complémentaire.\n\nCordialement,\nConsulting Maghreb Expertise`;
  } else {
    body = `Bonjour ${clientName},\n\nVeuillez trouver ci-joint votre facture n° ${docNumber} d'un montant de ${totalAmount.toLocaleString("fr-MA")} ${currency}.\n\nNous restons à votre disposition pour toute information complémentaire.\n\nCordialement,\nConsulting Maghreb Expertise`;
  }

  return { subject, body };
}

function getWhatsAppMessage(
  docType: string,
  docNumber: string,
  clientName: string,
  totalAmount: number,
  currency: string,
  pdfLink: string,
  invoiceNumber?: string
) {
  if (docType === "receipt") {
    return `Bonjour ${clientName},\nNous vous confirmons la réception de votre règlement${invoiceNumber ? ` relatif à la facture n° ${invoiceNumber}` : ""}.\nVeuillez trouver ci-joint l'accusé de règlement n° ${docNumber}.\nLien de téléchargement sécurisé :\n${pdfLink}\n\nCordialement,\nConsulting Maghreb Expertise`;
  }
  if (docType === "credit_note") {
    return `Bonjour ${clientName},\nVeuillez trouver ci-joint votre avoir n° ${docNumber}.\nLien de téléchargement sécurisé :\n${pdfLink}\n\nCordialement,\nConsulting Maghreb Expertise`;
  }
  if (docType === "quote" || docType === "proforma") {
    return `Bonjour ${clientName},\nVeuillez trouver ci-joint notre ${DOC_LABELS[docType]?.toLowerCase() ?? "document"} n° ${docNumber}.\nLien de téléchargement sécurisé :\n${pdfLink}\n\nCordialement,\nConsulting Maghreb Expertise`;
  }
  return `Bonjour ${clientName},\nVeuillez trouver ci-joint votre facture n° ${docNumber} d'un montant de ${totalAmount.toLocaleString("fr-MA")} ${currency}.\nLien de téléchargement sécurisé :\n${pdfLink}\n\nCordialement,\nConsulting Maghreb Expertise`;
}

export function SendDocumentModal({
  mode,
  documentId,
  documentType,
  documentNumber,
  clientName,
  clientEmail,
  clientPhone,
  totalAmount,
  currency,
  relatedInvoiceNumber,
  onClose,
}: Props) {
  const pdfLink = `${typeof window !== "undefined" ? window.location.origin : ""}/admin/facturation/documents/${documentId}?type=${documentType}`;

  const emailTemplate = useMemo(
    () => getEmailTemplate(documentType, documentNumber, clientName, totalAmount, currency, relatedInvoiceNumber),
    [documentType, documentNumber, clientName, totalAmount, currency, relatedInvoiceNumber]
  );

  const whatsappMsg = useMemo(
    () => getWhatsAppMessage(documentType, documentNumber, clientName, totalAmount, currency, pdfLink, relatedInvoiceNumber),
    [documentType, documentNumber, clientName, totalAmount, currency, pdfLink, relatedInvoiceNumber]
  );

  const [email, setEmail] = useState(clientEmail ?? "");
  const [cc, setCc] = useState("");
  const [subject, setSubject] = useState(emailTemplate.subject);
  const [body, setBody] = useState(emailTemplate.body);
  const [phone, setPhone] = useState(clientPhone ?? "");
  const [waMessage, setWaMessage] = useState(whatsappMsg);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSendEmail() {
    setSending(true);
    await billingApi("/api/admin/billing/send", {
      method: "POST",
      body: JSON.stringify({
        document_id: documentId,
        document_type: documentType,
        document_number: documentNumber,
        sending_method: "email",
        recipient_email: email,
        cc: cc || undefined,
        message_subject: subject,
        message_body: body,
        client_name: clientName,
      }),
    });
    setSending(false);
    setSent(true);
  }

  function handleSendWhatsApp() {
    const formattedPhone = phone.replace(/\s+/g, "").replace(/^0/, "212");
    const waUrl = `https://wa.me/${formattedPhone}?text=${encodeURIComponent(waMessage)}`;

    // Log the sending
    billingApi("/api/admin/billing/send", {
      method: "POST",
      body: JSON.stringify({
        document_id: documentId,
        document_type: documentType,
        document_number: documentNumber,
        sending_method: "whatsapp",
        recipient_phone: phone,
        message_body: waMessage,
        client_name: clientName,
        status: "sent",
      }),
    });

    window.open(waUrl, "_blank");
    setSent(true);
  }

  if (mode === "email") {
    return (
      <BillingModal open title="Envoyer par email" onClose={onClose} size="lg">
        <div className="space-y-4">
          {sent ? (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100">
                <Mail className="h-6 w-6 text-emerald-600" />
              </div>
              <p className="text-[14px] font-semibold text-emerald-800">Email envoyé !</p>
              <p className="mt-1 text-[12px] text-gray-600">Le document a été envoyé à {email}</p>
              <BillingButton className="mt-4" onClick={onClose}>Fermer</BillingButton>
            </div>
          ) : (
            <>
              <div className="rounded-lg bg-blue-50 border border-blue-200 p-3 text-[11px] text-blue-800">
                <span className="font-semibold">{DOC_LABELS[documentType] ?? "Document"}</span> N° {documentNumber} — {clientName}
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Destinataire</label>
                <input value={email} onChange={(e) => setEmail(e.target.value)} placeholder="email@client.com" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">CC (optionnel)</label>
                <input value={cc} onChange={(e) => setCc(e.target.value)} placeholder="cc@entreprise.com" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Objet</label>
                <input value={subject} onChange={(e) => setSubject(e.target.value)} className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Message</label>
                <textarea value={body} onChange={(e) => setBody(e.target.value)} rows={8} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] leading-relaxed" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <BillingButton variant="secondary" onClick={onClose}>Annuler</BillingButton>
                <BillingButton loading={sending} disabled={!email} onClick={handleSendEmail}>
                  <Send className="h-4 w-4" /> Envoyer
                </BillingButton>
              </div>
            </>
          )}
        </div>
      </BillingModal>
    );
  }

  return (
    <BillingModal open title="Envoyer par WhatsApp" onClose={onClose} size="lg">
      <div className="space-y-4">
        {sent ? (
          <div className="flex flex-col items-center py-6 text-center">
            <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-green-100">
              <MessageCircle className="h-6 w-6 text-green-600" />
            </div>
            <p className="text-[14px] font-semibold text-green-800">Ouvert dans WhatsApp !</p>
            <p className="mt-1 text-[12px] text-gray-600">Le message a été préparé pour {phone}</p>
            <BillingButton className="mt-4" onClick={onClose}>Fermer</BillingButton>
          </div>
        ) : (
          <>
            <div className="rounded-lg bg-green-50 border border-green-200 p-3 text-[11px] text-green-800">
              <span className="font-semibold">{DOC_LABELS[documentType] ?? "Document"}</span> N° {documentNumber} — {clientName}
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Numéro WhatsApp</label>
              <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="0660040804" className="h-10 w-full rounded-lg border border-gray-200 bg-white px-3 text-[13px]" />
              <p className="mt-1 text-[10px] text-gray-400">Le 0 initial sera remplacé par +212</p>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-semibold uppercase text-gray-500">Message</label>
              <textarea value={waMessage} onChange={(e) => setWaMessage(e.target.value)} rows={8} className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] leading-relaxed" />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <BillingButton variant="secondary" onClick={onClose}>Annuler</BillingButton>
              <BillingButton disabled={!phone} onClick={handleSendWhatsApp}>
                <MessageCircle className="h-4 w-4" /> Ouvrir WhatsApp
              </BillingButton>
            </div>
          </>
        )}
      </div>
    </BillingModal>
  );
}
