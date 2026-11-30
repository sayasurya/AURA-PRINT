import React from 'react'
import { QrCode, ScanLine, ShieldCheck, Printer, ArrowRight, Sparkles, Mail, CheckCircle2, Smartphone, Monitor } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { AdBanner } from '../components/AdBanner'
import { navigateTo, siteConfig } from '../config/siteConfig'

export default function HomePage() {
  return (
    <SiteLayout activePath="/">
      {/* Asymmetric Split Hero */}
      <section className="bg-[#EFE8DD] pt-14 pb-20 sm:pt-20 sm:pb-24 border-b border-[#76ABAE]/25">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          {/* Left Column: Editorial Headline + Direct Actions */}
          <div className="lg:col-span-7 flex flex-col items-start text-left">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#76ABAE]/40 bg-white/80 px-3.5 py-1 text-xs font-semibold text-[#303841]">
              <Printer className="h-3.5 w-3.5 text-[#FF5722]" />
              Wireless Counter Print Hub
            </span>

            <h1 className="mt-5 text-4xl font-extrabold tracking-tight text-[#303841] sm:text-5xl lg:text-[3.4rem] lg:leading-[1.08]">
              Print from anywhere in the shop.
              <span className="block text-[#FF5722] mt-1.5">
                Zero cables. Zero clutter.
              </span>
            </h1>

            <p className="mt-5 max-w-xl text-base leading-relaxed text-[#303841]/80 sm:text-lg">
              Customers scan your counter QR code, align ID cards or PDFs on their phone, and send jobs straight to your shop printer without sharing WhatsApp numbers or Wi-Fi passwords.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full sm:w-auto">
              <button
                type="button"
                onClick={() => navigateTo('/download')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#FF5722] px-7 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#E64A19]"
              >
                Download Desktop App
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => navigateTo('/tools')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#303841]/20 bg-white px-7 py-3.5 text-sm font-bold text-[#303841] transition-colors hover:bg-[#303841]/5"
              >
                <Sparkles className="h-4 w-4 text-[#76ABAE]" />
                Open Free Print Tools
              </button>
            </div>
          </div>

          {/* Right Column: Live Counter Flow Card */}
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-[#303841] text-[#EFE8DD] p-6 sm:p-8 shadow-xl border border-[#76ABAE]/30 flex flex-col gap-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <h2 className="text-base font-bold text-[#EFE8DD]">How your counter works</h2>
                  <p className="text-xs text-[#EFE8DD]/65 mt-0.5">Three simple steps for every walk-in customer</p>
                </div>
                <span className="rounded-lg bg-[#76ABAE]/20 text-[#76ABAE] px-2.5 py-1 text-xs font-semibold">
                  30 sec setup
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {[
                  {
                    step: '1',
                    title: 'Customer scans your counter QR',
                    desc: 'Opens instantly in Chrome or Safari. No app download required.',
                    icon: Smartphone,
                  },
                  {
                    step: '2',
                    title: 'Preview, bill, and customize',
                    desc: 'Review pages, set copies or 2-sided printing, and track Cash or UPI.',
                    icon: Monitor,
                  },
                  {
                    step: '3',
                    title: 'One-click print and auto-delete',
                    desc: 'Prints to B&W or Color printers and wipes customer files automatically.',
                    icon: CheckCircle2,
                  },
                ].map(item => {
                  const Icon = item.icon
                  return (
                    <div key={item.step} className="flex items-start gap-3.5">
                      <div className="h-9 w-9 rounded-xl bg-[#FF5722] text-white font-bold text-sm flex items-center justify-center shrink-0">
                        {item.step}
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-[#EFE8DD] flex items-center gap-1.5">
                          <Icon className="h-3.5 w-3.5 text-[#76ABAE] shrink-0" />
                          <span>{item.title}</span>
                        </h3>
                        <p className="text-xs text-[#EFE8DD]/70 mt-0.5 leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities Grid */}
      <section className="py-16 sm:py-20 bg-white">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="mb-10 max-w-2xl">
            <h2 className="text-3xl font-bold tracking-tight text-[#303841] sm:text-4xl">
              Built for busy print counters.
            </h2>
            <p className="mt-2.5 text-sm sm:text-base text-[#303841]/75">
              Every tool a print studio, Xerox shop, or CSC center uses daily — organized in one clean workspace.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {[
              {
                title: 'QR Scan-to-Print',
                desc: 'Place one permanent QR standee on your counter. Works on Android, iPhone, and laptops.',
                icon: QrCode,
                accent: 'bg-[#FF5722] text-white',
              },
              {
                title: 'Smart ID Auto-Crop',
                desc: 'Straightens and aligns Aadhaar, PAN, and Voter IDs onto exact CR80 A4 sheets.',
                icon: ScanLine,
                accent: 'bg-[#303841] text-[#EFE8DD]',
              },
              {
                title: 'Dual Printer Routing',
                desc: 'Send B&W jobs to your Laser printer and Color jobs to your InkTank automatically.',
                icon: Printer,
                accent: 'bg-[#76ABAE] text-white',
              },
              {
                title: 'Auto-Purge Privacy',
                desc: 'Deletes temporary cloud documents immediately after printing so customer files stay private.',
                icon: ShieldCheck,
                accent: 'bg-[#EFE8DD] text-[#303841]',
              },
            ].map(card => {
              const Icon = card.icon
              return (
                <div
                  key={card.title}
                  className="rounded-2xl border border-[#76ABAE]/25 bg-[#EFE8DD]/35 p-6 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className={`inline-flex h-11 w-11 items-center justify-center rounded-xl ${card.accent}`}>
                      <Icon className="h-5 w-5" />
                    </div>
                    <h3 className="mt-4 text-lg font-bold text-[#303841]">{card.title}</h3>
                    <p className="mt-2 text-xs sm:text-sm leading-relaxed text-[#303841]/75">{card.desc}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Free Counter Tools Strip */}
      <section className="bg-[#EFE8DD]/55 py-16 sm:py-20 border-t border-[#76ABAE]/20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#303841]">
                Free Browser Print Tools
              </h2>
              <p className="mt-1.5 text-sm text-[#303841]/75">
                Runs privately inside your browser with instant 300 DPI PDF and JPG downloads.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('/tools')}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#303841] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#222831] transition-colors shrink-0"
            >
              Open All Tools <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
            {[
              {
                title: 'Aadhaar & ID Card A4 Maker',
                desc: 'Place front and back photos in exact CR80 (85.6 × 54 mm) size on one A4 sheet.',
                tag: 'High Precision',
              },
              {
                title: 'Passport Photo Grid Maker',
                desc: 'Generate 6, 8, or 12 crisp 3.5 × 4.5 cm passport photos with cut guides on A4 or 4×6.',
                tag: '300 DPI Export',
              },
              {
                title: 'Image to PDF & Compressor',
                desc: 'Combine multiple scanned photos into one PDF or compress files for online portals.',
                tag: 'Multi-Page PDF',
              },
            ].map(tool => (
              <button
                key={tool.title}
                type="button"
                onClick={() => navigateTo('/tools')}
                className="text-left rounded-2xl bg-white border border-[#76ABAE]/30 p-6 shadow-sm transition-colors hover:border-[#FF5722]"
              >
                <span className="inline-block rounded-md bg-[#76ABAE]/15 border border-[#76ABAE]/30 px-2.5 py-0.5 text-xs font-semibold text-[#303841]">
                  {tool.tag}
                </span>
                <h3 className="mt-3 text-lg font-bold text-[#303841]">{tool.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-[#303841]/75">{tool.desc}</p>
              </button>
            ))}
          </div>

          <AdBanner className="mt-10" />
        </div>
      </section>

      {/* Support Footer Card */}
      <section className="bg-white py-14 border-t border-[#76ABAE]/20">
        <div className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="rounded-3xl bg-[#303841] text-[#EFE8DD] p-8 sm:p-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
            <div>
              <h2 className="text-2xl font-bold tracking-tight">Ready to upgrade your print counter?</h2>
              <p className="mt-1.5 text-sm text-[#EFE8DD]/75">
                Download AuraPrint for Windows or reach out to our helpdesk for shop onboarding.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={() => navigateTo('/download')}
                className="inline-flex items-center gap-2 rounded-xl bg-[#FF5722] px-5 py-2.5 text-xs font-bold text-white hover:bg-[#E64A19] transition-colors"
              >
                Get Windows App
              </button>
              <a
                href={`mailto:${siteConfig.creator.email}`}
                className="inline-flex items-center gap-2 rounded-xl border border-white/20 bg-white/10 px-5 py-2.5 text-xs font-bold text-[#EFE8DD] hover:bg-white/20 transition-colors"
              >
                <Mail className="h-3.5 w-3.5" />
                Contact Helpdesk
              </a>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  )
}
