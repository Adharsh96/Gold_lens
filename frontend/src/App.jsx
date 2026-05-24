import { useCallback, useEffect, useMemo, useState } from 'react'
import axios from 'axios'
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  Cell,
  LineChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import {
  Bot,
  Coins,
  FileSpreadsheet,
  LayoutDashboard,
  Loader2,
  MessageSquareText,
  Moon,
  Send,
  Sparkles,
  Sun,
  UploadCloud,
  WalletCards,
} from 'lucide-react'
import './App.css'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:8000'
const COLORS = ['#d4a017', '#2f6f73']

const money = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
})

function App() {
  const [activePage, setActivePage] = useState('dashboard')
  const [darkMode, setDarkMode] = useState(true)
  const [analytics, setAnalytics] = useState(null)
  const [transactions, setTransactions] = useState([])
  const [loading, setLoading] = useState(true)
  const [status, setStatus] = useState('')

  const api = useMemo(() => axios.create({ baseURL: API_BASE }), [])

  const refreshData = useCallback(async () => {
    setLoading(true)
    try {
      const [analyticsResponse, transactionsResponse] = await Promise.all([
        api.get('/analytics'),
        api.get('/transactions'),
      ])
      setAnalytics(analyticsResponse.data)
      setTransactions(transactionsResponse.data)
    } catch {
      setStatus('Backend is not reachable. Start FastAPI on port 8000.')
    } finally {
      setLoading(false)
    }
  }, [api])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      refreshData()
    }, 0)
    return () => window.clearTimeout(timer)
  }, [refreshData])

  const pages = {
    dashboard: (
      <Dashboard analytics={analytics} transactions={transactions} loading={loading} />
    ),
    upload: <UploadPage api={api} onUploaded={refreshData} status={status} setStatus={setStatus} />,
    assistant: <AssistantPage api={api} />,
  }

  return (
    <div className={darkMode ? 'dark' : ''}>
      <div className="min-h-screen bg-stone-50 text-zinc-950 transition-colors dark:bg-[#121413] dark:text-zinc-100">
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-72 border-r border-black/10 bg-white/80 px-5 py-6 backdrop-blur-xl dark:border-white/10 dark:bg-[#171917]/90 lg:block">
          <Brand />
          <nav className="mt-8 space-y-2">
            <NavButton icon={LayoutDashboard} label="Dashboard" active={activePage === 'dashboard'} onClick={() => setActivePage('dashboard')} />
            <NavButton icon={UploadCloud} label="Upload" active={activePage === 'upload'} onClick={() => setActivePage('upload')} />
            <NavButton icon={Bot} label="AI Assistant" active={activePage === 'assistant'} onClick={() => setActivePage('assistant')} />
          </nav>
          <div className="absolute bottom-6 left-5 right-5 rounded-lg border border-amber-400/30 bg-amber-400/10 p-4">
            <p className="text-sm font-medium text-amber-700 dark:text-amber-200">Local AI ready</p>
            <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">Uses Ollama with qwen2.5-coder when available.</p>
          </div>
        </aside>

        <main className="lg:pl-72">
          <header className="sticky top-0 z-10 border-b border-black/10 bg-stone-50/80 px-4 py-4 backdrop-blur-xl dark:border-white/10 dark:bg-[#121413]/80 sm:px-6">
            <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
              <div className="lg:hidden"><Brand compact /></div>
              <div className="hidden lg:block">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">AI-powered gold transaction analytics</p>
                <h1 className="text-2xl font-semibold tracking-normal">GoldLens AI</h1>
              </div>
              <div className="flex items-center gap-2">
                <button className="icon-button" onClick={() => setActivePage('dashboard')} title="Dashboard"><LayoutDashboard size={18} /></button>
                <button className="icon-button" onClick={() => setActivePage('upload')} title="Upload"><UploadCloud size={18} /></button>
                <button className="icon-button" onClick={() => setActivePage('assistant')} title="AI Assistant"><MessageSquareText size={18} /></button>
                <button className="icon-button" onClick={() => setDarkMode((value) => !value)} title="Toggle theme">
                  {darkMode ? <Sun size={18} /> : <Moon size={18} />}
                </button>
              </div>
            </div>
          </header>

          {status && <div className="mx-auto mt-4 max-w-7xl px-4 sm:px-6"><Alert>{status}</Alert></div>}
          <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6">{pages[activePage]}</section>
        </main>
      </div>
    </div>
  )
}

