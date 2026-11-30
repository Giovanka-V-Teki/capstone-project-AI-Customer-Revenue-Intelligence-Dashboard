from pathlib import Path
import re
import shutil
from datetime import datetime

ROOT = Path(__file__).resolve().parent
NAMES = ['rules_queries_v2.sql', 'renewal_berbasis_data.sql', 'customer_action_integration.sql']

def replace_once(s, pattern, replacement, label):
    out, n = re.subn(pattern, lambda m: replacement, s, flags=re.I | re.S)
    if n != 1:
        raise ValueError(f'{label}: ditemukan {n} blok; tidak ada file yang diubah.')
    return out

# Same rule order in both current and historical segmentation.
LIFECYCLE = '''CREATE OR REPLACE TABLE customer_lifecycle AS
WITH purchase_days AS (
    SELECT customer_id, CAST(transaction_date AS DATE) AS d,
           COUNT(transaction_id) AS txn_count, SUM(final_amount) AS spend
    FROM transactions
    WHERE LOWER(TRIM(status)) IN ('completed','success','paid')
      AND CAST(transaction_date AS DATE) <= DATE '2026-06-29'
    GROUP BY 1,2
), gaps AS (
    SELECT *, d - LAG(d) OVER (PARTITION BY customer_id ORDER BY d) AS gap_before
    FROM purchase_days
), metrics AS (
    SELECT customer_id, SUM(txn_count)::BIGINT AS total_transactions,
           SUM(spend) AS total_spend, MAX(d) AS last_purchase_date,
           SUM(txn_count) FILTER (WHERE d >= DATE '2026-06-29' - 60) AS freq60,
           SUM(txn_count) FILTER (WHERE d >= DATE '2026-06-29' - 90) AS freq90,
           SUM(spend) FILTER (WHERE d >= DATE '2026-06-29' - 90) AS spend90,
           MAX(d) FILTER (WHERE gap_before > 109) AS last_reactivation
    FROM gaps GROUP BY customer_id
), facts AS (
    SELECT c.customer_id,c.full_name,c.registration_date,c.membership_tier,
           c.membership_status, COALESCE(m.total_transactions,0) AS total_transactions,
           COALESCE(m.total_spend,0) AS total_spend,m.last_purchase_date,
           DATE_DIFF('day',m.last_purchase_date,DATE '2026-06-29') AS days_since_purchase,
           DATE '2026-06-29' - CAST(c.registration_date AS DATE) AS registration_age,
           m.freq60,m.freq90,m.spend90,m.last_reactivation
    FROM crm_customers c LEFT JOIN metrics m USING(customer_id)
)
SELECT customer_id,full_name,registration_date,membership_tier,membership_status,
       total_transactions,total_spend,last_purchase_date,days_since_purchase,
       CASE
         WHEN DATE '2026-06-29' - last_reactivation BETWEEN 0 AND 29 THEN 'Reactivated'
         WHEN registration_age BETWEEN 0 AND 15 AND total_transactions >= 1 THEN 'New'
         WHEN 60-days_since_purchase > 10 AND freq90 >= 6 AND spend90 >= 2716500 THEN 'Loyal'
         WHEN 60-days_since_purchase > 10 AND freq60 >= 3 THEN 'Active'
         WHEN days_since_purchase BETWEEN 31 AND 60 THEN 'At Risk'
         WHEN days_since_purchase BETWEEN 61 AND 109 THEN 'Dormant'
         WHEN days_since_purchase > 109 THEN 'Churned'
         ELSE 'Other'
       END AS lifecycle_stage
FROM facts;'''

HIST_CASE = '''CASE
        WHEN decision_date - CAST(registration_date AS DATE) BETWEEN 0 AND 15
             AND freq_90d >= 1 THEN 'New'
        WHEN 60 - elapsed > 10 AND freq_90d >= 6 AND spend_90d >= 2716500 THEN 'Loyal'
        WHEN 60 - elapsed > 10 AND freq_60d >= 3 THEN 'Active'
        WHEN elapsed BETWEEN 31 AND 60 THEN 'At Risk'
        ELSE 'Other'
    END AS segment'''
# rn_hist evaluates days >=30 with no subsequent purchase. A reactivation
# cannot have occurred in the most recent 29 days at these anchor dates.
SNAP_CASE = '''CASE
            WHEN k.as_of - v.last_reactivation BETWEEN 0 AND 29 THEN 'Reactivated'
            WHEN k.as_of - CAST(c.registration_date AS DATE) BETWEEN 0 AND 15
                 AND v.lifetime_frequency >= 1 THEN 'New'
            WHEN days_left > 10 AND v.freq_90d >= 6 AND v.spend_90d >= 2716500 THEN 'Loyal'
            WHEN days_left > 10 AND v.freq_60d >= 3 THEN 'Active'
            WHEN elapsed BETWEEN 31 AND 60 THEN 'At Risk'
            WHEN elapsed BETWEEN 61 AND 109 THEN 'Dormant'
            WHEN elapsed > 109 THEN 'Churned'
            ELSE 'Other'
        END AS segment'''

