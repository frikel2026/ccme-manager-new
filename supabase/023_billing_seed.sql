-- =============================================================================
-- CCME Manager — Données initiales module Facturation (optionnel)
-- npm run db:seed-billing (via db:activate-billing)
-- =============================================================================

DO $$
DECLARE
  cid uuid;
  org uuid := '00000000-0000-4000-8000-000000000001'::uuid;
  qid uuid;
  iid uuid;
  aid uuid;
BEGIN
  SELECT id INTO cid FROM public.clients ORDER BY created_at LIMIT 1;
  IF cid IS NULL THEN
    RAISE NOTICE 'Aucun client — seed billing ignoré.';
    RETURN;
  END IF;

  -- Articles
  IF NOT EXISTS (SELECT 1 FROM public.billing_articles LIMIT 1) THEN
    INSERT INTO public.billing_articles (organization_id, name, article_type, unit, selling_price, vat_rate, stock_quantity)
    VALUES
      (org, 'Honoraires comptables mensuels', 'service', 'mois', 3500, 20, 0),
      (org, 'Déclaration TVA', 'service', 'déclaration', 800, 20, 0),
      (org, 'Cartouches toner', 'product', 'u', 450, 20, 24);
  END IF;

  SELECT id INTO aid FROM public.billing_articles WHERE name = 'Honoraires comptables mensuels' LIMIT 1;

  -- Devis
  IF NOT EXISTS (SELECT 1 FROM public.billing_quotes LIMIT 1) THEN
    INSERT INTO public.billing_quotes (organization_id, client_id, number, issue_date, valid_until, status, subtotal, vat_amount, total)
    VALUES (org, cid, 'DEV-2026-0001', current_date, current_date + 30, 'sent', 15000, 3000, 18000)
    RETURNING id INTO qid;
  END IF;

  -- Factures (table invoices — source de vérité)
  IF NOT EXISTS (SELECT 1 FROM public.invoices LIMIT 1) THEN
    INSERT INTO public.invoices (
      organization_id, client_id, number, issue_date, due_date, status,
      document_type, subtotal, vat_amount, total, paid_amount, currency
    )
    VALUES
      (org, cid, 'FAC-2026-0001', current_date - 15, current_date + 15, 'paid', 'invoice', 3750, 750, 4500, 4500, 'MAD'),
      (org, cid, 'FAC-2026-0002', current_date - 5, current_date + 25, 'sent', 'invoice', 2333, 467, 2800, 0, 'MAD'),
      (org, cid, 'FAC-2026-0003', current_date - 40, current_date - 10, 'overdue', 'invoice', 1000, 200, 1200, 0, 'MAD')
    RETURNING id INTO iid;
  END IF;

  -- Paiements
  IF NOT EXISTS (SELECT 1 FROM public.billing_payments LIMIT 1) THEN
    INSERT INTO public.billing_payments (organization_id, client_id, invoice_id, amount, payment_date, method, reference, status)
    SELECT org, cid, id, 4500, current_date - 1, 'bank_transfer', 'VIR-SEED-001', 'completed'
    FROM public.invoices WHERE number = 'FAC-2026-0001' LIMIT 1;
  END IF;

  -- Chèques / LCN
  IF NOT EXISTS (SELECT 1 FROM public.billing_cheques_lcn LIMIT 1) THEN
    INSERT INTO public.billing_cheques_lcn (organization_id, client_id, instrument_type, direction, amount, due_date, bank, status)
    VALUES (org, cid, 'cheque', 'received', 2800, current_date + 14, 'Attijariwafa', 'pending');
  END IF;

  -- Crédit client
  IF NOT EXISTS (SELECT 1 FROM public.billing_client_credit_limits LIMIT 1) THEN
    INSERT INTO public.billing_client_credit_limits (
      organization_id, client_id, credit_limit, current_balance, risk_level,
      aging_0_30, aging_31_60, aging_61_90, aging_90_plus
    )
    VALUES (org, cid, 50000, 4000, 'low', 2800, 1200, 0, 0);
  END IF;

  -- Dépenses
  IF NOT EXISTS (SELECT 1 FROM public.billing_expenses LIMIT 1) THEN
    INSERT INTO public.billing_expenses (organization_id, supplier_name, expense_type, issue_date, amount_ht, vat_amount, amount_ttc, vat_deductible, payment_status)
    VALUES (org, 'Office Plus', 'expense', current_date - 7, 2000, 400, 2400, true, 'paid');
  END IF;

  -- Mouvement stock
  IF aid IS NOT NULL AND NOT EXISTS (SELECT 1 FROM public.billing_stock_movements LIMIT 1) THEN
    INSERT INTO public.billing_stock_movements (organization_id, article_id, movement_type, quantity, warehouse)
    VALUES (org, (SELECT id FROM public.billing_articles WHERE article_type = 'product' LIMIT 1), 'entry', 24, 'principal');
  END IF;
END $$;

NOTIFY pgrst, 'reload schema';
