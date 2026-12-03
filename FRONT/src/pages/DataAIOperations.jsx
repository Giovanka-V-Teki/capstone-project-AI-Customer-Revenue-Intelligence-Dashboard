import { useMemo, useState } from 'react'
import {
  Database, Activity, BrainCircuit, ShieldCheck, AlertTriangle,
  CheckCircle2, Clock3, Search, Download, Info, X
} from 'lucide-react'
import LocalizedContent from '../i18n/LocalizedContent'

const unavailable = 'Data Not Available'
const modelRuns = [
  {name:'Churn Prediction Model',version:unavailable,status:unavailable,date:unavailable,detail:'Model registry details are unavailable until the backend is connected.'},
  {name:'Renewal Decision Engine',version:unavailable,status:unavailable,date:unavailable,detail:'Decision output and reason codes are unavailable until the backend is connected.'},
  {name:'Customer Segmentation',version:unavailable,status:unavailable,date:unavailable,detail:'Lifecycle, churn risk, RFM and CLV outputs are unavailable until the backend is connected.'},
]
const pipeline = [
  {name:'Source tables',desc:'Customer, transaction, membership and consent data',status:unavailable,time:'Input layer'},
  {name:'Feature preparation',desc:'Customer profile, RFM, CLV and churn features',status:unavailable,time:'Preparation'},
  {name:'Churn scoring',desc:'Generate churn probability and risk classification',status:unavailable,time:'Model layer'},
  {name:'Renewal decision rules',desc:'Evaluate eligibility, reminder timing and expected value',status:unavailable,time:'Decision layer'},
  {name:'Action output',desc:'Customer action, priority and reason code',status:unavailable,time:'Output layer'},
]
const parameters = [
  ['as_of_date',unavailable,'Tanggal acuan kalkulasi'],
  ['valid_days',unavailable,'Masa valid membership yang digunakan dalam rule'],
  ['min_p',unavailable,'Ambang minimum probabilitas return'],
  ['business_weight',unavailable,'Bobot pertimbangan bisnis'],
  ['trigger_day',unavailable,'Hari pemicu reminder'],
  ['p_return',unavailable,'Peluang return hasil perhitungan data'],
  ['cycles',unavailable,'Jumlah siklus observasi'],
  ['returns_by_expiry',unavailable,'Jumlah return berdasarkan periode observasi'],
]
const qualityChecks = [
  {name:'Total renewal decisions',value:unavailable,note:'Jumlah keputusan yang dihasilkan',state:unavailable},
  {name:'Win-back not eligible',value:unavailable,note:'Aksi win-back yang tidak memenuhi syarat',state:unavailable},
  {name:'Open complaints',value:unavailable,note:'Pelanggan dengan keluhan terbuka',state:unavailable},
  {name:'Eligible action records',value:unavailable,note:'Retention, Win-back dan Renewal Reminder eligible',state:unavailable},
]
function Status({value}) {
  const good = ['Ready','Configured','Recorded'].includes(value)
  const warn = ['Review','Needs review'].includes(value)
  return <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${good?'bg-[#E8F5EF] text-[#16805D]':warn?'bg-[#FFF3E8] text-[#B45309]':'bg-slate-100 text-slate-600'}`}>{good?<CheckCircle2 size={12}/>:warn?<AlertTriangle size={12}/>:<Clock3 size={12}/>} {value}</span>
}
function Metric({icon:Icon,label,value,language}) {
  const note = language === 'Bahasa Indonesia' ? 'Menunggu integrasi data aktual.' : 'Awaiting actual data integration.'
  return <div className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</span><Icon size={19} className="text-[#0868B2]"/></div><div className="mt-4 text-2xl font-semibold text-[#011D3F]">{value}</div><p className="mt-2 text-xs text-[#8290A1]">{note}</p></div>
}

export default function DataAIOperations({language='English'}) {
  const isID = language === 'Bahasa Indonesia'
  const [tab,setTab]=useState('Overview')
  const [query,setQuery]=useState('')
  const [selected,setSelected]=useState(null)
  const [showNotice,setShowNotice]=useState(true)
  const filteredRuns=useMemo(()=>modelRuns.filter(r=>`${r.name} ${r.version} ${r.status}`.toLowerCase().includes(query.toLowerCase())),[query])

  const exportAudit=()=>{
    const rows=[['check','value','description','status'],...qualityChecks.map(x=>[x.name,x.value,x.note,x.state])]
    const csv=rows.map(row=>row.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}))
    const a=document.createElement('a');a.href=url;a.download='data-ai-operations-audit.csv';a.click();URL.revokeObjectURL(url)
  }

  return <LocalizedContent language={language}><div className="space-y-7">
    <header><p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">CUSTOMER & REVENUE INTELLIGENCE</p><h1 className="text-3xl font-semibold text-[#011D3F]">Data & AI Operations</h1><p className="mt-2 text-sm text-[#5A6B80]">Monitor data readiness, model outputs, renewal rules and operational data quality.</p></header>

    {showNotice&&<div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4"><Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]"/><div className="flex-1"><p className="text-sm font-semibold text-[#011D3F]">Operational monitoring preview</p><p className="mt-1 text-xs leading-5 text-[#52677F]">{isID ? 'File DuckDB dan koneksi backend tidak tersedia di workspace frontend ini. Jumlah, parameter rule, status model, dan kesehatan pipeline ditandai Data Not Available; halaman ini tidak menjalankan query, training, atau job.' : 'The DuckDB file and backend connection are unavailable in this frontend workspace. Counts, rule parameters, model status and pipeline health are marked Data Not Available; this page does not execute queries, training or jobs.'}</p></div><button onClick={()=>setShowNotice(false)}><X size={17}/></button></div>}

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Database} label="CUSTOMER DECISIONS" value={unavailable} language={language}/>
      <Metric icon={BrainCircuit} label="LIFECYCLE SEGMENTS" value={unavailable} language={language}/>
      <Metric icon={ShieldCheck} label="DATA QUALITY FLAGS" value={unavailable} language={language}/>
      <Metric icon={Activity} label="RENEWAL RULE STATUS" value={unavailable} language={language}/>
    </div>

    <div className="flex flex-wrap gap-2 border-b border-[#DCE3EC]">
      {['Overview','Pipeline','Model Monitoring','Renewal Parameters','Data Quality'].map(t=><button key={t} onClick={()=>setTab(t)} className={`border-b-2 px-4 py-3 text-sm font-semibold ${tab===t?'border-[#0868B2] text-[#0868B2]':'border-transparent text-[#5A6B80] hover:text-[#011D3F]'}`}>{t}</button>)}
    </div>

    {tab==='Overview'&&<div className="space-y-5">
      <section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-[#011D3F]">Operational workflow</h2><p className="mt-1 text-xs text-[#8290A1]">Logical flow of the current customer intelligence process</p></div><Status value={unavailable}/></div><div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-5">{pipeline.map((p,i)=><div key={p.name} className="relative rounded-lg border border-[#E3E8EF] bg-[#FAFBFD] p-4"><div className="mb-3 flex items-center justify-between"><span className="flex size-7 items-center justify-center rounded-full bg-[#E7F0F8] text-xs font-bold text-[#0868B2]">{i+1}</span><Status value={p.status}/></div><p className="text-sm font-semibold text-[#011D3F]">{p.name}</p><p className="mt-2 text-xs leading-5 text-[#687A90]">{p.desc}</p><p className="mt-3 text-[10px] font-semibold uppercase tracking-wider text-[#8290A1]">{p.time}</p></div>)}</div></section>
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><h2 className="font-semibold text-[#011D3F]">Model registry</h2><p className="mt-1 text-xs text-[#8290A1]">Models and decision components tracked in this project</p><div className="mt-4 space-y-3">{modelRuns.map(m=><button key={m.name} onClick={()=>setSelected(m)} className="flex w-full items-center justify-between gap-3 border-b border-[#E3E8EF] pb-3 text-left last:border-0"><div><p className="text-sm font-semibold text-[#173D68]">{m.name}</p><p className="mt-1 text-xs text-[#8290A1]">{m.version}</p></div><Status value={m.status}/></button>)}</div></section>
        <section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><h2 className="font-semibold text-[#011D3F]">Key operational checks</h2><div className="mt-4 space-y-4">{[['Database file','hasil.duckdb',unavailable],['Decision output',unavailable,unavailable],['Open complaint handling',unavailable,unavailable],['Win-back eligibility',unavailable,unavailable]].map(([a,b,c])=><div key={a} className="flex items-center justify-between gap-3"><div><p className="text-sm font-medium text-[#173D68]">{a}</p><p className="mt-1 text-xs text-[#8290A1]">{b}</p></div><Status value={c}/></div>)}</div></section>
      </div>
    </div>}

    {tab==='Pipeline'&&<section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><h2 className="font-semibold text-[#011D3F]">Data processing pipeline</h2><p className="mt-1 text-xs text-[#8290A1]">Review each conceptual stage of the current analysis workflow.</p><div className="mt-5 space-y-3">{pipeline.map((p,i)=><div key={p.name} className="flex flex-wrap items-center gap-4 rounded-lg border border-[#E3E8EF] p-4"><div className="flex size-9 items-center justify-center rounded-lg bg-[#E7F0F8] font-bold text-[#0868B2]">{i+1}</div><div className="min-w-[220px] flex-1"><p className="text-sm font-semibold text-[#011D3F]">{p.name}</p><p className="mt-1 text-xs text-[#8290A1]">{p.desc}</p></div><Status value={p.status}/></div>)}</div></section>}

    {tab==='Model Monitoring'&&<section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-[#011D3F]">Model & rules registry</h2><p className="mt-1 text-xs text-[#8290A1]">Search registered model and decision components.</p></div><div className="relative"><Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#8290A1]"/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search model..." className="rounded-md border border-[#DCE3EC] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#0868B2]"/></div></div><div className="mt-5 space-y-3">{filteredRuns.map(m=><div key={m.name} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#E3E8EF] p-4"><div><p className="font-semibold text-[#011D3F]">{m.name}</p><p className="mt-1 text-xs text-[#8290A1]">{m.version} · Last reference: {m.date}</p></div><div className="flex items-center gap-3"><Status value={m.status}/><button onClick={()=>setSelected(m)} className="text-xs font-semibold text-[#0868B2] hover:underline">Details</button></div></div>)}{!filteredRuns.length&&<p className="p-8 text-center text-sm text-[#8290A1]">No model found.</p>}</div></section>}

    {tab==='Renewal Parameters'&&<section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white"><div className="border-b border-[#E3E8EF] p-5"><h2 className="font-semibold text-[#011D3F]">Renewal rule parameters</h2><p className="mt-1 text-xs text-[#8290A1]">{isID ? 'Nilai parameter harus diverifikasi dengan konfigurasi backend sebelum ditampilkan.' : 'Parameter values require verification against the backend configuration before display.'}</p></div><div className="overflow-x-auto"><table className="w-full text-sm"><thead className="bg-[#F8FAFC] text-left text-[10px] tracking-wider text-[#5A6B80]"><tr><th className="p-4">PARAMETER</th><th className="p-4">VALUE</th><th className="p-4">DESCRIPTION</th></tr></thead><tbody>{parameters.map(([k,v,d])=><tr key={k} className="border-t border-[#E3E8EF]"><td className="p-4 font-semibold text-[#173D68]">{k}</td><td className="p-4 font-semibold text-[#011D3F]">{v}</td><td className="p-4 text-[#687A90]">{d}</td></tr>)}</tbody></table></div><div className="p-5 text-xs leading-5 text-[#8290A1]">{isID ? 'Nilai belum tersedia sampai terverifikasi. Pengeditan atau penghitungan ulang harus tetap dilakukan melalui konfigurasi rule backend.' : 'Displayed values are unavailable until verified. Editing or recalculation must remain in the backend rule configuration.'}</div></section>}

    {tab==='Data Quality'&&<section className="overflow-hidden rounded-lg border border-[#E3E8EF] bg-white"><div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E3E8EF] p-5"><div><h2 className="font-semibold text-[#011D3F]">Data quality & decision audit</h2><p className="mt-1 text-xs text-[#8290A1]">{isID ? 'Angka audit belum tersedia sampai backend DuckDB tersambung.' : 'Audit figures are unavailable until the DuckDB backend is connected.'}</p></div><button onClick={exportAudit} className="inline-flex items-center gap-2 rounded-md bg-[#011D3F] px-3 py-2 text-xs font-semibold text-white"><Download size={14}/> Export audit CSV</button></div><div className="grid grid-cols-1 gap-4 p-5 sm:grid-cols-2">{qualityChecks.map(q=><div key={q.name} className="rounded-lg border border-[#E3E8EF] p-4"><div className="flex items-start justify-between gap-3"><p className="text-xs font-bold tracking-wider text-[#5A6B80]">{q.name.toUpperCase()}</p><Status value={q.state}/></div><p className="mt-3 text-2xl font-semibold text-[#011D3F]">{q.value}</p><p className="mt-1 text-xs text-[#8290A1]">{q.note}</p></div>)}</div><div className="mx-5 mb-5 rounded-lg border border-[#F2D6B5] bg-[#FFF8EF] p-4 text-xs leading-5 text-[#87521A]">{isID ? 'Keluhan terbuka dan record win-back yang tidak eligible harus divalidasi dan dikecualikan dari tindakan komunikasi saat sumber datanya terhubung.' : 'Open complaints and ineligible win-back records must be validated and excluded from communication actions when their data source is connected.'}</div></section>}

    {selected&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-[#011D3F]/40 p-4" onClick={()=>setSelected(null)}><div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl" onClick={e=>e.stopPropagation()}><div className="flex justify-between"><div><p className="text-xs font-bold tracking-widest text-[#0868B2]">COMPONENT DETAILS</p><h2 className="mt-2 text-xl font-semibold text-[#011D3F]">{selected.name}</h2></div><button onClick={()=>setSelected(null)} className="rounded p-2 hover:bg-slate-100"><X size={18}/></button></div><p className="mt-4 text-sm leading-6 text-[#5A6B80]">{selected.detail}</p><div className="mt-5 flex items-center justify-between border-t border-[#E3E8EF] pt-4 text-xs"><span className="text-[#8290A1]">{selected.version}</span><Status value={selected.status}/></div></div></div>}
  </div></LocalizedContent>
}
