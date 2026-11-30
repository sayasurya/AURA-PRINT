import React, { useState } from 'react'
import { Mail, Send, CheckCircle2, ShieldCheck, Terminal, BookOpen } from 'lucide-react'
import { SiteLayout } from '../components/SiteLayout'
import { siteConfig } from '../config/siteConfig'

export default function HelpPage() {
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [message, setMessage] = useState('')
  const [sent, setSent] = useState(false)

  const handleContactSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (!name.trim() || !message.trim()) return
    const subject = encodeURIComponent(`AuraPrint Support Request from ${name.trim()}`)
    const body = encodeURIComponent(`Name: ${name.trim()}\nEmail: ${email.trim() || 'Not provided'}\n\nMessage:\n${message.trim()}`)
    window.location.href = `mailto:${siteConfig.creator.email}?subject=${subject}&body=${body}`
    setSent(true)
  }

  return (
    <SiteLayout activePath="/help">
      <section className="bg-[#EFE8DD] pt-16 pb-20">
        <div className="mx-auto max-w-4xl px-4 sm:px-6">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-wider text-[#FF5722]">Help &amp; Support</p>
            <h1 className="mt-2 text-4xl font-bold tracking-tight text-[#303841]">
              How can we help?
            </h1>
            <p className="mt-3 text-base text-[#303841]/75">
              Quick troubleshooting guides and direct assistance for AuraPrint.
            </p>
          </div>

          {/* Quick Contact + Support Desk */}
          <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-5">
            <div className="md:col-span-3 rounded-3xl border border-[#76ABAE]/20 bg-white/80 p-7 shadow-sm">
              <h2 className="text-lg font-bold text-[#303841]">Send a Support Message</h2>
              <p className="mt-1 text-xs text-[#303841]/70">
                Report a bug, request a feature, or ask for print shop setup assistance.
              </p>

              {sent ? (
                <div className="mt-6 rounded-2xl bg-[#76ABAE]/15 border border-[#76ABAE]/30 p-5 text-sm text-[#303841] flex items-start gap-3">
                  <CheckCircle2 className="h-5 w-5 shrink-0 text-[#76ABAE] mt-0.5" />
                  <div>
                    <p className="font-bold">Email draft opened!</p>
                    <p className="mt-1 text-xs">
                      You can also reach us directly at <span className="font-semibold text-[#FF5722]">{siteConfig.creator.email}</span>.
                    </p>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleContactSubmit} className="mt-5 space-y-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#303841] mb-1">Your Name</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={e => setName(e.target.value)}
                      placeholder="e.g. Rahul Sharma"
                      className="w-full rounded-xl border border-[#76ABAE]/40 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5722]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#303841] mb-1">Your Email (Optional)</label>
                    <input
                      type="email"
                      value={email}
                      onChange={e => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className="w-full rounded-xl border border-[#76ABAE]/40 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5722]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#303841] mb-1">Message</label>
                    <textarea
                      required
                      rows={4}
                      value={message}
                      onChange={e => setMessage(e.target.value)}
                      placeholder="Describe your question or issue…"
                      className="w-full rounded-xl border border-[#76ABAE]/40 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#FF5722]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-xl bg-[#FF5722] px-6 py-2.5 text-xs font-bold text-white hover:bg-[#E64A19] transition-colors shadow-sm"
                  >
                    <Send className="h-3.5 w-3.5" />
                    Send Message
                  </button>
                </form>
              )}
            </div>

            <div className="md:col-span-2 rounded-3xl bg-[#303841] p-7 text-[#EFE8DD] flex flex-col justify-between shadow-md">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-[#FF5722]">Technical Support</p>
                <h2 className="mt-2 text-2xl font-bold">AuraPrint Helpdesk</h2>
                <p className="mt-1 text-xs text-[#76ABAE]">Enterprise &amp; Counter Support</p>
                <p className="mt-4 text-xs leading-relaxed text-[#EFE8DD]/80">
                  AuraPrint is built for high-throughput photocopy shops, cyber cafes, and service counters to eliminate WhatsApp print queues and cable bottlenecks.
                </p>
              </div>
              <div className="mt-6 space-y-3 text-xs">
                <a href={`mailto:${siteConfig.creator.email}`} className="flex items-center gap-2 text-[#EFE8DD] hover:text-[#FF5722] transition-colors">
                  <Mail className="h-4 w-4 text-[#FF5722]" />
                  {siteConfig.creator.email}
                </a>
                <div className="flex items-center gap-2 text-[#EFE8DD]/80">
                  <ShieldCheck className="h-4 w-4 text-[#76ABAE]" />
                  Zero telemetry &amp; client-side privacy
                </div>
                <div className="flex items-center gap-2 text-[#EFE8DD]/80">
                  <Terminal className="h-4 w-4 text-[#76ABAE]" />
                  Direct Windows spooler &amp; mDNS relay
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </SiteLayout>
  )
}
