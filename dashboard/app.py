import os
from pathlib import Path

import duckdb
import pandas as pd
import plotly.express as px
import plotly.graph_objects as go
import streamlit as st


# ============================================================
# 1. PAGE CONFIGURATION
# ============================================================

st.set_page_config(
    page_title="Customer & Revenue Intelligence",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded",
)

DEFAULT_DB_PATH = (
    r"D:\V-TEKI\Contoh database\capstone project-AI Customer & Revenue Intelligence Dashboard\dataaa4\hasil.duckdb"
)
TABLE_NAME = "dashboard.customer_recommendations"


# ============================================================
# 2. CUSTOM DESIGN
# ============================================================

st.markdown(
    """
    <style>
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

        html, body, [class*="css"] {
            font-family: 'DM Sans', sans-serif;
        }

        .stApp {
            background: #F5F7FB;
        }

        [data-testid="stSidebar"] {
            background: #14243A;
        }

        [data-testid="stSidebar"] * {
            color: #E8EEF7;
        }

        [data-testid="stSidebar"] [data-testid="stMarkdownContainer"] p {
            color: #D5DFEC;
        }

        .main-title {
            color: #172B4D;
            font-size: 2rem;
            font-weight: 700;
            letter-spacing: -0.8px;
            margin-bottom: 0;
        }

        .sub-title {
            color: #718096;
            font-size: 0.95rem;
            margin-top: 4px;
            margin-bottom: 22px;
        }

        .section-title {
            color: #172B4D;
            font-weight: 700;
            font-size: 1.12rem;
            margin-top: 10px;
            margin-bottom: 10px;
        }

        div[data-testid="stMetric"] {
            background: #FFFFFF;
            border: 1px solid #E8EDF4;
            padding: 17px 18px;
            border-radius: 13px;
            box-shadow: 0 2px 8px rgba(20, 36, 58, 0.035);
        }

        div[data-testid="stMetricLabel"] {
            color: #718096;
            font-weight: 600;
        }

        div[data-testid="stMetricValue"] {
            color: #172B4D;
            font-weight: 700;
        }

        div[data-testid="stDataFrame"] {
            border: 1px solid #E8EDF4;
            border-radius: 10px;
            overflow: hidden;
        }

        .info-card {
            background: #FFFFFF;
            border: 1px solid #E8EDF4;
            border-radius: 13px;
            padding: 16px 18px;
            margin-bottom: 10px;
        }

        .small-muted {
            color: #718096;
            font-size: 0.82rem;
        }

        div.stButton > button {
            border-radius: 9px;
            font-weight: 600;
        }
    </style>
    """,
    unsafe_allow_html=True,
)


# ============================================================
# 3. HELPER FUNCTIONS
# ============================================================

def format_rupiah(value):
    if pd.isna(value):
        return "Rp0"
    return "Rp" + f"{float(value):,.0f}".replace(",", ".")


def format_number(value):
    if pd.isna(value):
        return "0"
    return f"{int(value):,}".replace(",", ".")


def safe_sum(df, column):
    if column not in df.columns:
        return 0
    return pd.to_numeric(df[column], errors="coerce").fillna(0).sum()


def safe_mean(df, column):
    if column not in df.columns:
        return 0
    series = pd.to_numeric(df[column], errors="coerce").dropna()
    return float(series.mean()) if not series.empty else 0


def count_value(df, column, value):
    if column not in df.columns:
        return 0
    return int((df[column] == value).sum())


def section_heading(title, description=None):
    st.markdown(f'<div class="section-title">{title}</div>', unsafe_allow_html=True)
    if description:
        st.caption(description)


def empty_chart_message():
    st.info("Belum ada data untuk ditampilkan berdasarkan filter yang dipilih.")


# ============================================================
# 4. LOAD DUCKDB DATASET
# ============================================================

@st.cache_data(show_spinner="Membaca dataset dari DuckDB...")
def load_dataset(db_path, table_name):
    if not os.path.exists(db_path):
        raise FileNotFoundError(f"Database tidak ditemukan: {db_path}")

    con = duckdb.connect(db_path, read_only=True)
    try:
        # table_name is fixed by this application, not user supplied.
        df = con.execute(
            f"SELECT * FROM {table_name}"
        ).fetchdf()
    finally:
        con.close()

    return df


