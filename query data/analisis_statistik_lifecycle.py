import duckdb

DB = r"D:\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb"

con = duckdb.connect(DB, read_only=True)

queries = {

    # 1. Statistik hari sejak transaksi terakhir

    "STATISTIK RECENCY": """
        SELECT
            COUNT(*) AS total_customer,
            COUNT(days_since_purchase) AS customer_with_recency,
            MIN(days_since_purchase) AS minimum,
            ROUND(AVG(days_since_purchase), 2) AS mean,
            MEDIAN(days_since_purchase) AS median,
            QUANTILE_CONT(days_since_purchase, 0.25) AS q1,
            QUANTILE_CONT(days_since_purchase, 0.50) AS q2,
            QUANTILE_CONT(days_since_purchase, 0.75) AS q3,
            QUANTILE_CONT(days_since_purchase, 0.90) AS p90,
            MAX(days_since_purchase) AS maximum
        FROM customer_lifecycle
    """,

    # 2. Statistik frekuensi transaksi

    "STATISTIK FREQUENCY": """
        SELECT
            MIN(frequency) AS minimum,
            ROUND(AVG(frequency), 2) AS mean,
            MEDIAN(frequency) AS median,
            QUANTILE_CONT(frequency, 0.25) AS q1,
            QUANTILE_CONT(frequency, 0.75) AS q3,
            QUANTILE_CONT(frequency, 0.90) AS p90,
            MAX(frequency) AS maximum
        FROM customer_rfm
    """,

    # 3. Statistik nominal belanja

    "STATISTIK MONETARY": """
        SELECT
            MIN(monetary) AS minimum,
            ROUND(AVG(monetary), 2) AS mean,
            MEDIAN(monetary) AS median,
            QUANTILE_CONT(monetary, 0.25) AS q1,
            QUANTILE_CONT(monetary, 0.75) AS q3,
            QUANTILE_CONT(monetary, 0.90) AS p90,
            MAX(monetary) AS maximum
        FROM customer_rfm
    """,

    # 4. Distribusi pelanggan berdasarkan hari

    "DISTRIBUSI INTERVAL HARI": """
        SELECT
            CASE
                WHEN days_since_purchase IS NULL
                    THEN 'Belum transaksi'
                WHEN days_since_purchase <= 30
                    THEN '0-30 hari'
                WHEN days_since_purchase <= 60
                    THEN '31-60 hari'
                WHEN days_since_purchase <= 90
                    THEN '61-90 hari'
                WHEN days_since_purchase <= 120
                    THEN '91-120 hari'
                WHEN days_since_purchase <= 150
                    THEN '121-150 hari'
                ELSE '>150 hari'
            END AS interval_hari,

            COUNT(*) AS total_customer,

            ROUND(
                COUNT(*) * 100.0 /
                SUM(COUNT(*)) OVER(), 2
            ) AS persentase

        FROM customer_lifecycle
        GROUP BY 1
        ORDER BY MIN(days_since_purchase) NULLS LAST
    """,

    # 5. Statistik masing-masing segmen renewal

    "STATISTIK PER SEGMEN RENEWAL": """
        SELECT
            r.segment,
            COUNT(*) AS total_customer,
            ROUND(AVG(r.elapsed), 2) AS mean_recency,
            MEDIAN(r.elapsed) AS median_recency,
            ROUND(AVG(f.frequency), 2) AS mean_frequency,
            ROUND(AVG(f.monetary), 2) AS mean_monetary,
            ROUND(AVG(r.days_left), 2) AS mean_days_left

        FROM renewal.decisions r

        LEFT JOIN customer_rfm f
            ON r.customer_id = f.customer_id

        GROUP BY r.segment
        ORDER BY total_customer DESC
    """,

    # 6. Distribusi pelanggan berdasarkan lifecycle

    "STATISTIK CUSTOMER LIFECYCLE": """
        SELECT
            lifecycle_stage,
            COUNT(*) AS total_customer,
            MIN(days_since_purchase) AS min_days,
            ROUND(AVG(days_since_purchase), 2) AS mean_days,
            MEDIAN(days_since_purchase) AS median_days,
            MAX(days_since_purchase) AS max_days,
            ROUND(AVG(total_transactions), 2)
                AS mean_transactions,
            ROUND(AVG(total_spend), 2)
                AS mean_spend

        FROM customer_lifecycle

        GROUP BY lifecycle_stage
        ORDER BY mean_days
    """

}