function Brand({ compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <div className="grid h-11 w-11 place-items-center rounded-lg bg-amber-400 text-zinc-950 shadow-lg shadow-amber-400/20">
        <Coins size={24} />
      </div>
      {!compact && (
        <div>
          <p className="text-lg font-semibold">GoldLens AI</p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Transaction intelligence</p>
        </div>
      )}
    </div>
  )
}

function NavButton({ icon: Icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className={`nav-button ${active ? 'nav-button-active' : ''}`}>
      <Icon size={18} />
      <span>{label}</span>
    </button>
  )
}

function Dashboard({ analytics, transactions, loading }) {
  if (loading) return <LoadingState label="Loading analytics" />
  const monthly = analytics?.monthly_spending || []
  const split = analytics?.gold_vs_other || []

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
        <div>
          <p className="text-sm font-medium uppercase tracking-wide text-amber-600 dark:text-amber-300">Portfolio dashboard</p>
          <h2 className="mt-1 text-3xl font-semibold tracking-normal">Gold transaction intelligence</h2>
        </div>
        <div className="rounded-lg border border-black/10 px-4 py-3 text-sm text-zinc-600 dark:border-white/10 dark:text-zinc-300">
          {analytics?.transaction_count || 0} processed transactions
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi icon={WalletCards} label="Total Investment" value={money.format(analytics?.total_investment || 0)} />
        <Kpi icon={Coins} label="Total GST Paid" value={money.format(analytics?.total_gst || 0)} />
        <Kpi icon={Sparkles} label="Average Investment" value={money.format(analytics?.average_investment || 0)} />
        <Kpi icon={FileSpreadsheet} label="Highest Month" value={analytics?.highest_investment_month?.month || 'No data'} />
      </div>

      <div className="grid gap-5 xl:grid-cols-3">
        <ChartPanel title="Monthly Gold Trend" className="xl:col-span-2">
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={monthly}>
              <defs>
                <linearGradient id="goldFill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="5%" stopColor="#d4a017" stopOpacity={0.6} />
                  <stop offset="95%" stopColor="#d4a017" stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.12} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => money.format(value)} />
              <Area dataKey="gold_amount" stroke="#d4a017" fill="url(#goldFill)" strokeWidth={3} />
            </AreaChart>
          </ResponsiveContainer>
        </ChartPanel>

        <ChartPanel title="Gold vs Other">
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie data={split} dataKey="value" nameKey="name" innerRadius={70} outerRadius={105} paddingAngle={4}>
                {split.map((entry, index) => <Cell key={entry.name} fill={COLORS[index % COLORS.length]} />)}
              </Pie>
              <Tooltip formatter={(value) => money.format(value)} />
            </PieChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      <div className="grid gap-5 xl:grid-cols-2">
        <ChartPanel title="Monthly Spending">
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.12} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => money.format(value)} />
              <Bar dataKey="total_amount" fill="#2f6f73" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartPanel>
        <ChartPanel title="GST Trend">
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={monthly}>
              <CartesianGrid strokeDasharray="3 3" stroke="currentColor" opacity={0.12} />
              <XAxis dataKey="month" />
              <YAxis />
              <Tooltip formatter={(value) => money.format(value)} />
              <Line dataKey="gst" stroke="#d4a017" strokeWidth={3} dot={{ r: 4 }} />
            </LineChart>
          </ResponsiveContainer>
        </ChartPanel>
      </div>

      <TransactionTable transactions={transactions} />
    </div>
  )
}

