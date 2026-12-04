import duckdb
import streamlit as st
import plotly.express as px
import pandas as pd
from pathlib import Path

st.set_page_config(page_title='Business Rules Analysis', layout='wide')
DB = Path(__file__).resolve().parents[2] / 'dataaa4' / 'hasil.duckdb'
st.title('Business Rules Intelligence')
st.caption('Pembuktian statistik • Customer Lifecycle & Renewal • Snapshot 29 Juni 2026')
path = st.sidebar.text_input('Database DuckDB', str(DB))
if st.sidebar.button('Refresh statistik'):
    st.cache_data.clear()

@st.cache_data(show_spinner='Menghitung statistik dari database...')
def load(path, modified):
    with duckdb.connect(path, read_only=True) as con:
        new = con.execute('''WITH x AS (SELECT date_diff('day', registration_date, DATE '2026-06-29') age FROM customer_lifecycle WHERE registration_date BETWEEN DATE '2026-06-29'-30 AND DATE '2026-06-29') SELECT count(*) n, sum(age) total, avg(age) mean FROM x''').fetchdf()
        rec = con.execute('''SELECT count(days_since_purchase) n, sum(days_since_purchase) total, avg(days_since_purchase) mean, median(days_since_purchase) median FROM customer_lifecycle''').fetchdf()
        periods = con.execute('''WITH m AS (SELECT c.customer_id, count(t.transaction_id) FILTER (WHERE t.transaction_date >= DATE '2026-06-29'-60) f60, count(t.transaction_id) FILTER (WHERE t.transaction_date >= DATE '2026-06-29'-90) f90, coalesce(sum(t.final_amount) FILTER (WHERE t.transaction_date >= DATE '2026-06-29'-90),0) s90 FROM crm_customers c LEFT JOIN transactions t ON c.customer_id=t.customer_id AND lower(t.status) IN ('completed','success','paid') AND t.transaction_date <= DATE '2026-06-29' GROUP BY c.customer_id) SELECT count(*) n, sum(f60) total60, avg(f60) mean60, count(*) FILTER (WHERE f90>0) buyers90, sum(f90) total90, avg(f90) FILTER (WHERE f90>0) mean90, sum(s90) spend90, avg(s90) FILTER (WHERE f90>0) mean_spend90 FROM m''').fetchdf()
        returns = con.execute('''WITH d AS (SELECT DISTINCT customer_id, cast(transaction_date AS DATE) d FROM transactions WHERE lower(status) IN ('completed','success','paid') AND transaction_date <= DATE '2026-06-29'), c AS (SELECT d, lead(d) OVER(PARTITION BY customer_id ORDER BY d) nxt FROM d), h AS (SELECT unnest([15,20,25,30,34,40,45,50,60,70,75,80,90,100,109,120,135,150,180,270]) hari) SELECT hari, count(*) siklus, count(*) FILTER (WHERE nxt-d <= hari+30) kembali, 100.0*count(*) FILTER (WHERE nxt-d <= hari+30)/count(*) probabilitas FROM c CROSS JOIN h WHERE DATE '2026-06-29'-d >= hari+30 AND (nxt IS NULL OR nxt-d>hari) GROUP BY hari ORDER BY hari''').fetchdf()
        counts = con.execute('SELECT lifecycle_stage AS segmen, count(*) AS pelanggan FROM customer_lifecycle GROUP BY 1 ORDER BY 2 DESC').fetchdf()
        params = con.execute('SELECT * FROM renewal.parameters').fetchdf()
        examples = con.execute('''SELECT customer_id, registration_date, date_diff('day', registration_date, DATE '2026-06-29') AS usia_hari FROM customer_lifecycle WHERE registration_date BETWEEN DATE '2026-06-29'-30 AND DATE '2026-06-29' ORDER BY customer_id LIMIT 20''').fetchdf()
        renewal = con.execute('''SELECT count(*) FILTER (WHERE renewal_action='RENEWAL_REMINDER') kandidat, count(*) FILTER (WHERE final_recommended_action='Renewal Reminder') final FROM dashboard.customer_recommendations''').fetchdf()
    return new, rec, periods, returns, counts, params, examples, renewal

try:
    new, rec, periods, returns, counts, params, examples, renewal = load(path, Path(path).stat().st_mtime)
except Exception as e:
    st.error(f'Gagal membaca database: {e}')
    st.stop()

def fmt(x, digits=0):
    return f'{float(x):,.{digits}f}'.replace(',', '_').replace('.', ',').replace('_', '.')

n,r,p,q = new.iloc[0],rec.iloc[0],periods.iloc[0],params.iloc[0]
a,b,c=st.columns(3)
a.metric('Pelanggan',fmt(counts.pelanggan.sum()))
b.metric('Mean recency',fmt(r['mean'],2)+' hari')
c.metric('Minimum EV renewal','Rp'+fmt(q.min_ev_rp,2))

st.subheader('Asal-usul angka Business Rules')
st.caption('Angka statistik dihitung ulang dari database; ambang aktif adalah kebijakan yang disepakati pada snapshot ini.')
rule=st.selectbox('Pilih aturan',['New','Active','Loyal','At Risk','Dormant','Churned','Reactivated','Other','Renewal Reminder'])

def calculation(label,total,denom,mean,threshold,unit=''):
    st.markdown('**'+label+'**')
    a,b,c=st.columns(3)
    a.metric('Pembilang',fmt(total,2) if unit=='Rp' else fmt(total))
    b.metric('Penyebut',fmt(denom))
    c.metric('Rata-rata',unit+fmt(mean,2))
    st.latex(r'\mathrm{Mean}=\frac{\mathrm{Total}}{\mathrm{Jumlah\ pelanggan}}')
    st.write(f'{unit}{fmt(total,2) if unit=="Rp" else fmt(total)} ÷ {fmt(denom)} = {unit}{fmt(mean,2)}')
    st.success('Ambang aturan yang diterapkan: '+threshold)