# ============================================================
# 5. SIDEBAR
# ============================================================

with st.sidebar:
    st.markdown("## 📊 CRI Dashboard")
    st.caption("Customer & Revenue Intelligence")
    st.divider()

    st.markdown("### Database connection")
    db_path = st.text_input(
        "Lokasi hasil.duckdb",
        value=DEFAULT_DB_PATH,
        help="Sesuaikan jika lokasi database berbeda.",
    )

    st.markdown("---")
    st.markdown("### Navigation")

    page = st.radio(
        "Pilih halaman",
        [
            "Overview",
            "Customer Analytics",
            "Churn Analytics",
            "Renewal Analytics",
            "Campaign Intelligence",
            "Customer Recommendations",
        ],
        label_visibility="collapsed",
    )

    st.markdown("---")
    if st.button("🔄 Refresh dataset", use_container_width=True):
        load_dataset.clear()
        st.rerun()

    st.caption("Data source: hasil.duckdb")
    st.caption(f"Table: {TABLE_NAME}")


# ============================================================
# 6. LOAD AND CHECK DATA
# ============================================================

try:
    df = load_dataset(db_path.strip(), TABLE_NAME)
except Exception as exc:
    st.error("Dashboard tidak dapat membaca database.")
    st.code(str(exc))
    st.info(
        "Periksa lokasi hasil.duckdb dan pastikan tabel "
        "dashboard.customer_recommendations sudah dibuat."
    )
    st.stop()

if df.empty:
    st.warning("Tabel dashboard.customer_recommendations belum memiliki data.")
    st.stop()

required_columns = [
    "customer_id",
    "final_recommended_action",
    "execution_status",
]

missing_columns = [c for c in required_columns if c not in df.columns]
if missing_columns:
    st.error(f"Kolom wajib tidak ditemukan: {missing_columns}")
    st.stop()

# Convert date columns safely.
for date_col in ["registration_date", "last_purchase_date", "last_purchase", "expires_on"]:
    if date_col in df.columns:
        df[date_col] = pd.to_datetime(df[date_col], errors="coerce")

# Numeric conversions for reliable aggregations.
numeric_columns = [
    "churn_score", "historical_clv", "total_revenue",
    "average_transaction_value", "rfm_score", "recency",
    "frequency", "monetary", "recency_score",
    "frequency_score", "monetary_score", "elapsed",
    "days_left", "p_return", "mean_return_spend",
    "expected_revenue_rp", "expected_value_rp",
    "lifecycle_total_spend", "lifecycle_transactions",
    "open_complaints", "campaign_this_month",
]
for col in numeric_columns:
    if col in df.columns:
        df[col] = pd.to_numeric(df[col], errors="coerce")


# ============================================================
# 7. GLOBAL FILTERS
# ============================================================

st.sidebar.markdown("### Data filters")

filtered = df.copy()

filter_columns = [
    ("lifecycle_stage", "Lifecycle stage"),
    ("membership_tier", "Membership tier"),
    ("churn_risk", "Churn risk"),
    ("clv_segment", "CLV segment"),
    ("rfm_segment", "RFM segment"),
    ("final_recommended_action", "Recommended action"),
]

for column, label in filter_columns:
    if column in filtered.columns:
        options = sorted(
            filtered[column].dropna().astype(str).unique().tolist()
        )
        selected = st.sidebar.multiselect(
            label,
            options,
            default=[],
            placeholder="All",
            key=f"filter_{column}",
        )
        if selected:
            filtered = filtered[
                filtered[column].astype(str).isin(selected)
            ]

# Optional purchase-date filter.
if "last_purchase_date" in filtered.columns:
    valid_dates = filtered["last_purchase_date"].dropna()
    if not valid_dates.empty:
        min_date = valid_dates.min().date()
        max_date = valid_dates.max().date()
        date_range = st.sidebar.date_input(
            "Last purchase date",
            value=(min_date, max_date),
            min_value=min_date,
            max_value=max_date,
        )
        if isinstance(date_range, tuple) and len(date_range) == 2:
            start_date, end_date = date_range
            filtered = filtered[
                filtered["last_purchase_date"].dt.date.between(
                    start_date, end_date
                )
                | filtered["last_purchase_date"].isna()
            ]