function UploadPage({ api, onUploaded, status, setStatus }) {
  const [dragging, setDragging] = useState(false)
  const [uploading, setUploading] = useState(false)

  const upload = async (file) => {
    if (!file) return
    const allowed = ['.csv', '.xlsx', '.xls']
    if (!allowed.some((ext) => file.name.toLowerCase().endsWith(ext))) {
      setStatus('Please upload a CSV or Excel file.')
      return
    }

    const form = new FormData()
    form.append('file', file)
    setUploading(true)
    setStatus('')
    try {
      const response = await api.post('/upload', form)
      setStatus(`${response.data.message} ${response.data.rows} rows processed.`)
      await onUploaded()
    } catch (error) {
      setStatus(error.response?.data?.detail || 'Upload failed.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
      <section
        className={`upload-zone ${dragging ? 'upload-zone-active' : ''}`}
        onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          upload(event.dataTransfer.files[0])
        }}
      >
        <UploadCloud size={48} className="text-amber-500" />
        <h2 className="mt-5 text-2xl font-semibold tracking-normal">Upload transaction file</h2>
        <p className="mt-2 max-w-xl text-zinc-600 dark:text-zinc-400">Drop an Excel or CSV file with date, merchant, amount, and category columns. GoldLens also handles common shuffled names.</p>
        <label className="mt-6 inline-flex cursor-pointer items-center gap-2 rounded-lg bg-amber-400 px-5 py-3 font-semibold text-zinc-950 shadow-lg shadow-amber-400/20">
          {uploading ? <Loader2 className="animate-spin" size={18} /> : <FileSpreadsheet size={18} />}
          {uploading ? 'Processing...' : 'Choose file'}
          <input type="file" className="hidden" accept=".csv,.xlsx,.xls" onChange={(event) => upload(event.target.files[0])} />
        </label>
      </section>

      <aside className="rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <h3 className="font-semibold">Automation included</h3>
        <ul className="mt-4 space-y-3 text-sm text-zinc-600 dark:text-zinc-300">
          <li>Auto-detects transaction columns</li>
          <li>Removes duplicate rows</li>
          <li>Normalizes merchant names</li>
          <li>Detects Google Pay Gold, MMTC, SafeGold, PhonePe Gold</li>
          <li>Calculates 3% GST automatically</li>
        </ul>
        {status && <div className="mt-5"><Alert>{status}</Alert></div>}
      </aside>
    </div>
  )
}

function AssistantPage({ api }) {
  const [question, setQuestion] = useState('')
  const [messages, setMessages] = useState([
    { role: 'assistant', content: 'Ask about your uploaded gold transactions. I will use backend tools instead of guessing.' },
  ])
  const [loading, setLoading] = useState(false)

  const ask = async (event) => {
    event.preventDefault()
    if (!question.trim()) return
    const userQuestion = question.trim()
    setMessages((items) => [...items, { role: 'user', content: userQuestion }])
    setQuestion('')
    setLoading(true)
    try {
      const response = await api.post('/ask-ai', { question: userQuestion })
      setMessages((items) => [...items, { role: 'assistant', content: response.data.answer, tool: response.data.tool }])
    } catch (error) {
      setMessages((items) => [...items, { role: 'assistant', content: error.response?.data?.detail || 'AI assistant is unavailable.' }])
    } finally {
      setLoading(false)
    }
  }

  const prompts = ['What is my total GST?', 'Show highest investment month', 'How much gold did I buy in March?', 'Summarize my spending behavior']

  return (
    <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
      <section className="flex min-h-[620px] flex-col rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.04]">
        <div className="border-b border-black/10 p-5 dark:border-white/10">
          <h2 className="text-2xl font-semibold tracking-normal">AI Assistant</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">Tool-calling analytics powered by Ollama qwen2.5-coder.</p>
        </div>
        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.map((message, index) => (
            <div key={`${message.role}-${index}`} className={`chat-bubble ${message.role === 'user' ? 'chat-user' : 'chat-ai'}`}>
              <p>{message.content}</p>
              {message.tool && <span className="mt-2 inline-flex rounded bg-amber-400/15 px-2 py-1 text-xs text-amber-700 dark:text-amber-200">tool: {message.tool}</span>}
            </div>
          ))}
          {loading && <div className="chat-bubble chat-ai"><Loader2 className="animate-spin" size={18} /></div>}
        </div>
        <form onSubmit={ask} className="flex gap-3 border-t border-black/10 p-4 dark:border-white/10">
          <input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about GST, March spending, reports..." className="input" />
          <button className="grid h-12 w-12 place-items-center rounded-lg bg-amber-400 text-zinc-950" type="submit"><Send size={18} /></button>
        </form>
      </section>

      <aside className="rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04]">
        <h3 className="font-semibold">Try asking</h3>
        <div className="mt-4 space-y-3">
          {prompts.map((prompt) => (
            <button key={prompt} onClick={() => setQuestion(prompt)} className="w-full rounded-lg border border-black/10 px-4 py-3 text-left text-sm hover:border-amber-400 dark:border-white/10">
              {prompt}
            </button>
          ))}
        </div>
      </aside>
    </div>
  )
}

