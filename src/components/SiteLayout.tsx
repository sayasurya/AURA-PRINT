import React, { useState } from 'react'
import { Menu, X } from 'lucide-react'
import { navigateTo, siteConfig } from '../config/siteConfig'

interface SiteLayoutProps {
  children: React.ReactNode
  activePath?: string
}

const NAV_ITEMS = [
  { label: 'Tools', path: '/tools' },
  { label: 'Download', path: '/download' },
  { label: 'Guides', path: '/guides' },
  { label: 'Help', path: '/help' },
]

export const SiteLayout: React.FC<SiteLayoutProps> = ({ children, activePath = '/' }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const go = (path: string) => {
    setMobileMenuOpen(false)
    navigateTo(path)
  }

  return (
    <div className="min-h-screen bg-[#EFE8DD] text-[#303841] antialiased selection:bg-[#FF5722] selection:text-white flex flex-col">
      {/* Hallmark crafted Sticky Header */}
      <header className="sticky top-0 z-50 border-b border-[#76ABAE]/20 bg-[#EFE8DD]/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <button
            type="button"
            onClick={() => go('/')}
            className="flex items-center gap-3 text-left group"
          >
            <img
              src="/logo.png"
              alt="AuraPrint Logo"
              className="h-8 w-8 rounded-xl object-contain shadow-sm ring-1 ring-[#303841]/10 group-hover:scale-105 transition-transform"
            />
            <span className="text-base font-bold tracking-tight text-[#303841]">
              {siteConfig.brandName}
            </span>
          </button>

          {/* Desktop Center Nav */}
          <nav className="hidden md:flex items-center gap-8">
            {NAV_ITEMS.map(item => {
              const isActive = activePath.startsWith(item.path)
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => go(item.path)}
                  className={`text-xs font-semibold uppercase tracking-wider transition-colors ${
                    isActive
                      ? 'text-[#FF5722] border-b-2 border-[#FF5722] pb-0.5'
                      : 'text-[#303841]/75 hover:text-[#303841]'
                  }`}
                >
                  {item.label}
                </button>
              )
            })}
          </nav>

          {/* Right CTA + Mobile Menu Toggle */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => go('/shop-panel')}
              className="hidden sm:inline-flex items-center rounded-xl bg-[#303841] px-4 py-2 text-xs font-semibold text-[#EFE8DD] transition-all hover:bg-[#222831] hover:text-white active:scale-[0.98] shadow-sm"
            >
              Shopkeeper Portal
            </button>
            <button
              type="button"
              aria-label="Toggle Menu"
              onClick={() => setMobileMenuOpen(v => !v)}
              className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-xl border border-[#76ABAE]/30 text-[#303841]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#76ABAE]/20 bg-[#EFE8DD] px-4 py-4 space-y-1">
            {NAV_ITEMS.map(item => (
              <button
                key={item.path}
                type="button"
                onClick={() => go(item.path)}
                className={`block w-full rounded-xl px-3 py-2.5 text-left text-sm font-semibold ${
                  activePath.startsWith(item.path)
                    ? 'bg-[#76ABAE]/20 text-[#FF5722]'
                    : 'text-[#303841] hover:bg-[#76ABAE]/10'
                }`}
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => go('/shop-panel')}
              className="mt-3 block w-full rounded-xl bg-[#FF5722] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#E64A19]"
            >
              Shopkeeper Portal
            </button>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Aesthetic Footer */}
      <footer className="border-t border-[#76ABAE]/20 bg-[#303841] text-[#EFE8DD]/80">
        <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
          <div className="grid grid-cols-2 gap-8 sm:grid-cols-4 pb-10 border-b border-[#76ABAE]/20">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5722] mb-3">Product</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/')} className="hover:text-white">Home</button></li>
                <li><button type="button" onClick={() => go('/download')} className="hover:text-white">Download Desktop App</button></li>
                <li><button type="button" onClick={() => go('/shop-panel')} className="hover:text-white">Shopkeeper Portal</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#76ABAE] mb-3">Free Tools</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-white">ID Card A4 Sheet Maker</button></li>
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-white">Passport Photo Grid Maker</button></li>
                <li><button type="button" onClick={() => go('/tools')} className="hover:text-white">Image to PDF &amp; Compressor</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#76ABAE] mb-3">Resources</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/guides')} className="hover:text-white">Printing Guides</button></li>
                <li><button type="button" onClick={() => go('/help')} className="hover:text-white">Help &amp; Troubleshooting</button></li>
                <li><button type="button" onClick={() => go('/about')} className="hover:text-white">About AuraPrint</button></li>
              </ul>
            </div>
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#FF5722] mb-3">Legal &amp; Support</h3>
              <ul className="space-y-2 text-xs">
                <li><button type="button" onClick={() => go('/privacy-policy')} className="hover:text-white">Privacy Policy</button></li>
                <li><button type="button" onClick={() => go('/terms')} className="hover:text-white">Terms of Service</button></li>
                <li>
                  <a href={`mailto:${siteConfig.creator.email}`} className="hover:text-white">
                    {siteConfig.creator.email}
                  </a>
                </li>
              </ul>
            </div>
          </div>

          <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#EFE8DD]/70">
            <p>
              © {new Date().getFullYear()} {siteConfig.brandName}. Zero cables. Zero drivers. Instant wireless print relay.
            </p>
            <div className="flex flex-wrap items-center gap-5">
              <a href={siteConfig.github.releasesPageUrl} target="_blank" rel="noreferrer" className="hover:text-white">
                Release Notes
              </a>
              <a href={`mailto:${siteConfig.creator.email}`} className="hover:text-white">
                Support
              </a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
