import { useMemo, useState } from 'react'
import { Calculator, Users, TrendingUp, Wallet, Percent, RotateCcw, Info, Download } from 'lucide-react'
import LocalizedContent from '../i18n/LocalizedContent'

const money = value => new Intl.NumberFormat('id-ID',{style:'currency',currency:'IDR',maximumFractionDigits:0}).format(Number.isFinite(value)?value:0)
const number = value => new Intl.NumberFormat('id-ID').format(value)
const clamp = (v,min,max)=>Math.min(max,Math.max(min,v))

function Metric({icon:Icon,label,value,note}) {
  return <div className="rounded-lg border border-[#E3E8EF] bg-white p-5 shadow-sm"><div className="flex items-center justify-between"><span className="text-xs font-semibold tracking-wider text-[#5A6B80]">{label}</span><Icon size={19} className="text-[#0868B2]"/></div><div className="mt-4 text-2xl font-semibold text-[#011D3F]">{value}</div><p className="mt-2 text-xs text-[#8290A1]">{note}</p></div>
}
function Field({label,children,hint}) {
  return <label className="block"><span className="mb-2 block text-[10px] font-bold tracking-wider text-[#5A6B80]">{label}</span>{children}{hint&&<span className="mt-1 block text-xs text-[#8290A1]">{hint}</span>}</label>
}
const input='w-full rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm outline-none focus:border-[#0868B2]'

