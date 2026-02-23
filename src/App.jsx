import { useState, useEffect, useCallback } from 'react'
import { LineChart, Line, XAxis, YAxis, Tooltip, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts'
import { RefreshCw, TrendingUp, DollarSign, BarChart2, PlusCircle, Trash2, Activity } from 'lucide-react'

const COINGECKO_IDS = {
    BTC: 'bitcoin', ETH: 'ethereum', BNB: 'binancecoin',
    ADA: 'cardano', SOL: 'solana', DOT: 'polkadot',
    AVAX: 'avalanche-2', MATIC: 'matic-network', LINK: 'chainlink',
    XRP: 'ripple', DOGE: 'dogecoin', SHIB: 'shiba-inu',
}

const COLORS = ['#6366f1', '#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ef4444', '#ec4899', '#84cc16', '#f97316', '#14b8a6', '#a855f7', '#3b82f6']

const formatCurrency = (n) => n?.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 2 }) ?? '$0.00'
const formatSmall = (n) => n < 0.01 ? n?.toFixed(6) : n?.toFixed(4)

export default function App() {
    const [portfolio, setPortfolio] = useState(() => {
        const saved = localStorage.getItem('cv_portfolio')
        return saved ? JSON.parse(saved) : [
            { id: Date.now() - 2, symbol: 'BTC', amount: 0.05, buyPrice: 42000 },
            { id: Date.now() - 1, symbol: 'ETH', amount: 1.2, buyPrice: 2200 },
        ]
    })
    const [prices, setPrices] = useState({})
    const [historyData, setHistoryData] = useState([])
    const [loading, setLoading] = useState(false)
    const [refreshing, setRefreshing] = useState(false)
    const [symbol, setSymbol] = useState('BTC')
    const [amount, setAmount] = useState('')
    const [buyPrice, setBuyPrice] = useState('')
    const [lastUpdated, setLastUpdated] = useState(null)

    const fetchPrices = useCallback(async () => {
        const ids = [...new Set(portfolio.map(a => COINGECKO_IDS[a.symbol]).filter(Boolean))]
        if (!ids.length) return
        try {
            const res = await fetch(
                `https://api.coingecko.com/api/v3/simple/price?ids=${ids.join(',')}&vs_currencies=usd&include_24hr_change=true&include_market_cap=true`
            )
            const data = await res.json()
            const mapped = {}
            Object.entries(COINGECKO_IDS).forEach(([sym, id]) => {
                if (data[id]) mapped[sym] = { price: data[id].usd, change24h: data[id].usd_24h_change, mcap: data[id].usd_market_cap }
            })
            setPrices(mapped)
            setLastUpdated(new Date().toLocaleTimeString())
            // Simulate chart history
            setHistoryData(prev => {
                const totalValue = portfolio.reduce((sum, a) => sum + a.amount * (mapped[a.symbol]?.price ?? a.buyPrice), 0)
                const next = [...prev, { time: new Date().toLocaleTimeString(), value: parseFloat(totalValue.toFixed(2)) }]
                return next.slice(-20)
            })
        } catch (e) { console.error('Price fetch error', e) }
    }, [portfolio])

    useEffect(() => {
        setLoading(true)
        fetchPrices().finally(() => setLoading(false))
    }, [])

    useEffect(() => {
        localStorage.setItem('cv_portfolio', JSON.stringify(portfolio))
    }, [portfolio])

    const handleRefresh = async () => {
        setRefreshing(true)
        await fetchPrices()
        setRefreshing(false)
    }

    const handleAdd = (e) => {
        e.preventDefault()
        if (!amount || !buyPrice) return
        setPortfolio(prev => [...prev, { id: Date.now(), symbol, amount: parseFloat(amount), buyPrice: parseFloat(buyPrice) }])
        setAmount(''); setBuyPrice('')
    }

    const handleDelete = (id) => setPortfolio(prev => prev.filter(a => a.id !== id))

    const totalValue = portfolio.reduce((s, a) => s + a.amount * (prices[a.symbol]?.price ?? a.buyPrice), 0)
    const totalCost = portfolio.reduce((s, a) => s + a.amount * a.buyPrice, 0)
    const totalPnL = totalValue - totalCost
    const totalPnLPct = totalCost > 0 ? (totalPnL / totalCost) * 100 : 0

    const allocationData = portfolio.map((a, i) => ({
        name: a.symbol,
        value: parseFloat((a.amount * (prices[a.symbol]?.price ?? a.buyPrice)).toFixed(2)),
        color: COLORS[i % COLORS.length]
    }))

    const topPrices = Object.entries(COINGECKO_IDS).slice(0, 6).map(([sym]) => ({ sym, ...prices[sym] })).filter(p => p.price)

    return (
        <>
            <nav className="navbar">
                <div className="navbar-logo">
                    <Activity size={22} /> Crypto<span>Vault</span>
                </div>
                <div className="navbar-right">
                    {lastUpdated && <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Updated: {lastUpdated}</span>}
                    <button className={`refresh-btn ${refreshing ? 'spinning' : ''}`} onClick={handleRefresh}>
                        <RefreshCw size={14} /> Refresh
                    </button>
                </div>
            </nav>

            <div className="container">
                {/* STATS */}
                <div className="stats-grid">
                    <div className="stat-card">
                        <div className="stat-label">Total Portfolio Value</div>
                        <div className="stat-value">{formatCurrency(totalValue)}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Total Invested</div>
                        <div className="stat-value">{formatCurrency(totalCost)}</div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Profit / Loss</div>
                        <div className={`stat-value ${totalPnL >= 0 ? 'positive' : 'negative'}`}>{formatCurrency(totalPnL)}</div>
                        <div className={`stat-change ${totalPnL >= 0 ? 'up' : 'down'}`}>
                            {totalPnL >= 0 ? '▲' : '▼'} {Math.abs(totalPnLPct).toFixed(2)}%
                        </div>
                    </div>
                    <div className="stat-card">
                        <div className="stat-label">Assets Tracked</div>
                        <div className="stat-value">{portfolio.length}</div>
                    </div>
                </div>

                {/* MAIN GRID */}
                <div className="main-grid">
                    {/* LEFT */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
                        {/* CHART */}
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">Portfolio Value Over Time</div>
                                <TrendingUp size={18} color="var(--accent-light)" />
                            </div>
                            {historyData.length > 1 ? (
                                <ResponsiveContainer width="100%" height={200}>
                                    <LineChart data={historyData}>
                                        <XAxis dataKey="time" tick={{ fill: '#94a3b8', fontSize: 11 }} />
                                        <YAxis tick={{ fill: '#94a3b8', fontSize: 11 }} tickFormatter={v => `$${(v / 1000).toFixed(1)}k`} />
                                        <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: '#f1f5f9' }} formatter={v => formatCurrency(v)} />
                                        <Line type="monotone" dataKey="value" stroke="#6366f1" strokeWidth={2} dot={false} />
                                    </LineChart>
                                </ResponsiveContainer>
                            ) : (
                                <div className="loading-spinner"><RefreshCw size={16} /> {loading ? 'Loading prices…' : 'Refresh to see chart data'}</div>
                            )}
                        </div>

                        {/* TABLE */}
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">Your Assets</div>
                                <BarChart2 size={18} color="var(--accent-light)" />
                            </div>
                            {portfolio.length === 0 ? (
                                <div className="empty-state">
                                    <DollarSign size={36} />
                                    <p>No assets yet. Add your first holding!</p>
                                </div>
                            ) : (
                                <table className="assets-table">
                                    <thead>
                                        <tr>
                                            <th>Asset</th><th>Holdings</th><th>Buy Price</th>
                                            <th>Current Price</th><th>Value</th><th>P&amp;L</th>
                                            <th>24h</th><th></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {portfolio.map((a, i) => {
                                            const cur = prices[a.symbol]?.price ?? a.buyPrice
                                            const val = a.amount * cur
                                            const pnl = val - a.amount * a.buyPrice
                                            const pnlPct = ((cur - a.buyPrice) / a.buyPrice) * 100
                                            const chg24h = prices[a.symbol]?.change24h ?? 0
                                            return (
                                                <tr key={a.id}>
                                                    <td>
                                                        <div className="coin-name">
                                                            <span className="coin-symbol">{a.symbol}</span>
                                                        </div>
                                                    </td>
                                                    <td>{a.amount}</td>
                                                    <td>{formatCurrency(a.buyPrice)}</td>
                                                    <td>{formatCurrency(cur)}</td>
                                                    <td>{formatCurrency(val)}</td>
                                                    <td className={pnl >= 0 ? 'positive' : 'negative'}>
                                                        {pnl >= 0 ? '+' : ''}{formatCurrency(pnl)} ({pnlPct.toFixed(1)}%)
                                                    </td>
                                                    <td className={chg24h >= 0 ? 'positive' : 'negative'}>
                                                        {chg24h >= 0 ? '▲' : '▼'}{Math.abs(chg24h).toFixed(2)}%
                                                    </td>
                                                    <td>
                                                        <button className="delete-btn" onClick={() => handleDelete(a.id)}><Trash2 size={12} /></button>
                                                    </td>
                                                </tr>
                                            )
                                        })}
                                    </tbody>
                                </table>
                            )}
                        </div>
                    </div>

                    {/* SIDEBAR */}
                    <div className="sidebar">
                        {/* ADD ASSET */}
                        <div className="card">
                            <div className="card-header">
                                <div className="card-title">Add Asset</div>
                                <PlusCircle size={18} color="var(--accent-light)" />
                            </div>
                            <form className="add-form" onSubmit={handleAdd}>
                                <div className="form-group">
                                    <label className="form-label">Coin</label>
                                    <select className="form-select" value={symbol} onChange={e => setSymbol(e.target.value)}>
                                        {Object.keys(COINGECKO_IDS).map(s => <option key={s} value={s}>{s}</option>)}
                                    </select>
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Amount</label>
                                    <input className="form-input" type="number" step="any" placeholder="0.5" value={amount} onChange={e => setAmount(e.target.value)} required />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Buy Price (USD)</label>
                                    <input className="form-input" type="number" step="any" placeholder="42000" value={buyPrice} onChange={e => setBuyPrice(e.target.value)} required />
                                </div>
                                <button className="add-btn" type="submit">+ Add to Portfolio</button>
                            </form>
                        </div>

                        {/* ALLOCATION PIE */}
                        {allocationData.length > 0 && (
                            <div className="card">
                                <div className="card-header">
                                    <div className="card-title">Allocation</div>
                                </div>
                                <ResponsiveContainer width="100%" height={160}>
                                    <PieChart>
                                        <Pie data={allocationData} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={70} strokeWidth={0}>
                                            {allocationData.map((e, i) => <Cell key={i} fill={e.color} />)}
                                        </Pie>
                                        <Tooltip contentStyle={{ background: '#1a2235', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px' }} formatter={v => formatCurrency(v)} />
                                    </PieChart>
                                </ResponsiveContainer>
                                <div className="allocation-list">
                                    {allocationData.map((d, i) => (
                                        <div key={i} className="alloc-item">
                                            <div className="alloc-dot-name">
                                                <div className="alloc-dot" style={{ background: d.color }} />
                                                {d.name}
                                            </div>
                                            <div className="alloc-pct">{((d.value / totalValue) * 100).toFixed(1)}%</div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* LIVE PRICES */}
                        {topPrices.length > 0 && (
                            <div className="card">
                                <div className="card-header">
                                    <div className="card-title">Live Prices</div>
                                </div>
                                <div className="live-prices">
                                    {topPrices.map(p => (
                                        <div key={p.sym} className="price-item">
                                            <span className="price-coin">{p.sym}</span>
                                            <span className="price-usd">{formatCurrency(p.price)}</span>
                                            <span className={`price-chg ${(p.change24h ?? 0) >= 0 ? 'positive' : 'negative'}`}>
                                                {(p.change24h ?? 0) >= 0 ? '▲' : '▼'}{Math.abs(p.change24h ?? 0).toFixed(2)}%
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    )
}