function Kpi({ icon: Icon, label, value }) {
  return (
    <div className="rounded-lg border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-white/[0.04]">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">{label}</p>
          <p className="mt-3 text-2xl font-semibold tracking-normal">{value}</p>
        </div>
        <div className="grid h-10 w-10 place-items-center rounded-lg bg-amber-400/15 text-amber-600 dark:text-amber-300">
          <Icon size={20} />
        </div>
      </div>
    </div>
  )
}

function ChartPanel({ title, className = '', children }) {
  return (
    <div className={`rounded-lg border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-white/[0.04] ${className}`}>
      <h3 className="mb-4 font-semibold">{title}</h3>
      {children}
    </div>
  )
}

function TransactionTable({ transactions }) {
  return (
    <div className="overflow-hidden rounded-lg border border-black/10 bg-white dark:border-white/10 dark:bg-white/[0.04]">
      <div className="border-b border-black/10 p-5 dark:border-white/10">
        <h3 className="font-semibold">Recent transactions</h3>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[720px] text-left text-sm">
          <thead className="bg-black/[0.03] text-xs uppercase text-zinc-500 dark:bg-white/[0.04]">
            <tr>
              <th className="px-5 py-3">Date</th>
              <th className="px-5 py-3">Merchant</th>
              <th className="px-5 py-3">Category</th>
              <th className="px-5 py-3">Amount</th>
              <th className="px-5 py-3">GST</th>
            </tr>
          </thead>
          <tbody>
            {transactions.slice(0, 10).map((row) => (
              <tr key={row.id} className="border-t border-black/5 dark:border-white/5">
                <td className="px-5 py-3">{row.date || '-'}</td>
                <td className="px-5 py-3 font-medium">{row.merchant}</td>
                <td className="px-5 py-3"><span className={row.is_gold ? 'tag-gold' : 'tag'}>{row.category}</span></td>
                <td className="px-5 py-3">{money.format(row.amount)}</td>
                <td className="px-5 py-3">{money.format(row.gst)}</td>
              </tr>
            ))}
            {!transactions.length && (
              <tr><td colSpan="5" className="px-5 py-10 text-center text-zinc-500">Upload a transaction file to populate this table.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function LoadingState({ label }) {
  return <div className="grid min-h-[400px] place-items-center rounded-lg border border-black/10 dark:border-white/10"><div className="flex items-center gap-3 text-zinc-500"><Loader2 className="animate-spin" /> {label}</div></div>
}

function Alert({ children }) {
  return <div className="rounded-lg border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-100">{children}</div>
}

export default App