export default function RevenueSimulator({language='English'}) {
  const [customers,setCustomers]=useState(1000)
  const [baseline,setBaseline]=useState(44.31)
  const [scenario,setScenario]=useState(48)
  const [revenuePerReturn,setRevenuePerReturn]=useState(468447)
  const [incentive,setIncentive]=useState(0)
  const [contactCost,setContactCost]=useState(0)
  const [businessWeight,setBusinessWeight]=useState(0.8)

  const result=useMemo(()=>{
    const baseReturns=customers*baseline/100
    const scenarioReturns=customers*scenario/100
    const baseRevenue=baseReturns*revenuePerReturn
    const scenarioRevenue=scenarioReturns*revenuePerReturn
    const upliftReturns=scenarioReturns-baseReturns
    const upliftRevenue=scenarioRevenue-baseRevenue
    const totalIncentive=scenarioReturns*incentive
    const totalContactCost=customers*contactCost
    const netScenario=scenarioRevenue-totalIncentive-totalContactCost
    const netBaseline=baseRevenue
    const incrementalNet=netScenario-netBaseline
    const weightedValue=incrementalNet*businessWeight
    return {baseReturns,scenarioReturns,baseRevenue,scenarioRevenue,upliftReturns,upliftRevenue,totalIncentive,totalContactCost,netScenario,incrementalNet,weightedValue}
  },[customers,baseline,scenario,revenuePerReturn,incentive,contactCost,businessWeight])

  const reset=()=>{setCustomers(1000);setBaseline(44.31);setScenario(48);setRevenuePerReturn(468447);setIncentive(0);setContactCost(0);setBusinessWeight(.8)}
  const exportCsv=()=>{
    const rows=[['parameter','value'],['target_customers',customers],['baseline_return_probability_percent',baseline],['scenario_return_probability_percent',scenario],['revenue_per_return_rp',revenuePerReturn],['incentive_per_return_rp',incentive],['contact_cost_per_target_rp',contactCost],['business_weight',businessWeight],['baseline_expected_returns',result.baseReturns],['scenario_expected_returns',result.scenarioReturns],['baseline_expected_revenue_rp',result.baseRevenue],['scenario_expected_revenue_rp',result.scenarioRevenue],['incremental_gross_revenue_rp',result.upliftRevenue],['total_incentive_cost_rp',result.totalIncentive],['total_contact_cost_rp',result.totalContactCost],['incremental_net_value_rp',result.incrementalNet],['weighted_incremental_value_rp',result.weightedValue]]
    const csv=rows.map(r=>r.map(v=>`"${String(v).replaceAll('"','""')}"`).join(',')).join('\n')
    const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));const a=document.createElement('a');a.href=url;a.download='revenue-simulation.csv';a.click();URL.revokeObjectURL(url)
  }

  return <LocalizedContent language={language}><div className="space-y-7">
    <header className="flex flex-wrap items-end justify-between gap-4"><div><p className="mb-2 text-xs font-bold tracking-widest text-[#0868B2]">CUSTOMER & REVENUE INTELLIGENCE</p><h1 className="text-3xl font-semibold text-[#011D3F]">Revenue Simulator</h1><p className="mt-2 text-sm text-[#5A6B80]">Simulate renewal outcomes, expected revenue and campaign costs using adjustable assumptions.</p></div><button onClick={reset} className="inline-flex items-center gap-2 rounded-md border border-[#DCE3EC] bg-white px-3 py-2.5 text-sm font-semibold text-[#173D68]"><RotateCcw size={15}/> Reset assumptions</button></header>

    <div className="flex gap-3 rounded-lg border border-[#C7D8E8] bg-[#EDF4FA] p-4"><Info size={19} className="mt-0.5 shrink-0 text-[#0868B2]"/><div><p className="text-sm font-semibold text-[#011D3F]">Scenario simulation — not a forecast guarantee</p><p className="mt-1 text-xs leading-5 text-[#52677F]">The default return probability (44.31%), mean spend per return (Rp468,447) and business weight (0.80) use previously discussed project analysis values. The target customer count, scenario probability, incentive and contact cost are editable assumptions. This calculator estimates expected values; it does not run DuckDB queries or change renewal decisions.</p></div></div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <Metric icon={Users} label="TARGET CUSTOMERS" value={number(customers)} note="Scenario input"/>
      <Metric icon={TrendingUp} label="EXPECTED RETURNS" value={number(Math.round(result.scenarioReturns))} note="Target customers × scenario probability"/>
      <Metric icon={Wallet} label="SCENARIO REVENUE" value={money(result.scenarioRevenue)} note="Expected returns × mean spend"/>
      <Metric icon={Calculator} label="INCREMENTAL NET VALUE" value={money(result.incrementalNet)} note="Compared with baseline after scenario costs"/>
    </div>

    <div className="grid grid-cols-1 gap-5 xl:grid-cols-[1.05fr_.95fr]">
      <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
        <div className="mb-5"><h2 className="font-semibold text-[#011D3F]">Scenario assumptions</h2><p className="mt-1 text-xs text-[#8290A1]">Change the inputs to explore different business outcomes.</p></div>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Field label="TARGET CUSTOMERS" hint="Number of customers included in the scenario"><input type="number" min="0" max="50000" value={customers} onChange={e=>setCustomers(clamp(Number(e.target.value)||0,0,50000))} className={input}/></Field>
          <Field label="MEAN SPEND PER RETURN (RP)" hint="Project reference: Rp468,447"><input type="number" min="0" value={revenuePerReturn} onChange={e=>setRevenuePerReturn(Math.max(0,Number(e.target.value)||0))} className={input}/></Field>
          <Field label="BASELINE RETURN PROBABILITY" hint="Project reference: 44.31%"><div className="flex items-center gap-3"><input type="range" min="0" max="100" step=".01" value={baseline} onChange={e=>setBaseline(Number(e.target.value))} className="w-full accent-[#0868B2]"/><span className="w-16 text-right text-sm font-semibold text-[#011D3F]">{baseline.toFixed(2)}%</span></div></Field>
          <Field label="SCENARIO RETURN PROBABILITY" hint="Assumed probability after the proposed strategy"><div className="flex items-center gap-3"><input type="range" min="0" max="100" step=".01" value={scenario} onChange={e=>setScenario(Number(e.target.value))} className="w-full accent-[#0868B2]"/><span className="w-16 text-right text-sm font-semibold text-[#011D3F]">{scenario.toFixed(2)}%</span></div></Field>
          <Field label="INCENTIVE PER EXPECTED RETURN (RP)" hint="Set to zero if no incentive is offered"><input type="number" min="0" value={incentive} onChange={e=>setIncentive(Math.max(0,Number(e.target.value)||0))} className={input}/></Field>
          <Field label="CONTACT COST PER TARGET CUSTOMER (RP)" hint="Optional estimated campaign cost per targeted customer"><input type="number" min="0" value={contactCost} onChange={e=>setContactCost(Math.max(0,Number(e.target.value)||0))} className={input}/></Field>
          <Field label="BUSINESS WEIGHT" hint="Project reference: 0.80; used as a weighted view, not a probability"><div className="flex items-center gap-3"><input type="range" min="0" max="1" step=".01" value={businessWeight} onChange={e=>setBusinessWeight(Number(e.target.value))} className="w-full accent-[#0868B2]"/><span className="w-12 text-right text-sm font-semibold text-[#011D3F]">{businessWeight.toFixed(2)}</span></div></Field>
        </div>
      </section>

      <section className="rounded-lg border border-[#E3E8EF] bg-white p-5">
        <h2 className="font-semibold text-[#011D3F]">Baseline vs scenario</h2><p className="mt-1 text-xs text-[#8290A1]">Expected outcomes from the current assumptions</p>
        <div className="mt-5 space-y-5">
          <div><div className="mb-2 flex justify-between text-sm"><span className="text-[#5A6B80]">Baseline expected returns</span><strong className="text-[#011D3F]">{number(Math.round(result.baseReturns))}</strong></div><div className="h-3 overflow-hidden rounded-full bg-[#EDF1F6]"><div className="h-full rounded-full bg-[#91A4B8]" style={{width:`${baseline}%`}}/></div></div>
          <div><div className="mb-2 flex justify-between text-sm"><span className="text-[#5A6B80]">Scenario expected returns</span><strong className="text-[#0868B2]">{number(Math.round(result.scenarioReturns))}</strong></div><div className="h-3 overflow-hidden rounded-full bg-[#EDF1F6]"><div className="h-full rounded-full bg-[#0868B2]" style={{width:`${scenario}%`}}/></div></div>
          <div className="rounded-lg bg-[#F5F8FC] p-4"><p className="text-xs font-semibold tracking-wider text-[#5A6B80]">EXPECTED RETURN DIFFERENCE</p><p className={`mt-2 text-2xl font-semibold ${result.upliftReturns>=0?'text-[#16805D]':'text-[#B45309]'}`}>{result.upliftReturns>=0?'+':''}{result.upliftReturns.toFixed(1)} customers</p><p className="mt-1 text-xs text-[#8290A1]">Expected value can be fractional; the KPI above rounds to a whole customer.</p></div>
          <div className="space-y-3 border-t border-[#E3E8EF] pt-4 text-sm"><div className="flex justify-between"><span className="text-[#687A90]">Baseline revenue</span><strong>{money(result.baseRevenue)}</strong></div><div className="flex justify-between"><span className="text-[#687A90]">Scenario gross revenue</span><strong>{money(result.scenarioRevenue)}</strong></div><div className="flex justify-between"><span className="text-[#687A90]">Incremental gross revenue</span><strong>{money(result.upliftRevenue)}</strong></div><div className="flex justify-between"><span className="text-[#687A90]">Incentive + contact costs</span><strong>{money(result.totalIncentive+result.totalContactCost)}</strong></div><div className="flex justify-between border-t border-[#E3E8EF] pt-3"><span className="font-semibold text-[#011D3F]">Incremental net value</span><strong className={result.incrementalNet>=0?'text-[#16805D]':'text-[#B45309]'}>{money(result.incrementalNet)}</strong></div><div className="flex justify-between"><span className="text-[#687A90]">Weighted incremental value</span><strong>{money(result.weightedValue)}</strong></div></div>
        </div>
      </section>
    </div>

    <section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="font-semibold text-[#011D3F]">Simulation summary</h2><p className="mt-1 text-xs text-[#8290A1]">Export the current assumptions and calculated scenario outputs.</p></div><button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-md bg-[#011D3F] px-4 py-2.5 text-xs font-semibold text-white"><Download size={15}/> Export simulation CSV</button></div><div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3"><div className="rounded-lg border border-[#E3E8EF] p-4"><p className="text-xs text-[#8290A1]">Expected return probability change</p><p className="mt-2 text-xl font-semibold text-[#011D3F]">{(scenario-baseline)>=0?'+':''}{(scenario-baseline).toFixed(2)} percentage points</p></div><div className="rounded-lg border border-[#E3E8EF] p-4"><p className="text-xs text-[#8290A1]">Total incentive cost</p><p className="mt-2 text-xl font-semibold text-[#011D3F]">{money(result.totalIncentive)}</p></div><div className="rounded-lg border border-[#E3E8EF] p-4"><p className="text-xs text-[#8290A1]">Weighted incremental value</p><p className="mt-2 text-xl font-semibold text-[#011D3F]">{money(result.weightedValue)}</p></div></div></section>

    <section className="rounded-lg border border-[#E3E8EF] bg-white p-5"><h2 className="font-semibold text-[#011D3F]">Calculation method</h2><div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2"><div><p className="text-sm font-semibold text-[#173D68]">Expected returns</p><p className="mt-1 text-xs leading-5 text-[#687A90]">Target customers × return probability.</p></div><div><p className="text-sm font-semibold text-[#173D68]">Expected revenue</p><p className="mt-1 text-xs leading-5 text-[#687A90]">Expected returns × mean spend per return.</p></div><div><p className="text-sm font-semibold text-[#173D68]">Incremental net value</p><p className="mt-1 text-xs leading-5 text-[#687A90]">Scenario revenue − scenario costs − baseline revenue.</p></div><div><p className="text-sm font-semibold text-[#173D68]">Weighted incremental value</p><p className="mt-1 text-xs leading-5 text-[#687A90]">Incremental net value × business weight. Interpret this as a weighted indicator, not actual accounting profit.</p></div></div><p className="mt-4 rounded-md bg-[#FFF8EF] p-3 text-xs leading-5 text-[#87521A]">Important: the scenario probability is a user assumption, not a model prediction. The current calculation assumes the baseline has no additional incentive or contact cost. Validate cost definitions and the business meaning of business_weight with the project supervisor before presenting the output as a financial forecast.</p></section>
  </div></LocalizedContent>
}