try:

    for title, query in queries.items():

        print("\n" + "=" * 70)
        print(title)
        print("=" * 70)

        result = con.execute(query).fetchdf()

        print(result.to_string(index=False))
        print("\n" + "=" * 70)
    print("STATISTIK TRANSAKSI BERDASARKAN PERIODE")
    print("=" * 70)

    print(con.execute("""
        WITH customer_stats AS (
            SELECT
                c.customer_id,

                COUNT(t.customer_id) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '30 days'
                ) AS freq_30,

                COUNT(t.customer_id) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '60 days'
                ) AS freq_60,

                COUNT(t.customer_id) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '90 days'
                ) AS freq_90,

                COALESCE(SUM(t.final_amount) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '30 days'
                ), 0) AS spend_30,

                COALESCE(SUM(t.final_amount) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '60 days'
                ), 0) AS spend_60,

                COALESCE(SUM(t.final_amount) FILTER (
                    WHERE CAST(t.transaction_date AS DATE)
                    >= DATE '2026-06-29' - INTERVAL '90 days'
                ), 0) AS spend_90

            FROM crm_customers c

            LEFT JOIN transactions t
                ON c.customer_id = t.customer_id
                AND LOWER(t.status) IN (
                    'completed', 'success', 'paid'
                )
                AND CAST(t.transaction_date AS DATE)
                    <= DATE '2026-06-29'

            GROUP BY c.customer_id
        ),

        periods AS (
            SELECT
                30 AS period_days,
                freq_30 AS frequency,
                spend_30 AS monetary
            FROM customer_stats

            UNION ALL

            SELECT
                60,
                freq_60,
                spend_60
            FROM customer_stats

            UNION ALL

            SELECT
                90,
                freq_90,
                spend_90
            FROM customer_stats
        )

        SELECT
            period_days,

            COUNT(*) AS total_customers,

            COUNT(*) FILTER (
                WHERE frequency > 0
            ) AS purchasing_customers,

            ROUND(AVG(frequency), 2)
                AS mean_frequency_all,

            ROUND(AVG(frequency) FILTER (
                WHERE frequency > 0
            ), 2) AS mean_frequency_buyers,

            MEDIAN(frequency) FILTER (
                WHERE frequency > 0
            ) AS median_frequency,

            QUANTILE_CONT(frequency, 0.75) FILTER (
                WHERE frequency > 0
            ) AS q3_frequency,

            ROUND(AVG(monetary), 2)
                AS mean_spend_all,

            ROUND(AVG(monetary) FILTER (
                WHERE frequency > 0
            ), 2) AS mean_spend_buyers,

            MEDIAN(monetary) FILTER (
                WHERE frequency > 0
            ) AS median_spend,

            QUANTILE_CONT(monetary, 0.75) FILTER (
                WHERE frequency > 0
            ) AS q3_spend

        FROM periods
        GROUP BY period_days
        ORDER BY period_days

    """).fetchdf().to_string(index=False))
    
    # ==================================================
    # 8. ANALISIS STATISTIK PELANGGAN BARU
    # ==================================================

    print("\n" + "=" * 70)
    print("STATISTIK NEW CUSTOMER")
    print("=" * 70)

    print(con.execute("""
        WITH new_customers AS (
            SELECT
                c.customer_id,
                c.registration_date,

                DATE_DIFF(
                    'day',
                    c.registration_date,
                    DATE '2026-06-29'
                ) AS registration_age,

                MIN(CAST(t.transaction_date AS DATE))
                    AS first_purchase,

                COUNT(t.customer_id)
                    AS total_transactions,

                COALESCE(SUM(t.final_amount), 0)
                    AS total_spend

            FROM customer_lifecycle c

            LEFT JOIN transactions t
                ON c.customer_id = t.customer_id
                AND LOWER(t.status) IN (
                    'completed', 'success', 'paid'
                )
                AND CAST(t.transaction_date AS DATE)
                    BETWEEN c.registration_date
                    AND DATE '2026-06-29'

            WHERE c.registration_date
                BETWEEN DATE '2026-06-29' - INTERVAL '30 days'
                AND DATE '2026-06-29'

            GROUP BY
                c.customer_id,
                c.registration_date
        )

        SELECT
            COUNT(*) AS total_new_customers,

            COUNT(*) FILTER (
                WHERE total_transactions > 0
            ) AS purchasing_customers,

            ROUND(AVG(registration_age), 2)
                AS mean_registration_age,

            ROUND(AVG(total_transactions), 2)
                AS mean_frequency_all,

            ROUND(AVG(total_transactions) FILTER (
                WHERE total_transactions > 0
            ), 2) AS mean_frequency_buyers,

            MEDIAN(total_transactions) FILTER (
                WHERE total_transactions > 0
            ) AS median_frequency,

            QUANTILE_CONT(total_transactions, 0.75)
                FILTER (WHERE total_transactions > 0)
                AS q3_frequency,

            ROUND(AVG(total_spend), 2)
                AS mean_spend,

            ROUND(AVG(DATE_DIFF(
                'day',
                registration_date,
                first_purchase
            )), 2) AS mean_days_to_first_purchase

        FROM new_customers

    """).fetchdf().to_string(index=False))


    # ==================================================
    # 9. ANALISIS PROBABILITAS TRANSAKSI KEMBALI
    # ==================================================

    print("\n" + "=" * 70)
    print("PROBABILITAS RETURN BERDASARKAN HARI")
    print("=" * 70)

    print(con.execute("""
        WITH purchase_days AS (
            SELECT DISTINCT
                customer_id,
                CAST(transaction_date AS DATE)
                    AS purchase_date

            FROM transactions

            WHERE LOWER(status) IN (
                'completed', 'success', 'paid'
            )
            AND CAST(transaction_date AS DATE)
                <= DATE '2026-06-29'
        ),

        purchase_cycles AS (
            SELECT
                customer_id,
                purchase_date,

                LEAD(purchase_date) OVER (
                    PARTITION BY customer_id
                    ORDER BY purchase_date
                ) AS next_purchase

            FROM purchase_days
        ),

        thresholds AS (
            SELECT UNNEST([
                15, 20, 25, 30, 34,
                40, 45, 50, 60, 70,
                75, 80, 90, 100, 109,
                120, 135, 150, 180, 270
            ]) AS inactive_days
        ),

        eligible_cycles AS (
            SELECT
                t.inactive_days,
                c.customer_id,
                c.purchase_date,
                c.next_purchase

            FROM purchase_cycles c

            CROSS JOIN thresholds t

            WHERE DATE_DIFF(
                'day',
                c.purchase_date,
                DATE '2026-06-29'
            ) >= t.inactive_days + 30

            AND (
                c.next_purchase IS NULL
                OR DATE_DIFF(
                    'day',
                    c.purchase_date,
                    c.next_purchase
                ) > t.inactive_days
            )
        )

        SELECT
            inactive_days,

            COUNT(*) AS total_cycles,

            COUNT(*) FILTER (
                WHERE next_purchase IS NOT NULL
                AND DATE_DIFF(
                    'day',
                    purchase_date,
                    next_purchase
                ) <= inactive_days + 30
            ) AS return_next_30d,

            ROUND(
                100.0 * COUNT(*) FILTER (
                    WHERE next_purchase IS NOT NULL
                    AND DATE_DIFF(
                        'day',
                        purchase_date,
                        next_purchase
                    ) <= inactive_days + 30
                ) / COUNT(*),
                2
            ) AS return_probability_pct

        FROM eligible_cycles

        GROUP BY inactive_days
        ORDER BY inactive_days

    """).fetchdf().to_string(index=False))


    # ==================================================
    # 10. ANALISIS STATISTIK REAKTIVASI
    # ==================================================

    print("\n" + "=" * 70)
    print("STATISTIK INTERVAL REACTIVATED")
    print("=" * 70)

    print(con.execute("""
        WITH purchase_days AS (
            SELECT DISTINCT
                customer_id,
                CAST(transaction_date AS DATE)
                    AS purchase_date

            FROM transactions

            WHERE LOWER(status) IN (
                'completed', 'success', 'paid'
            )
            AND CAST(transaction_date AS DATE)
                <= DATE '2026-06-29'
        ),

        purchase_history AS (
            SELECT
                customer_id,
                purchase_date,

                LAG(purchase_date) OVER (
                    PARTITION BY customer_id
                    ORDER BY purchase_date
                ) AS previous_purchase

            FROM purchase_days
        ),

        intervals AS (
            SELECT
                customer_id,
                purchase_date,

                DATE_DIFF(
                    'day',
                    previous_purchase,
                    purchase_date
                ) AS gap_days

            FROM purchase_history

            WHERE previous_purchase IS NOT NULL
        )

        SELECT
            COUNT(*) AS total_return_cycles,

            COUNT(DISTINCT customer_id)
                AS unique_customers,

            MIN(gap_days) AS minimum,

            ROUND(AVG(gap_days), 2) AS mean,

            MEDIAN(gap_days) AS median,

            QUANTILE_CONT(gap_days, 0.25) AS q1,

            QUANTILE_CONT(gap_days, 0.75) AS q3,

            QUANTILE_CONT(gap_days, 0.90) AS p90,

            MAX(gap_days) AS maximum

        FROM intervals

        WHERE gap_days > 60

    """).fetchdf().to_string(index=False))


    # ==================================================
    # 11. DISTRIBUSI INTERVAL REAKTIVASI
    # ==================================================

    print("\n" + "=" * 70)
    print("DISTRIBUSI INTERVAL REACTIVATED")
    print("=" * 70)

    print(con.execute("""
        WITH purchase_days AS (
            SELECT DISTINCT
                customer_id,
                CAST(transaction_date AS DATE)
                    AS purchase_date

            FROM transactions

            WHERE LOWER(status) IN (
                'completed', 'success', 'paid'
            )
            AND CAST(transaction_date AS DATE)
                <= DATE '2026-06-29'
        ),

        intervals AS (
            SELECT
                customer_id,

                DATE_DIFF(
                    'day',

                    LAG(purchase_date) OVER (
                        PARTITION BY customer_id
                        ORDER BY purchase_date
                    ),

                    purchase_date

                ) AS gap_days

            FROM purchase_days
        )

        SELECT
            CASE
                WHEN gap_days <= 90
                    THEN '61-90 hari'
                WHEN gap_days <= 109
                    THEN '91-109 hari'
                WHEN gap_days <= 120
                    THEN '110-120 hari'
                WHEN gap_days <= 150
                    THEN '121-150 hari'
                WHEN gap_days <= 180
                    THEN '151-180 hari'
                ELSE '>180 hari'
            END AS interval_hari,

            COUNT(*) AS total_return_cycles,

            COUNT(DISTINCT customer_id)
                AS unique_customers,

            ROUND(
                COUNT(*) * 100.0 /
                SUM(COUNT(*)) OVER(),
                2
            ) AS persentase,

            ROUND(AVG(gap_days), 2)
                AS mean_gap

        FROM intervals

        WHERE gap_days > 60

        GROUP BY 1
        ORDER BY MIN(gap_days)

    """).fetchdf().to_string(index=False))
    print("\n=== CUSTOMER LIFECYCLE TERBARU ===")

    print(con.execute("""
        SELECT
            lifecycle_stage,
            COUNT(*) AS total_customers,
            MIN(days_since_purchase) AS min_days,
            ROUND(AVG(days_since_purchase), 2) AS mean_days,
            MAX(days_since_purchase) AS max_days
        FROM customer_lifecycle
        GROUP BY lifecycle_stage
        ORDER BY total_customers DESC
    """).fetchdf().to_string(index=False))


    print("\n=== KESESUAIAN SEGMEN LIFECYCLE DAN RENEWAL ===")

    print(con.execute("""
        SELECT
            lifecycle_stage,
            renewal_segment,
            COUNT(*) AS total
        FROM dashboard.customer_recommendations
        GROUP BY ALL
        ORDER BY lifecycle_stage, total DESC
    """).fetchdf().to_string(index=False))


    print("\n=== PARAMETER RENEWAL TERBARU ===")

    print(con.execute("""
        SELECT *
        FROM renewal.parameters
    """).fetchdf().to_string(index=False))


    print("\n=== ALASAN 21 RENEWAL TIDAK DITERUSKAN ===")

    print(con.execute("""
        SELECT
            eligibility_reason,
            final_recommended_action,
            execution_status,
            COUNT(*) AS total
        FROM dashboard.customer_recommendations
        WHERE renewal_action = 'RENEWAL_REMINDER'
          AND final_recommended_action <> 'Renewal Reminder'
        GROUP BY ALL
    """).fetchdf().to_string(index=False))
    print("\n=== PEMBUKTIAN BUSINESS RULE NEW CUSTOMER ===")

    print(con.execute("""
        WITH data_new AS (
            SELECT
                customer_id,
                registration_date,
                DATE_DIFF(
                    'day',
                    registration_date,
                    DATE '2026-06-29'
                ) AS usia_registrasi

            FROM customer_lifecycle

            WHERE registration_date BETWEEN
                DATE '2026-06-29' - INTERVAL '30 days'
                AND DATE '2026-06-29'
        )

        SELECT
            COUNT(*) AS jumlah_pelanggan,
            SUM(usia_registrasi) AS total_usia_registrasi,
            AVG(usia_registrasi) AS mean_asli,
            ROUND(AVG(usia_registrasi), 2) AS mean,
            ROUND(AVG(usia_registrasi), 0) AS batas_rule_hari
        FROM data_new

    """).fetchdf().to_string(index=False))


finally:

    con.close()

    print("\nAnalisis statistik selesai.")
    print("Database tidak mengalami perubahan.")