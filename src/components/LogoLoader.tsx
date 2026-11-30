import React from 'react'

interface LogoLoaderProps {
  size?: number
  label?: string
  labelClassName?: string
}

export const LogoLoader: React.FC<LogoLoaderProps> = ({
  size = 160,
  label,
  labelClassName = 'text-xs font-semibold tracking-wider uppercase text-slate-400',
}) => {
  const iconBox = Math.round(size * 0.62)
  const ringSize = Math.round(size * 0.82)
  return (
    <div className="flex flex-col items-center justify-center gap-4">
      <div style={{ width: size, height: size }} className="relative flex items-center justify-center">
        <div
          style={{ width: ringSize, height: ringSize }}
          className="absolute rounded-full border-2 border-[#FF5722]/25 border-t-[#FF5722] animate-spin"
        />
        <div
          style={{ width: iconBox, height: iconBox }}
          className="relative rounded-2xl bg-white shadow-lg ring-1 ring-slate-200/80 p-2 flex items-center justify-center animate-pulse"
        >
          <img
            src="/logo.png"
            alt="AuraPrint"
            className="w-full h-full object-contain rounded-xl"
          />
        </div>
      </div>
      {label && <div className={labelClassName}>{label}</div>}
    </div>
  )
}