st.sidebar.caption(
    f"Menampilkan {len(filtered):,} dari {len(df):,} pelanggan".replace(",", ".")
)


# ============================================================
# 8. HEADER AND GLOBAL KPIs
# ============================================================

st.markdown(
    '<div class="main-title">Customer & Revenue Intelligence</div>',
    unsafe_allow_html=True,
)
st.markdown(
    '<div class="sub-title">Data-driven customer analytics, revenue insights, '
    'renewal intelligence, and recommended actions.</div>',
    unsafe_allow_html=True,
)

total_customers = len(filtered)
total_revenue = safe_sum(filtered, "total_revenue")
total_clv = safe_sum(filtered, "historical_clv")
high_churn = int(
    (filtered["churn_risk"].astype(str).str.lower() == "high").sum()
) if "churn_risk" in filtered.columns else 0

k1, k2, k3, k4 = st.columns(4)
k1.metric("Total Customers", format_number(total_customers))
k2.metric("Historical Revenue", format_rupiah(total_revenue))
k3.metric("Historical CLV", format_rupiah(total_clv))
k4.metric("High Churn Risk", format_number(high_churn))


# ============================================================
# 9. PAGE: OVERVIEW
# ============================================================

if page == "Overview":

    st.markdown("")
    section_heading(
        "Business Overview",
        "Ringkasan kondisi pelanggan, nilai bisnis, dan rekomendasi tindakan."
    )

    col1, col2 = st.columns([1.35, 1])

    with col1:
        section_heading("Customer Recommendation Distribution")
        action_counts = (
            filtered["final_recommended_action"]
            .fillna("Unknown")
            .value_counts()
            .rename_axis("Recommended Action")
            .reset_index(name="Customers")
        )
        if not action_counts.empty:
            fig = px.pie(
                action_counts,
                names="Recommended Action",
                values="Customers",
                hole=0.58,
                color_discrete_sequence=px.colors.qualitative.Safe,
            )
            fig.update_layout(
                margin=dict(t=15, b=15, l=10, r=10),
                legend_title="Recommended action",
                height=340,
            )
            fig.update_traces(textposition="inside", textinfo="percent")
            st.plotly_chart(fig, use_container_width=True)
        else:
            empty_chart_message()

    with col2:
        section_heading("Customer Lifecycle")
        if "lifecycle_stage" in filtered.columns:
            lifecycle = (
                filtered["lifecycle_stage"]
                .fillna("Unknown")
                .value_counts()
                .rename_axis("Lifecycle")
                .reset_index(name="Customers")
            )
            fig = px.bar(
                lifecycle,
                x="Customers",
                y="Lifecycle",
                orientation="h",
                text="Customers",
                color="Customers",
                color_continuous_scale="Blues",
            )
            fig.update_layout(
                height=340,
                margin=dict(t=15, b=15, l=5, r=10),
                coloraxis_showscale=False,
                yaxis={"categoryorder": "total ascending"},
            )
            st.plotly_chart(fig, use_container_width=True)

    col3, col4 = st.columns(2)

    with col3:
        section_heading("Revenue by CLV Segment")
        if {"clv_segment", "total_revenue"}.issubset(filtered.columns):
            clv_rev = (
                filtered.groupby("clv_segment", dropna=False)["total_revenue"]
                .sum()
                .reset_index()
                .sort_values("total_revenue", ascending=False)
            )
            clv_rev["clv_segment"] = clv_rev["clv_segment"].fillna("Unknown")
            fig = px.bar(
                clv_rev,
                x="clv_segment",
                y="total_revenue",
                text_auto=".2s",
                labels={
                    "clv_segment": "CLV Segment",
                    "total_revenue": "Historical Revenue (Rp)",
                },
                color="clv_segment",
                color_discrete_sequence=px.colors.qualitative.Safe,
            )
            fig.update_layout(height=330, showlegend=False)
            st.plotly_chart(fig, use_container_width=True)
        else:
            empty_chart_message()

    with col4:
        section_heading("Churn Risk Distribution")
        if "churn_risk" in filtered.columns:
            churn = (
                filtered["churn_risk"]
                .fillna("Unknown")
                .value_counts()
                .rename_axis("Churn Risk")
                .reset_index(name="Customers")
            )
            fig = px.bar(
                churn,
                x="Churn Risk",
                y="Customers",
                text="Customers",
                color="Churn Risk",
                color_discrete_sequence=px.colors.qualitative.Pastel,
            )
            fig.update_layout(height=330, showlegend=False)
            st.plotly_chart(fig, use_container_width=True)
        else:
            empty_chart_message()

    section_heading("Latest Customer Recommendation Records")
    display_cols = [
        "customer_id", "full_name", "lifecycle_stage", "churn_risk",
        "clv_segment", "final_recommended_action", "execution_status"
    ]
    display_cols = [c for c in display_cols if c in filtered.columns]
    st.dataframe(
        filtered[display_cols].head(12),
        use_container_width=True,
        hide_index=True,
    )


