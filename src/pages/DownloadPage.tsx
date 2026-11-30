import React, { useEffect, useState } from 'react'
import { Download, Monitor, Laptop, CheckCircle2, ExternalLink, ArrowRight } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'
import { siteConfig } from '../config/siteConfig'

interface ReleaseInfo {
  version: string
  publishedAt: string
  notes: string
  windowsUrl: string
  macUrl: string
  releasePageUrl: string
}

export default function DownloadPage() {
  const [release, setRelease] = useState<ReleaseInfo>({
    version: siteConfig.github.fallbackVersion,
    publishedAt: '',
    notes: 'Includes Dual Printer Routing, 4×6 Photo & Legal support, Instant QR Counter Portal, and Auto-Purge Privacy.',
    windowsUrl: siteConfig.github.fallbackWindowsUrl,
    macUrl: siteConfig.github.fallbackMacUrl,
    releasePageUrl: siteConfig.github.releasesPageUrl,
  })
  const [previousReleases, setPreviousReleases] = useState<ReleaseInfo[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetch(siteConfig.github.releasesListApiUrl)
      .then(res => (res.ok ? res.json() : null))
      .then((list: Array<{
        tag_name?: string
        published_at?: string
        body?: string
        html_url?: string
        draft?: boolean
        assets?: Array<{ name: string; browser_download_url: string }>
      }> | null) => {
        if (!active || !Array.isArray(list)) return
        const published = list.filter(r => !r.draft)
        if (published.length === 0) return

        const mapRelease = (data: (typeof published)[number]): ReleaseInfo => {
          const assets = Array.isArray(data.assets) ? data.assets : []
          const winAsset = assets.find(a => /\.(exe|msi)$/i.test(a.name))
          const macAsset = assets.find(a => /\.(dmg|app\.tar\.gz)$/i.test(a.name))
          return {
            version: data.tag_name || siteConfig.github.fallbackVersion,
            publishedAt: data.published_at ? new Date(data.published_at).toLocaleDateString() : '',
            notes: data.body ? String(data.body).slice(0, 600) : release.notes,
            windowsUrl: winAsset?.browser_download_url || data.html_url || siteConfig.github.fallbackWindowsUrl,
            macUrl: macAsset?.browser_download_url || data.html_url || siteConfig.github.fallbackMacUrl,
            releasePageUrl: data.html_url || siteConfig.github.releasesPageUrl,
          }
        }

        const mapped = published.map(mapRelease)
        setRelease(mapped[0])
        setPreviousReleases(mapped.slice(1))
      })
      .catch(() => {
        // Keep fallback values cleanly
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <SiteLayout activePath="/download">
      <section className="bg-[#EFE8DD] pt-16 pb-20 border-b border-[#76ABAE]/20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#76ABAE]/30 bg-white/70 px-4 py-1 text-xs font-semibold uppercase tracking-wider text-[#303841] shadow-sm">
            <span className="h-2 w-2 rounded-full bg-[#FF5722]" />
            {loading ? 'Checking latest release…' : `Version: ${release.version}`}
            {release.publishedAt && <span className="text-[#303841]/60">· {release.publishedAt}</span>}
          </span>

          <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#303841] sm:text-5xl">
            AuraPrint Desktop Engine
          </h1>
          <p className="mx-auto mt-4 max-w-2xl text-base text-[#303841]/80 leading-relaxed">
            Turn any Windows or macOS counter PC into a zero-cable, QR-powered wireless print hub in under 2 minutes.
          </p>

          {/* Windows & macOS Download Cards */}
          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 text-left">
            <div className="rounded-3xl border border-[#76ABAE]/30 bg-white p-8 sm:p-9 shadow-sm flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#FF5722] text-white shadow-sm">
                  <Monitor className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-bold text-[#303841]">Windows 10 / 11</h2>
                <p className="mt-2 text-sm text-[#303841]/80 leading-relaxed">
                  64-bit Installer (.exe) with bundled silent PDF &amp; photo spool engine. Native USB, Wi-Fi, and Windows spooler integration.
                </p>
              </div>
              <a
                href={release.windowsUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5722] px-6 py-3.5 text-sm font-bold text-white hover:bg-[#E64A19] transition-colors shadow-sm"
              >
                <Download className="h-4 w-4" />
                Download for Windows ({release.version})
              </a>
            </div>

            <div className="rounded-3xl border border-[#76ABAE]/30 bg-[#303841] p-8 sm:p-9 text-[#EFE8DD] shadow-md flex flex-col justify-between transition-transform duration-200 hover:-translate-y-0.5">
              <div>
                <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#76ABAE]/20 text-[#76ABAE]">
                  <Laptop className="h-6 w-6" />
                </div>
                <h2 className="mt-5 text-2xl font-bold">macOS (Apple Silicon &amp; Intel)</h2>
                <p className="mt-2 text-sm text-[#EFE8DD]/80 leading-relaxed">
                  Universal Disk Image (.dmg) for macOS 12 Monterey and newer. Native AirPrint &amp; CUPS printer relay support.
                </p>
              </div>
              <a
                href={release.macUrl}
                target="_blank"
                rel="noreferrer"
                className="mt-8 inline-flex items-center justify-center gap-2 rounded-xl bg-[#76ABAE] px-6 py-3.5 text-sm font-bold text-[#303841] hover:bg-[#8DBEC0] transition-colors shadow-sm"
              >
                <Download className="h-4 w-4" />
                Download for macOS ({release.version})
              </a>
            </div>
          </div>

          <div className="mt-8">
            <a
              href={release.releasePageUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF5722] hover:underline"
            >
              View all releases &amp; checksums on GitHub <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {previousReleases.length > 0 && (
            <div className="mt-10 mx-auto max-w-3xl rounded-2xl border border-[#76ABAE]/25 bg-white/80 p-5 text-left shadow-sm">
              <div className="flex items-center justify-between gap-2 mb-3">
                <h3 className="text-sm font-bold text-[#303841]">Previous Releases (Rollback)</h3>
                <span className="text-xs text-[#303841]/60">Downgrade anytime if needed</span>
              </div>
              <div className="space-y-2">
                {previousReleases.map(prev => (
                  <div
                    key={prev.version}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#76ABAE]/15 bg-[#EFE8DD]/40 px-3.5 py-2.5 text-xs"
                  >
                    <div>
                      <span className="font-mono font-bold text-[#303841]">{prev.version}</span>
                      {prev.publishedAt && <span className="ml-2 text-[#303841]/60">{prev.publishedAt}</span>}
                    </div>
                    <div className="flex items-center gap-2">
                      <a
                        href={prev.windowsUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-[#303841] px-2.5 py-1 font-semibold text-white hover:bg-[#3A444F]"
                      >
                        Windows
                      </a>
                      <a
                        href={prev.macUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-lg bg-[#76ABAE] px-2.5 py-1 font-semibold text-[#303841] hover:bg-[#8DBEC0]"
                      >
                        macOS
                      </a>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </section>

      {/* 3-Step Setup + System Requirements */}
      <section className="bg-[#EFE8DD]/40 py-16">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 grid grid-cols-1 gap-8 md:grid-cols-2">
          <div className="rounded-3xl bg-white border border-[#76ABAE]/20 p-8 shadow-sm">
            <h3 className="text-xl font-bold text-[#303841]">3-Step Counter Setup</h3>
            <ol className="mt-6 space-y-4 text-sm text-[#303841]/80">
              <li className="flex gap-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#FF5722] text-xs font-bold text-white">1</span>
                <span><strong className="text-[#303841]">Install &amp; Launch:</strong> Run the AuraPrint installer on your counter PC and map your B&amp;W and Color printers.</span>
              </li>
              <li className="flex gap-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#76ABAE] text-xs font-bold text-[#303841]">2</span>
                <span><strong className="text-[#303841]">Print QR Standee:</strong> Click &ldquo;Print QR Standee&rdquo; inside the app and display it at the counter.</span>
              </li>
              <li className="flex gap-3.5">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#303841] text-xs font-bold text-white">3</span>
                <span><strong className="text-[#303841]">Accept &amp; Print:</strong> Customers scan, crop documents, and print jobs arrive directly in your queue.</span>
              </li>
            </ol>
          </div>

          <div className="rounded-3xl bg-white border border-[#76ABAE]/20 p-8 shadow-sm">
            <h3 className="text-xl font-bold text-[#303841]">System Requirements</h3>
            <ul className="mt-6 space-y-3.5 text-sm text-[#303841]/80">
              {[
                'Windows 10 / Windows 11 (64-bit) or macOS 12+',
                'Any Canon, HP, Epson, Brother, or Ricoh USB / Wi-Fi / LAN printer',
                '4 GB RAM and 150 MB free disk space',
                'Internet connection for Cloud QR orders (Local LAN works offline too)',
              ].map(req => (
                <li key={req} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#76ABAE]" />
                  <span>{req}</span>
                </li>
              ))}
            </ul>

            <div className="mt-6 rounded-2xl bg-[#EFE8DD] border border-[#76ABAE]/30 p-4">
              <p className="text-xs font-bold text-[#303841]">Release Highlights ({release.version})</p>
              <p className="mt-1 text-xs leading-relaxed text-[#303841]/80 whitespace-pre-line">{release.notes}</p>
            </div>
          </div>
        </div>

        <AdBanner className="mt-12 px-4" />
      </section>
    </SiteLayout>
  )
}
