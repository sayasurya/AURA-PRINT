import { useEffect, useState, useMemo } from 'react'
import {
  ShieldCheck,
  Store,
  Printer,
  Scan,
  IndianRupee,
  Activity,
  RefreshCw,
  Search,
  ExternalLink,
  LogOut,
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  Eye,
  X,
  Loader2,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  CartesianGrid,
} from 'recharts'
import { auraApi, type AdminAnalyticsResponse, type AdminShopItem, type AdminRecentJob } from './api/client'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'

export default function AdminPanel() {
  const [analytics, setAnalytics] = useState<AdminAnalyticsResponse | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [isRefreshing, setIsRefreshing] = useState(false)
  const [lastRefreshedAt, setLastRefreshedAt] = useState<string>('')
  const [adminPreviewJob, setAdminPreviewJob] = useState<AdminRecentJob | null>(null)
  const [adminPreviewUrl, setAdminPreviewUrl] = useState<string>('')
  const [adminPreviewLoading, setAdminPreviewLoading] = useState<boolean>(false)
  const [adminPreviewError, setAdminPreviewError] = useState<string>('')
  const adminBlobCacheRef = useState<Map<string, string>>(() => new Map())[0]
  const adminIframeRef = { current: null as HTMLIFrameElement | null }

  const openAdminPreview = async (job: AdminRecentJob) => {
    setAdminPreviewJob(job)
    setAdminPreviewError('')
    const cached = adminBlobCacheRef.get(job.id)
    if (cached) {
      setAdminPreviewUrl(cached)
      setAdminPreviewLoading(false)
      return
    }
    setAdminPreviewLoading(true)
    try {
      const url = auraApi.getJobDownloadUrl(job.id)
      const res = await fetch(url)
      if (!res.ok) throw new Error('File expired or deleted from R2 after printing')
      const ct = (res.headers.get('content-type') || '').toLowerCase()
      if (ct.includes('text/html') || ct.includes('application/json')) {
        throw new Error('File no longer available in R2 storage')
      }
      const isPdf = job.file_name.toLowerCase().endsWith('.pdf') || ct.includes('pdf')
      const buf = await res.arrayBuffer()
      const blob = new Blob([buf], { type: isPdf ? 'application/pdf' : (ct || 'image/jpeg') })
      const blobUrl = URL.createObjectURL(blob)
      adminBlobCacheRef.set(job.id, blobUrl)
      setAdminPreviewUrl(blobUrl)
    } catch (err) {
      setAdminPreviewUrl('')
      setAdminPreviewError(err instanceof Error ? err.message : 'Preview unavailable')
    } finally {
      setAdminPreviewLoading(false)
    }
  }

  const handleAdminPrint = () => {
    if (!adminPreviewUrl || !adminPreviewJob) return
    const isPdf = adminPreviewJob.file_name.toLowerCase().endsWith('.pdf')
    if (isPdf && adminIframeRef.current?.contentWindow) {
      try {
        adminIframeRef.current.contentWindow.focus()
        adminIframeRef.current.contentWindow.print()
        return
      } catch {}
    }
    window.open(adminPreviewUrl, '_blank')
  }

  const token = localStorage.getItem('auraprint_admin_token') || ''

  const loadData = async (silent = false) => {
    if (!token) return
    if (!silent) setIsLoading(true)
    else setIsRefreshing(true)
    setError('')

    try {
      const data = await auraApi.fetchAdminAnalytics(token)
      setAnalytics(data)
      setLastRefreshedAt(new Date().toLocaleTimeString())
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to fetch analytics')
      if (err instanceof Error && err.message.includes('Unauthorized')) {
        localStorage.removeItem('auraprint_admin_token')
        window.location.reload()
      }
    } finally {
      setIsLoading(false)
      setIsRefreshing(false)
    }
  }

  useEffect(() => {
    loadData()
    // Live polling every 20 seconds for realtime shop metrics
    const interval = setInterval(() => {
      loadData(true)
    }, 20_000)
    return () => clearInterval(interval)
  }, [token])

  const handleSignOut = () => {
    localStorage.removeItem('auraprint_admin_token')
    window.location.replace('/')
  }

  // Filter shops by search query
  const filteredShops = useMemo(() => {
    if (!analytics?.shops) return []
    const q = searchQuery.toLowerCase().trim()
    if (!q) return analytics.shops
    return analytics.shops.filter(
      s =>
        s.shop_name.toLowerCase().includes(q) ||
        s.shop_id.toLowerCase().includes(q) ||
        s.owner_name?.toLowerCase().includes(q) ||
        s.owner_email?.toLowerCase().includes(q)
    )
  }, [analytics?.shops, searchQuery])

  // Count active live shops
  const liveShopsCount = useMemo(() => {
    return analytics?.shops.filter(s => s.is_live).length || 0
  }, [analytics?.shops])

  // Prepare chart data for top 5 shops by volume
  const chartData = useMemo(() => {
    if (!analytics?.shops) return []
    return analytics.shops
      .slice(0, 6)
      .map(s => ({
        name: s.shop_name.length > 12 ? s.shop_name.slice(0, 10) + '…' : s.shop_name,
        Prints: s.prints_count,
        Scans: s.scans_count,
        Revenue: s.revenue_amount,
      }))
  }, [analytics?.shops])

  if (isLoading && !analytics) {
    return (
      <div className="min-h-screen bg-[#303841] flex flex-col items-center justify-center gap-4 text-[#EFE8DD]">
        <div className="w-16 h-16 rounded-2xl bg-[#EFE8DD] flex items-center justify-center shadow-xl p-2 animate-pulse">
          <img src="/logo.png" alt="AuraPrint" className="w-full h-full object-contain" />
        </div>
        <span className="text-xs font-semibold uppercase tracking-wider text-[#76ABAE]">
          Loading Real-Time Analytics from Cloudflare D1…
        </span>
      </div>
    )
  }

  const summary = analytics?.summary || {
    total_shops: 0,
    total_prints: 0,
    total_pages: 0,
    total_scans: 0,
    total_revenue: 0,
  }

  return (
    <div className="min-h-screen bg-[#303841] text-[#EFE8DD] flex flex-col font-sans">
      {/* Super Admin Top Header */}
      <header className="border-b border-[#76ABAE]/20 bg-[#252c34]/90 backdrop-blur-md sticky top-0 z-30 px-6 py-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#EFE8DD] flex items-center justify-center p-1 shadow-sm">
            <img src="/logo.png" alt="AuraPrint" className="w-full h-full object-contain" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-[#EFE8DD] tracking-tight">AuraPrint Super Admin</h1>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#FF5722]/20 text-[#FF5722] border border-[#FF5722]/30 uppercase tracking-wider">
                Cloudflare D1 + R2
              </span>
            </div>
            <span className="text-[11px] text-[#76ABAE] flex items-center gap-1.5 font-mono">
              <ShieldCheck className="w-3.5 h-3.5" /> suryasaya096@gmail.com · Platform Owner
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {lastRefreshedAt && (
            <span className="text-[11px] text-[#EFE8DD]/50 hidden sm:inline-flex items-center gap-1">
              <Clock className="w-3 h-3" /> Live Synced: {lastRefreshedAt}
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadData(true)}
            disabled={isRefreshing}
            className="border-[#76ABAE]/30 bg-[#303841] hover:bg-[#303841]/80 text-[#EFE8DD] text-xs h-8 gap-1.5"
            title="Refresh Realtime Data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#FF5722]' : 'text-[#76ABAE]'}`} />
            <span className="hidden sm:inline">{isRefreshing ? 'Refreshing…' : 'Sync'}</span>
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSignOut}
            className="text-red-400 hover:text-red-300 hover:bg-red-500/10 h-8 text-xs gap-1.5"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </Button>
        </div>
      </header>

      <main className="flex-1 max-w-7xl mx-auto w-full p-6 flex flex-col gap-6">
        {error && (
          <div className="p-3.5 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* 1. REAL-TIME STATS KPI CARDS */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Total Active Shops */}
          <div className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#76ABAE] uppercase tracking-wider">Total Shops</span>
              <div className="p-2 rounded-xl bg-[#76ABAE]/15 text-[#76ABAE]">
                <Store className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#EFE8DD]">{summary.total_shops}</span>
              <span className="text-xs text-[#EFE8DD]/50">registered</span>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-emerald-400 pt-1 border-t border-[#76ABAE]/10">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span className="font-semibold">{liveShopsCount} Shops Live Right Now</span>
            </div>
          </div>

          {/* Total Prints Done */}
          <div className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-sky-400 uppercase tracking-wider">Prints Done</span>
              <div className="p-2 rounded-xl bg-sky-500/15 text-sky-400">
                <Printer className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#EFE8DD]">{summary.total_prints.toLocaleString()}</span>
              <span className="text-xs text-[#EFE8DD]/50">orders</span>
            </div>
            <div className="text-[11px] text-[#EFE8DD]/60 pt-1 border-t border-[#76ABAE]/10 flex items-center justify-between">
              <span>Physical Pages:</span>
              <span className="font-bold text-sky-400">{summary.total_pages.toLocaleString()} pages</span>
            </div>
          </div>

          {/* Total Scans Done */}
          <div className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-2 shadow-sm">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">Scans Done</span>
              <div className="p-2 rounded-xl bg-emerald-500/15 text-emerald-400">
                <Scan className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-[#EFE8DD]">{summary.total_scans.toLocaleString()}</span>
              <span className="text-xs text-[#EFE8DD]/50">card crops &amp; scans</span>
            </div>
            <div className="text-[11px] text-emerald-400 pt-1 border-t border-[#76ABAE]/10 flex items-center gap-1">
              <CheckCircle2 className="w-3 h-3" />
              <span>Customer ID Card Tools Active</span>
            </div>
          </div>

          {/* Total Revenue */}
          <div className="bg-[#252c34] border border-[#FF5722]/30 rounded-2xl p-5 flex flex-col gap-2 shadow-sm bg-gradient-to-br from-[#252c34] to-[#FF5722]/5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#FF5722] uppercase tracking-wider">Total Revenue</span>
              <div className="p-2 rounded-xl bg-[#FF5722]/15 text-[#FF5722]">
                <IndianRupee className="w-5 h-5" />
              </div>
            </div>
            <div className="flex items-baseline gap-1">
              <span className="text-xs text-[#FF5722] font-bold">₹</span>
              <span className="text-2xl font-black text-[#EFE8DD]">
                {summary.total_revenue.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </span>
            </div>
            <div className="text-[11px] text-[#EFE8DD]/60 pt-1 border-t border-[#FF5722]/20 flex items-center justify-between">
              <span>Platform Flow:</span>
              <span className="font-mono text-[#FF5722] font-semibold">100% Retained at Edge</span>
            </div>
          </div>
        </section>

        {/* 2. VOLUME & REVENUE CHART */}
        {chartData.length > 0 && (
          <section className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-4 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-[#76ABAE]" />
                <h2 className="text-sm font-bold text-[#EFE8DD]">Top Shops Print vs. Scan Volume Comparison</h2>
              </div>
              <span className="text-[11px] text-[#EFE8DD]/50">Realtime Edge Aggregation</span>
            </div>

            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#76ABAE" opacity={0.1} />
                  <XAxis dataKey="name" stroke="#EFE8DD" opacity={0.7} tick={{ fontSize: 11 }} />
                  <YAxis stroke="#EFE8DD" opacity={0.7} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#303841',
                      border: '1px solid rgba(118, 171, 174, 0.4)',
                      borderRadius: '12px',
                      color: '#EFE8DD',
                      fontSize: '12px',
                    }}
                  />
                  <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
                  <Bar dataKey="Prints" fill="#38bdf8" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="Scans" fill="#34d399" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        {/* 3. SHOPS DIRECTORY & LIVE METRICS TABLE */}
        <section className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-4 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Store className="w-4 h-4 text-[#76ABAE]" />
              <h2 className="text-base font-bold text-[#EFE8DD]">Registered Shops &amp; Live Counter Status</h2>
              <span className="text-xs bg-[#76ABAE]/20 text-[#76ABAE] px-2 py-0.5 rounded-full font-mono font-bold">
                {filteredShops.length}
              </span>
            </div>

            <div className="w-full sm:w-64">
              <div className="relative">
                <Search className="w-4 h-4 text-[#EFE8DD]/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="Search shops or owners…"
                  className="pl-9 h-8 text-xs bg-[#303841] border-[#76ABAE]/30 text-[#EFE8DD] focus:ring-1 focus:ring-[#76ABAE]"
                />
              </div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#76ABAE]/20">
            <table className="w-full text-left text-xs text-[#EFE8DD]">
              <thead className="bg-[#303841] text-[#76ABAE] uppercase font-bold text-[10px] tracking-wider border-b border-[#76ABAE]/20">
                <tr>
                  <th className="py-3 px-4">Shop Name / ID</th>
                  <th className="py-3 px-4">Owner</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Prints Done</th>
                  <th className="py-3 px-4 text-right">Scans Done</th>
                  <th className="py-3 px-4 text-right">Revenue</th>
                  <th className="py-3 px-4 text-center">Waiting</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#76ABAE]/10">
                {filteredShops.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-8 text-center text-[#EFE8DD]/50">
                      No shops found matching "{searchQuery}"
                    </td>
                  </tr>
                ) : (
                  filteredShops.map((shop: AdminShopItem) => (
                    <tr key={shop.shop_id} className="hover:bg-[#303841]/50 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-bold text-[#EFE8DD] text-sm">{shop.shop_name}</span>
                          <span className="font-mono text-[11px] text-[#76ABAE]">id: {shop.shop_id}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex flex-col">
                          <span className="font-medium text-[#EFE8DD] flex items-center gap-1">
                            <UserCheck className="w-3 h-3 text-[#76ABAE]" /> {shop.owner_name || 'Counter Staff'}
                          </span>
                          {shop.owner_email && (
                            <span className="text-[10px] text-[#EFE8DD]/50">{shop.owner_email}</span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {shop.is_live ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                            Live Online
                          </span>
                        ) : (
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[#303841] text-[#EFE8DD]/50 border border-[#76ABAE]/20">
                            Offline
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-sky-400">
                        {shop.prints_count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-400">
                        {shop.scans_count}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono font-bold text-[#FF5722]">
                        ₹{Number(shop.revenue_amount || 0).toFixed(2)}
                      </td>
                      <td className="py-3.5 px-4 text-center font-mono">
                        {shop.pending_jobs > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/20 text-amber-400 border border-amber-500/30 animate-pulse">
                            {shop.pending_jobs} queue
                          </span>
                        ) : (
                          <span className="text-[#EFE8DD]/40 text-[11px]">0</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => window.open(`/upload?shop=${shop.shop_id}`, '_blank')}
                          className="h-7 px-2 text-[11px] text-[#76ABAE] hover:text-[#EFE8DD] hover:bg-[#303841] gap-1"
                          title="Open Customer Portal for this Shop"
                        >
                          <ExternalLink className="w-3 h-3" /> Test Portal
                        </Button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* 4. REAL-TIME PLATFORM ACTIVITY STREAM */}
        {analytics?.recent_activity && analytics.recent_activity.length > 0 && (
          <section className="bg-[#252c34] border border-[#76ABAE]/20 rounded-2xl p-5 flex flex-col gap-4 shadow-sm mb-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-sky-400" />
                <h2 className="text-sm font-bold text-[#EFE8DD]">Live Global Activity Feed (Last 50 Jobs)</h2>
              </div>
              <span className="text-[11px] text-[#EFE8DD]/50">Direct from Cloudflare D1</span>
            </div>

            <div className="flex flex-col gap-2 max-h-96 overflow-y-auto pr-1">
              {analytics.recent_activity.map(job => (
                <div
                  key={job.id}
                  className="p-3 rounded-xl bg-[#303841]/60 border border-[#76ABAE]/15 flex items-center justify-between gap-4 text-xs hover:border-[#76ABAE]/40 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`p-2 rounded-lg shrink-0 ${
                        job.is_card ? 'bg-emerald-500/15 text-emerald-400' : 'bg-sky-500/15 text-sky-400'
                      }`}
                    >
                      {job.is_card ? <Scan className="w-4 h-4" /> : <Printer className="w-4 h-4" />}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#EFE8DD] truncate">{job.customer_name}</span>
                        <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-[#252c34] text-[#76ABAE] border border-[#76ABAE]/20">
                          {job.shop_id}
                        </span>
                        {job.is_card ? (
                          <span className="text-[10px] font-semibold text-emerald-400 bg-emerald-500/10 px-1.5 py-0.5 rounded">
                            ID Scan
                          </span>
                        ) : (
                          <span className="text-[10px] font-semibold text-sky-400 bg-sky-500/10 px-1.5 py-0.5 rounded">
                            {job.color_mode === 'color' ? 'Color Print' : 'B&W Print'}
                          </span>
                        )}
                      </div>
                      <span className="text-[11px] text-[#EFE8DD]/50 truncate">{job.file_name}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 shrink-0">
                    <div className="flex flex-col items-end">
                      <span className="font-mono font-bold text-[#FF5722]">
                        {job.total_price > 0 ? `₹${job.total_price.toFixed(2)}` : 'Standard'}
                      </span>
                      <span className="text-[10px] text-[#EFE8DD]/40">
                        {job.pages}p × {job.copies}c
                      </span>
                    </div>

                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                        job.status === 'printed'
                          ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                          : job.status === 'rejected'
                          ? 'bg-red-500/15 text-red-400 border border-red-500/30'
                          : 'bg-amber-500/15 text-amber-400 border border-amber-500/30'
                      }`}
                    >
                      {job.status}
                    </span>

                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => openAdminPreview(job)}
                      className="h-7 px-2.5 text-[11px] border-[#76ABAE]/30 bg-[#252c34] text-[#EFE8DD] hover:bg-[#303841] gap-1"
                    >
                      <Eye className="w-3 h-3 text-[#76ABAE]" /> Preview &amp; Print
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      {/* Admin Portal Preview & Print Modal */}
      {adminPreviewJob && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setAdminPreviewJob(null)}
        >
          <div
            className="bg-[#252c34] border border-[#76ABAE]/30 rounded-2xl shadow-2xl w-full max-w-4xl h-[85vh] overflow-hidden flex flex-col"
            onClick={e => e.stopPropagation()}
          >
            <div className="px-5 py-3.5 border-b border-[#76ABAE]/20 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-[#EFE8DD] truncate">{adminPreviewJob.file_name}</h3>
                <span className="text-[11px] text-[#76ABAE]">
                  {adminPreviewJob.customer_name} · Shop: {adminPreviewJob.shop_id} · {adminPreviewJob.pages}p × {adminPreviewJob.copies}c
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {adminPreviewUrl && (
                  <>
                    <Button
                      size="sm"
                      onClick={handleAdminPrint}
                      className="h-8 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5"
                    >
                      <Printer className="w-3.5 h-3.5" /> Print Document
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => window.open(adminPreviewUrl, '_blank')}
                      className="h-8 px-3 text-xs border-[#76ABAE]/30 text-[#EFE8DD] hover:bg-[#303841] gap-1"
                    >
                      <ExternalLink className="w-3.5 h-3.5" /> Chrome View
                    </Button>
                  </>
                )}
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setAdminPreviewJob(null)}
                  className="h-8 w-8 text-[#EFE8DD]/70 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="flex-1 bg-[#1e2329] p-4 flex items-center justify-center overflow-auto">
              {adminPreviewLoading ? (
                <div className="flex flex-col items-center gap-2 text-xs text-[#EFE8DD]/70">
                  <Loader2 className="w-6 h-6 animate-spin text-[#76ABAE]" />
                  <span>Loading document from R2…</span>
                </div>
              ) : adminPreviewError ? (
                <div className="text-center max-w-sm p-6 rounded-xl bg-[#303841] border border-red-500/30">
                  <AlertCircle className="w-8 h-8 text-amber-400 mx-auto mb-2" />
                  <p className="text-xs text-[#EFE8DD]">{adminPreviewError}</p>
                </div>
              ) : adminPreviewUrl ? (
                adminPreviewJob.file_name.toLowerCase().endsWith('.pdf') ? (
                  <iframe
                    ref={el => { adminIframeRef.current = el }}
                    src={adminPreviewUrl}
                    title="Admin Document Preview"
                    className="w-full h-full rounded-xl border border-white/10 bg-white"
                  />
                ) : (
                  <img
                    src={adminPreviewUrl}
                    alt={adminPreviewJob.file_name}
                    className="max-h-full max-w-full object-contain rounded-xl bg-white p-2"
                  />
                )
              ) : null}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