# ============================================================
# 10. PAGE: CUSTOMER ANALYTICS
# ============================================================

elif page == "Customer Analytics":

    section_heading(
        "Customer Analytics",
        "Analisis lifecycle, membership, RFM, dan customer lifetime value."
    )

    c1, c2 = st.columns(2)

    with c1:
        section_heading("RFM Segment Distribution")
        if "rfm_segment" in filtered.columns:
            rfm = (
                filtered["rfm_segment"]
                .fillna("Unknown")
                .value_counts()
                .rename_axis("RFM Segment")
                .reset_index(name="Customers")
            )
            fig = px.bar(
                rfm,
                x="Customers",
                y="RFM Segment",
                orientation="h",
                text="Customers",
                color="Customers",
                color_continuous_scale="Teal",
            )
            fig.update_layout(height=400, coloraxis_showscale=False)
            st.plotly_chart(fig, use_container_width=True)

    with c2:
        section_heading("CLV Segment Distribution")
        if {"clv_segment", "historical_clv"}.issubset(filtered.columns):
            clv = (
                filtered.groupby("clv_segment", dropna=False)["historical_clv"]
                .sum()
                .reset_index()
            )
            clv["clv_segment"] = clv["clv_segment"].fillna("Unknown")
            fig = px.pie(
                clv,
                names="clv_segment",
                values="historical_clv",
                hole=0.55,
                color_discrete_sequence=px.colors.qualitative.Safe,
            )
            fig.update_layout(height=400)
            st.plotly_chart(fig, use_container_width=True)

    c3, c4 = st.columns(2)

    with c3:
        section_heading("Membership Tier")
        if "membership_tier" in filtered.columns:
            tier = (
                filtered["membership_tier"]
                .fillna("Unknown")
                .value_counts()
                .rename_axis("Membership Tier")
                .reset_index(name="Customers")
            )
            fig = px.bar(
                tier,
                x="Membership Tier",
                y="Customers",
                text="Customers",
                color="Membership Tier",
                color_discrete_sequence=px.colors.qualitative.Pastel,
            )
            fig.update_layout(height=330, showlegend=False)
            st.plotly_chart(fig, use_container_width=True)

    with c4:
        section_heading("Frequency vs Monetary")
        if {"frequency", "monetary"}.issubset(filtered.columns):
            fig = px.scatter(
                filtered,
                x="frequency",
                y="monetary",
                color="rfm_segment" if "rfm_segment" in filtered.columns else None,
                hover_data=["customer_id", "full_name"],
                opacity=0.55,
                labels={
                    "frequency": "Purchase Frequency",
                    "monetary": "Monetary Value (Rp)",
                },
            )
            fig.update_layout(height=330)
            st.plotly_chart(fig, use_container_width=True)

    section_heading("Customer Value Summary")
    value_cols = [
        "customer_id", "full_name", "membership_tier",
        "rfm_segment", "frequency", "monetary",
        "clv_segment", "historical_clv"
    ]
    value_cols = [c for c in value_cols if c in filtered.columns]
    st.dataframe(
        filtered[value_cols].sort_values(
            "historical_clv", ascending=False
        ).head(100) if "historical_clv" in value_cols
        else filtered[value_cols].head(100),
        use_container_width=True,
        hide_index=True,
    )


