'use client'

import { useLocale } from 'next-intl'
import { routing, usePathname, useRouter } from '@/i18n/routing'
import { useTransition } from 'react'

export default function LangSwitcher() {
  const locale = useLocale()
  const router = useRouter()
  const pathname = usePathname()
  const [isPending, startTransition] = useTransition()

  function onSelectChange(nextLocale: string) {
    startTransition(() => {
      router.replace(pathname, { locale: nextLocale })
    })
  }

  return (
    <div className="flex gap-4 p-4">
      {routing.locales.map((l: string) => (
        <button
          key={l}
          onClick={() => onSelectChange(l)}
          disabled={isPending || locale === l}
          className={`px-3 py-1 rounded ${
            locale === l ? 'bg-blue-600 text-white' : 'bg-gray-200 text-black'
          }`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </div>
  )
}