if rule=='New':
    calculation('Usia registrasi dalam kelompok registrasi 30 hari',n.total,n.n,n['mean'],'15 hari')
    st.write('Mean dibulatkan ke bilangan terdekat. Jendela awal 30 hari adalah pilihan kebijakan, bukan hasil optimasi.')
    st.write('Syarat: registrasi maksimal 15 hari dan minimal satu transaksi.')
    with st.expander('Contoh data aktual (20 baris; bukan seluruh sampel)'):
        st.dataframe(examples,hide_index=True)
elif rule=='Active':
    calculation('Frekuensi 60 hari, seluruh pelanggan',p.total60,p.n,p.mean60,'minimal 3 transaksi')
    st.write('Mean dibulatkan ke atas. Sisa membership >10 hari adalah kebijakan tambahan.')
elif rule=='Loyal':
    calculation('Frekuensi 90 hari, pelanggan yang membeli',p.total90,p.buyers90,p.mean90,'minimal 6 transaksi')
    calculation('Belanja 90 hari, pelanggan yang membeli',p.spend90,p.buyers90,p.mean_spend90,'minimal Rp2.716.500','Rp')
    st.write('Frekuensi dibulatkan ke atas, belanja ke rupiah terdekat. Sisa membership >10 hari.')
elif rule in ['At Risk','Dormant','Churned']:
    day=30 if rule=='At Risk' else 60 if rule=='Dormant' else 109
    row=returns.loc[returns.hari==day].iloc[0]
    st.latex(r'P(\mathrm{return})=\frac{\mathrm{Siklus\ kembali}}{\mathrm{Siklus\ layak}}\times100\%')
    st.write(f'{fmt(row.kembali)} ÷ {fmt(row.siklus)} × 100% = {fmt(row.probabilitas,2)}% pada hari ke-{day}')
    if rule!='At Risk':
        calculation('Recency seluruh pelanggan dengan transaksi',r.total,r.n,r['mean'],'batas 109 hari')
    st.write({'At Risk':'31–60 hari, jika tidak memenuhi segmen yang diprioritaskan. Batas 31 hari dipilih karena peluang return hari ke-30 di bawah 50%.','Dormant':'61–109 hari. Batas bawah mengikuti masa berlaku membership 60 hari; batas atas mengikuti mean recency.','Churned':'Lebih dari 109 hari. Batas mengikuti mean recency yang dibulatkan dan rendahnya peluang return.'}[rule])
    st.caption('Probabilitas historis per siklus dalam 30 hari berikutnya, bukan prediksi individual atau bukti ambang optimal.')
elif rule=='Reactivated':
    st.write('Jeda transaksi >109 hari mengikuti definisi Churned. Status reaktivasi kurang dari 30 hari merupakan kebijakan bisnis.')
elif rule=='Other':
    st.write('Pelanggan yang tidak memenuhi kondisi segmen lain. Tidak memiliki ambang statistik tersendiri.')
else:
    st.latex(r'P=\frac{\mathrm{Returns\ by\ expiry}}{\mathrm{Cycles}}')
    st.write(f'{fmt(q.returns_by_expiry)} ÷ {fmt(q.cycles)} = {fmt(q.p_return*100,2)}%')
    st.latex(r'\mathrm{MinEV}=\mathrm{MeanRevenuePerCycle}\times\mathrm{Weight}')
    st.write(f'Rp{fmt(q.mean_revenue_per_cycle,2)} × {fmt(q.business_weight,2)} = Rp{fmt(q.min_ev_rp,2)}')
    st.write(f'Minimum probability {fmt(q.min_p*100)}%, bobot {fmt(q.business_weight*100)}%, insentif Rp{fmt(q.incentive_rp)} merupakan parameter kebijakan.')
    st.write(f'Kandidat: {fmt(renewal.iloc[0].kandidat)}; rekomendasi final: {fmt(renewal.iloc[0]["final"])}.')
    st.caption('Expected value bukan keuntungan bersih atau dampak kausal campaign.')
if rule in counts.segmen.values:
    st.metric('Jumlah pelanggan setelah penerapan aturan',fmt(counts.loc[counts.segmen==rule,'pelanggan'].iloc[0]))

st.divider()
st.subheader('Probabilitas transaksi kembali dalam 30 hari berikutnya')
fig=px.line(returns,x='hari',y='probabilitas',markers=True,labels={'hari':'Hari tidak bertransaksi','probabilitas':'Probabilitas (%)'},hover_data=['siklus','kembali'])
st.plotly_chart(fig,use_container_width=True)
st.dataframe(returns,hide_index=True,use_container_width=True)
st.download_button('Unduh bukti probabilitas (CSV)',returns.to_csv(index=False).encode('utf-8-sig'),'bukti_probabilitas.csv','text/csv')
st.subheader('Hasil segmentasi aktual')
st.plotly_chart(px.bar(counts,x='pelanggan',y='segmen',orientation='h',text='pelanggan'),use_container_width=True)
st.dataframe(counts,hide_index=True,use_container_width=True)
with st.expander('Tabel statistik sumber'):
    for label, frame in [('Registrasi',new),('Recency',rec),('Frekuensi dan belanja',periods),('Parameter renewal',params)]:
        st.write(label)
        st.dataframe(frame,hide_index=True)
st.caption('Mode read-only. Data dan aturan SQL tidak diubah. Ambang kebijakan yang ditampilkan perlu disesuaikan jika SQL berubah.')