# ============================================================
# 11. PAGE: CHURN ANALYTICS
# ============================================================

elif page == "Churn Analytics":

    section_heading(
        "Churn Analytics",
        "Pemantauan distribusi risiko churn dan prioritas pelanggan."
    )

    if "churn_risk" in filtered.columns:
        churn_counts = (
            filtered["churn_risk"]
            .fillna("Unknown")
            .value_counts()
            .rename_axis("Churn Risk")
            .reset_index(name="Customers")
        )

        c1, c2 = st.columns([1, 1.2])

        with c1:
            section_heading("Churn Risk Distribution")
            fig = px.pie(
                churn_counts,
                names="Churn Risk",
                values="Customers",
                hole=0.55,
                color_discrete_sequence=px.colors.qualitative.Safe,
            )
            fig.update_layout(height=360)
            st.plotly_chart(fig, use_container_width=True)

        with c2:
            section_heading("Average Churn Score by Risk")
            if "churn_score" in filtered.columns:
                churn_score = (
                    filtered.groupby("churn_risk", dropna=False)["churn_score"]
                    .mean()
                    .reset_index()
                )
                fig = px.bar(
                    churn_score,
                    x="churn_risk",
                    y="churn_score",
                    text_auto=".1f",
                    color="churn_risk",
                    labels={
                        "churn_risk": "Churn Risk",
                        "churn_score": "Average Churn Score",
                    },
                    color_discrete_sequence=px.colors.qualitative.Pastel,
                )
                fig.update_layout(height=360, showlegend=False)
                st.plotly_chart(fig, use_container_width=True)

    section_heading("High Risk Customers")
    if "churn_risk" in filtered.columns:
        high_risk_df = filtered[
            filtered["churn_risk"].astype(str).str.lower() == "high"
        ].copy()
        sort_cols = [
            c for c in ["churn_score", "historical_clv"]
            if c in high_risk_df.columns
        ]
        if sort_cols:
            high_risk_df = high_risk_df.sort_values(
                sort_cols, ascending=False
            )

        churn_cols = [
            "customer_id", "full_name", "membership_tier",
            "lifecycle_stage", "churn_risk", "churn_score",
            "historical_clv", "clv_segment", "final_recommended_action"
        ]
        churn_cols = [c for c in churn_cols if c in high_risk_df.columns]
        st.metric("High Risk Customers", format_number(len(high_risk_df)))
        st.dataframe(
            high_risk_df[churn_cols].head(500),
            use_container_width=True,
            hide_index=True,
        )
        st.download_button(
            "Download High Risk Customers CSV",
            high_risk_df[churn_cols].to_csv(index=False).encode("utf-8-sig"),
            file_name="high_risk_customers.csv",
            mime="text/csv",
        )


# ============================================================
# 12. PAGE: RENEWAL ANALYTICS
# ============================================================