def main():
    src = {n:(ROOT/n).read_text(encoding='utf-8-sig') for n in NAMES}
    a,b,c = (src[n] for n in NAMES)
    # Guard against accidentally restoring the older Active/Loyal-only reminder SQL.
    for token in ['AT_RISK_ALREADY_CONTACTED','SEGMENT_NOT_TARGETED','renewal.segment_stats']:
        if token.lower() not in b.lower():
            raise ValueError(f'Renewal SQL tidak dikenali sebagai versi terbaru: {token} tidak ditemukan.')
    a = replace_once(a,r'CREATE\s+OR\s+REPLACE\s+TABLE\s+customer_lifecycle\s+AS\b.*?;',LIFECYCLE,'customer_lifecycle')
    a = re.sub(r"l\.lifecycle_stage\s*=\s*'New Customer'", "l.lifecycle_stage = 'New'", a, flags=re.I)
    # Churn score, CLV, RFM and marketing eligibility remain their original policy.
    # Modify only the two segment CASEs, not the latest reminder decision rules.
    b = replace_once(b,r'CASE\s+WHEN\s+decision_date\s*-\s*registration_date\s*<=\s*30\b.*?END\s+AS\s+segment\b',HIST_CASE,'segment historis')
    b = replace_once(b,r'CASE\s+WHEN\s+elapsed\s*>\s*90\b.*?END\s+AS\s+segment\b',SNAP_CASE,'segment snapshot')
    b = replace_once(b,r'gap_before\s+BETWEEN\s+91\s+AND\s+120','gap_before > 109','jeda reaktivasi')
    # Match the inclusive 60/90-day windows in the user's statistics.
    b = re.sub(r'\b(p\.d|d)\s*>\s*((?:a\.decision_date|as_of)\s*-\s*(?:60|90))\b',r'\1 >= \2',b,flags=re.I)
    # Preserve source SQL data access; only support a daily DATE expression.
    # Normalize transaction dates in rn_days (previous SQL used raw transaction_date).
    b = re.sub(r'\btransaction_date\s+AS\s+d\b','CAST(transaction_date AS DATE) AS d',b,flags=re.I)
    # No automatic onboarding message: preserve as recommendation if implemented in original action.
    if 'Customer Onboarding' not in a:
        raise ValueError('Aturan onboarding tidak ditemukan pada SQL awal.')
    if 'Customer Onboarding' not in c:
        c = replace_once(c,r"WHEN\s+a\.recommended_action\s*=\s*'Win-back Campaign'\s+AND\s+a\.campaign_eligible\s*=\s*TRUE\s+THEN\s*'Win-back Campaign'", "WHEN a.recommended_action = 'Customer Onboarding' AND a.campaign_eligible = TRUE THEN 'Customer Onboarding'\n    WHEN a.recommended_action = 'Win-back Campaign' AND a.campaign_eligible = TRUE THEN 'Win-back Campaign'",'integrasi onboarding')
    # Reorder execution status to mirror final recommendation precedence.
    c = replace_once(c,r"CASE\s+WHEN\s+a\.open_complaints\s*>\s*0\s+THEN\s*'SERVICE_REQUIRED'.*?END\s+AS\s+execution_status",'''CASE
    WHEN a.open_complaints > 0 THEN 'SERVICE_REQUIRED'
    WHEN r.selected_action = 'RENEWAL_REMINDER' AND a.campaign_eligible = TRUE THEN 'READY_FOR_RENEWAL_REVIEW'
    WHEN a.recommended_action = 'Relationship Manager Review' THEN 'INTERNAL_REVIEW'
    WHEN a.campaign_eligible IS NOT TRUE THEN 'CAMPAIGN_BLOCKED'
    WHEN a.recommended_action IN ('Customer Onboarding','Win-back Campaign','Retention Campaign') THEN 'CAMPAIGN_ELIGIBLE'
    ELSE 'NO_ACTION_REQUIRED'
END AS execution_status''','execution status')
    backup = ROOT / ('backup_lifecycle_' + datetime.now().strftime('%Y%m%d_%H%M%S'))
    backup.mkdir()
    for n in NAMES:
        shutil.copy2(ROOT/n, backup/n)
    for n,s in zip(NAMES,[a,b,c]):
        (ROOT/n).write_text(s,encoding='utf-8')
    print('[OK] Tiga file SQL diperbarui. Backup:',backup)
    print('Belum menjalankan SQL; database dan CSV belum berubah.')
    print('Jalankan databasequrey.py, databasequery2.py, build_dashboard_dataset.py secara berurutan.')

if __name__=='__main__':
    try:
        main()
    except Exception as e:
        print('[STOP]',e)
        raise SystemExit(1)