elif page == "Renewal Analytics":

    section_heading(
        "Renewal Analytics",
        "Peluang renewal, nilai ekonomi yang diharapkan, dan pelanggan yang memenuhi aturan reminder."
    )

    if "final_recommended_action" in filtered.columns:
        renewal_df = filtered[
            filtered["final_recommended_action"] == "Renewal Reminder"
        ].copy()
    else:
        renewal_df = filtered.iloc[0:0].copy()

    r1, r2, r3, r4 = st.columns(4)
    r1.metric("Final Renewal Reminder", format_number(len(renewal_df)))
    r2.metric("Average Probability", f"{safe_mean(renewal_df, 'p_return') * 100:.2f}%")
    r3.metric(
        "Expected Revenue",
        format_rupiah(safe_sum(renewal_df, "expected_revenue_rp"))
    )
    r4.metric(
        "Expected Value",
        format_rupiah(safe_sum(renewal_df, "expected_value_rp"))
    )

    c1, c2 = st.columns(2)

    with c1:
        section_heading("Renewal Probability Distribution")
        if "p_return" in renewal_df.columns and not renewal_df.empty:
            probability = renewal_df["p_return"].dropna() * 100
            fig = px.histogram(
                x=probability,
                nbins=12,
                labels={"x": "Renewal Probability (%)", "y": "Customers"},
                color_discrete_sequence=["#4776A8"],
            )
            fig.update_layout(height=330)
            st.plotly_chart(fig, use_container_width=True)
        else:
            empty_chart_message()

    with c2:
        section_heading("Renewal Reminder by Segment")
        if "renewal_segment" in renewal_df.columns and not renewal_df.empty:
            segment = (
                renewal_df["renewal_segment"]
                .fillna("Unknown")
                .value_counts()
                .rename_axis("Segment")
                .reset_index(name="Customers")
            )
            fig = px.bar(
                segment,
                x="Segment",
                y="Customers",
                text="Customers",
                color="Segment",
                color_discrete_sequence=px.colors.qualitative.Safe,
            )
            fig.update_layout(height=330, showlegend=False)
            st.plotly_chart(fig, use_container_width=True)
        else:
            empty_chart_message()

    section_heading("Eligible Renewal Customers")
    renewal_cols = [
        "customer_id", "full_name", "renewal_segment",
        "elapsed", "days_left", "p_return",
        "expected_revenue_rp", "expected_value_rp",
        "selected_channel", "execution_status"
    ]
    renewal_cols = [c for c in renewal_cols if c in renewal_df.columns]
    st.dataframe(
        renewal_df[renewal_cols].sort_values(
            "expected_value_rp", ascending=False
        ) if "expected_value_rp" in renewal_cols
        else renewal_df[renewal_cols],
        use_container_width=True,
        hide_index=True,
    )
    if not renewal_df.empty:
        st.download_button(
            "Download Renewal Customers CSV",
            renewal_df[renewal_cols].to_csv(index=False).encode("utf-8-sig"),
            file_name="renewal_customers.csv",
            mime="text/csv",
        )


# ============================================================
# 13. PAGE: CAMPAIGN INTELLIGENCE
# ============================================================

elif page == "Campaign Intelligence":

    section_heading(
        "Campaign Intelligence",
        "Distribusi tindakan pemasaran, eligibility, dan hambatan komunikasi."
    )

    c1, c2 = st.columns(2)

    with c1:
        section_heading("Recommended Action Distribution")
        action = (
            filtered["final_recommended_action"]
            .fillna("Unknown")
            .value_counts()
            .rename_axis("Action")
            .reset_index(name="Customers")
        )
        fig = px.bar(
            action,
            x="Customers",
            y="Action",
            orientation="h",
            text="Customers",
            color="Customers",
            color_continuous_scale="Blues",
        )
        fig.update_layout(
            height=420,
            coloraxis_showscale=False,
            yaxis={"categoryorder": "total ascending"},
        )
        st.plotly_chart(fig, use_container_width=True)

    with c2:
        section_heading("Execution Status")
        status = (
            filtered["execution_status"]
            .fillna("Unknown")
            .value_counts()
            .rename_axis("Execution Status")
            .reset_index(name="Customers")
        )
        fig = px.pie(
            status,
            names="Execution Status",
            values="Customers",
            hole=0.55,
            color_discrete_sequence=px.colors.qualitative.Safe,
        )
        fig.update_layout(height=420)
        st.plotly_chart(fig, use_container_width=True)

    if "campaign_eligible" in filtered.columns:
        section_heading("Campaign Eligibility")
        eligible = (
            filtered["campaign_eligible"]
            .fillna(False)
            .map({True: "Eligible", False: "Not Eligible"})
            .value_counts()
            .rename_axis("Eligibility")
            .reset_index(name="Customers")
        )
        fig = px.bar(
            eligible,
            x="Eligibility",
            y="Customers",
            text="Customers",
            color="Eligibility",
            color_discrete_sequence=["#4C9F70", "#D58B68"],
        )
        fig.update_layout(height=320, showlegend=False)
        st.plotly_chart(fig, use_container_width=True)

    section_heading("Campaign and Service Action Records")
    campaign_cols = [
        "customer_id", "full_name", "campaign_eligible",
        "eligibility_reason", "open_complaints",
        "final_recommended_action", "execution_status",
        "selected_channel"
    ]
    campaign_cols = [c for c in campaign_cols if c in filtered.columns]
    st.dataframe(
        filtered[campaign_cols],
        use_container_width=True,
        hide_index=True,
    )


# ============================================================
# 14. PAGE: CUSTOMER RECOMMENDATIONS
# ============================================================

elif page == "Customer Recommendations":

    section_heading(
        "Customer Recommendations",
        "Cari pelanggan, periksa rekomendasi tindakan, dan lihat detail profil."
    )

    search = st.text_input(
        "Cari Customer ID atau nama pelanggan",
        placeholder="Contoh: CUST00001 atau nama pelanggan",
    )

    recommendation_options = sorted(
        filtered["final_recommended_action"]
        .dropna().astype(str).unique().tolist()
    )
    selected_action = st.selectbox(
        "Filter recommended action",
        ["All"] + recommendation_options,
    )

    rec_df = filtered.copy()

    if selected_action != "All":
        rec_df = rec_df[
            rec_df["final_recommended_action"] == selected_action
        ]

    if search.strip():
        search_lower = search.strip().lower()
        id_match = rec_df["customer_id"].astype(str).str.lower().str.contains(
            search_lower, na=False
        )
        if "full_name" in rec_df.columns:
            name_match = rec_df["full_name"].astype(str).str.lower().str.contains(
                search_lower, na=False
            )
            rec_df = rec_df[id_match | name_match]
        else:
            rec_df = rec_df[id_match]

    st.metric("Customers matching filters", format_number(len(rec_df)))

    rec_cols = [
        "customer_id", "full_name", "membership_tier",
        "lifecycle_stage", "churn_risk", "historical_clv",
        "clv_segment", "rfm_segment", "p_return",
        "final_recommended_action", "execution_status"
    ]
    rec_cols = [c for c in rec_cols if c in rec_df.columns]

    st.dataframe(
        rec_df[rec_cols],
        use_container_width=True,
        hide_index=True,
        height=440,
    )

    st.download_button(
        "Download filtered customer data CSV",
        rec_df.to_csv(index=False).encode("utf-8-sig"),
        file_name="customer_recommendations_filtered.csv",
        mime="text/csv",
    )

    st.markdown("---")
    section_heading("Customer Detail")

    if not rec_df.empty:
        customer_ids = rec_df["customer_id"].dropna().astype(str).tolist()
        selected_customer = st.selectbox(
            "Pilih Customer ID",
            customer_ids,
        )

        detail = rec_df[
            rec_df["customer_id"].astype(str) == selected_customer
        ].iloc[0]

        d1, d2, d3 = st.columns(3)
        d1.metric("Customer ID", str(detail.get("customer_id", "-")))
        d2.metric("Churn Risk", str(detail.get("churn_risk", "-")))
        d3.metric(
            "Recommended Action",
            str(detail.get("final_recommended_action", "-"))
        )

        detail_cols = [
            "full_name", "membership_tier", "lifecycle_stage",
            "membership_status", "churn_score", "historical_clv",
            "clv_segment", "rfm_segment", "rfm_score",
            "last_purchase_date", "days_since_purchase",
            "campaign_eligible", "eligibility_reason",
            "open_complaints", "p_return", "expected_revenue_rp",
            "expected_value_rp", "selected_channel",
            "execution_status",
        ]

        detail_rows = []
        for col in detail_cols:
            if col in rec_df.columns:
                value = detail.get(col)
                if pd.isna(value):
                    value = "-"
                elif col in ["historical_clv", "expected_revenue_rp", "expected_value_rp"]:
                    value = format_rupiah(value)
                elif col == "p_return":
                    value = f"{float(value) * 100:.2f}%"
                detail_rows.append({
                    "Field": col.replace("_", " ").title(),
                    "Value": str(value),
                })

        st.dataframe(
            pd.DataFrame(detail_rows),
            use_container_width=True,
            hide_index=True,
        )
    else:
        st.info("Tidak ada pelanggan yang cocok dengan pencarian.")


# ============================================================
# 15. FOOTER
# ============================================================

st.markdown("---")
st.caption(
    "Customer & Revenue Intelligence Dashboard | "
    "Source: DuckDB dashboard.customer_recommendations | "
    "Built with Streamlit and Plotly"
)
