'use client'

import React, { useState, useEffect, useMemo } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

// UI Components (Minimal for POS)
const Card = ({ children, className = '' }: any) => (
  <div
    className={`bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl shadow-xl ${className}`}
  >
    {children}
  </div>
)

export default function POSPage() {
  const params = useParams()
  const locale = params?.locale || 'en'
  const isAr = locale === 'ar'

  const [products, setProducts] = useState<any[]>([])
  const [cart, setCart] = useState<any[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [processing, setProcessing] = useState(false)
  const [settings, setSettings] = useState<any>(null)
  const [client, setClient] = useState<any>(null)
  const [treasury, setTreasury] = useState<any>(null)
  const [showSuccess, setShowSuccess] = useState(false)
  const [lastInvoiceId, setLastInvoiceId] = useState('')

  // Labels
  const t = {
    pos: isAr ? 'نقطة البيع' : 'Point of Sale',
    search: isAr ? 'بحث عن منتج...' : 'Search products...',
    cart: isAr ? 'السلة' : 'Cart',
    emptyCart: isAr ? 'السلة فارغة' : 'Cart is empty',
    total: isAr ? 'الإجمالي' : 'Total',
    subtotal: isAr ? 'المجموع' : 'Subtotal',
    tax: isAr ? 'الضريبة' : 'Tax',
    checkout: isAr ? 'دفع وطباعة' : 'Checkout & Print',
    success: isAr ? 'تمت العملية بنجاح!' : 'Transaction Successful!',
    close: isAr ? 'إغلاق' : 'Close',
    print: isAr ? 'طباعة الفاتورة' : 'Print Invoice',
    items: isAr ? 'أصناف' : 'items',
    qty: isAr ? 'كمية' : 'Qty',
    price: isAr ? 'سعر' : 'Price',
  }

  useEffect(() => {
    async function init() {
      try {
        setLoading(true)
        // 1. Fetch Products
        const prodRes = await fetch('/api/products?limit=100')
        const prodData = await prodRes.json()
        setProducts(prodData.docs || [])

        // 2. Fetch Settings
        const setRes = await fetch('/api/globals/settings')
        const setData = await setRes.json()
        setSettings(setData)

        // 3. Fetch Default Client (first one)
        const clientRes = await fetch('/api/clients?limit=1')
        const clientData = await clientRes.json()
        setClient(clientData.docs?.[0])

        // 4. Fetch Default Treasury (first one)
        const treasuryRes = await fetch('/api/treasuries?limit=1')
        const treasuryData = await treasuryRes.json()
        setTreasury(treasuryData.docs?.[0])
      } catch (err) {
        console.error('POS Init error:', err)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  const filteredProducts = useMemo(() => {
    if (!search) return products
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.sku?.toLowerCase().includes(search.toLowerCase()),
    )
  }, [search, products])

  const addToCart = (product: any) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      return [...prev, { product, quantity: 1, price: product.pricing?.salePrice || 0 }]
    })
  }

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.product.id === id) {
          const newQty = Math.max(1, item.quantity + delta)
          return { ...item, quantity: newQty }
        }
        return item
      }),
    )
  }

  const removeFromCart = (id: string) => {
    setCart((prev) => prev.filter((item) => item.product.id !== id))
  }

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.quantity, 0)
  const taxRate = settings?.defaultTaxRate || 0
  const taxAmount = (subtotal * taxRate) / 100
  const total = subtotal + taxAmount

  const handleCheckout = async () => {
    if (cart.length === 0 || processing) return
    if (!client || !treasury) {
      alert(
        isAr
          ? 'يرجى التأكد من وجود عميل وخزينة معرفة'
          : 'Please ensure a client and treasury are available',
      )
      return
    }

    setProcessing(true)
    try {
      const invoiceData = {
        client: client.id,
        currency: settings.baseCurrency || '',
        safe: treasury.id,
        paymentStatus: 'paid',
        items: cart.map((item) => ({
          product: item.product.id,
          quantity: item.quantity,
          priceAtTime: item.price,
          costAtTime: item.product.pricing?.purchasePrice || 0,
        })),
        total: total, // Hook will re-calculate but good to send
        invoiceNumber: 'AUTO',
      }

      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData),
      })

      if (res.ok) {
        const data = await res.json()
        setLastInvoiceId(data.doc.id)
        setShowSuccess(true)
        setCart([])
      } else {
        const err = await res.json()
        alert(
          isAr
            ? `خطأ: ${err.message || 'فشلت العملية'}`
            : `Error: ${err.message || 'Operation failed'}`,
        )
      }
    } catch (err) {
      console.error('Checkout error:', err)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div
      className="pos-container min-h-screen bg-[#0f172a] text-white p-4 font-sans selection:bg-purple-500/30"
      dir={isAr ? 'rtl' : 'ltr'}
    >
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-tr from-purple-600 to-blue-500 rounded-xl flex items-center justify-center font-bold text-xl shadow-lg shadow-purple-500/20">
            A
          </div>
          <h1 className="text-2xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-white to-gray-400">
            {t.pos}
          </h1>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right hidden sm:block">
            <div className="text-sm font-medium text-gray-400">
              {new Date().toLocaleDateString(locale)}
            </div>
            <div className="text-xs text-gray-500">{client?.name || 'Loading...'}</div>
          </div>
          <Link
            href={`/${locale}/admin`}
            className="bg-white/5 hover:bg-white/10 px-4 py-2 rounded-lg border border-white/10 transition-all"
          >
            {isAr ? 'الرئيسية' : 'Admin'}
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-120px)]">
        {/* Products Search & List */}
        <div className="lg:col-span-8 flex flex-col gap-4 overflow-hidden">
          <div className="relative">
            <input
              type="text"
              placeholder={t.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-white/5 border border-white/10 rounded-2xl py-4 px-6 text-lg focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all"
            />
            <div className="absolute right-6 top-1/2 -translate-y-1/2 text-gray-500">🔍</div>
          </div>

          <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 pb-4">
            {loading
              ? [1, 2, 3, 4, 5, 6].map((i) => (
                  <div key={i} className="h-48 bg-white/5 animate-pulse rounded-2xl" />
                ))
              : filteredProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => addToCart(product)}
                    className="group flex flex-col bg-white/5 hover:bg-white/10 border border-white/10 rounded-2xl p-4 text-left transition-all active:scale-95"
                  >
                    <div className="flex-1 mb-2">
                      <div className="text-xs font-semibold uppercase tracking-wider text-purple-400 mb-1">
                        {product.sku}
                      </div>
                      <div className="font-bold leading-tight group-hover:text-blue-400 transition-colors line-clamp-2">
                        {product.name}
                      </div>
                    </div>
                    <div className="flex justify-between items-end mt-4">
                      <div className="text-lg font-black text-white">
                        {product.pricing?.salePrice?.toLocaleString()}
                      </div>
                      <div className="text-[10px] text-gray-500 uppercase">
                        {settings?.baseCurrency?.code || 'EGP'}
                      </div>
                    </div>
                  </button>
                ))}
          </div>
        </div>

        {/* Cart Sidebar */}
        <div className="lg:col-span-4 flex flex-col h-full">
          <Card className="flex flex-col h-full border-white/20">
            <div className="p-6 border-bottom border-white/10 flex justify-between items-center">
              <h2 className="text-xl font-bold flex items-center gap-2">
                🛒 {t.cart}
                <span className="bg-purple-600 text-[10px] py-0.5 px-2 rounded-full">
                  {cart.length}
                </span>
              </h2>
              <button
                onClick={() => setCart([])}
                className="text-xs text-gray-500 hover:text-red-400"
              >
                Clear
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 flex flex-col gap-4">
              {cart.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center text-gray-500 gap-4 opacity-50">
                  <div className="text-6xl">🛍️</div>
                  <div>{t.emptyCart}</div>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.product.id} className="flex gap-4 items-center">
                    <div className="flex-1">
                      <div className="font-bold text-sm line-clamp-1">{item.product.name}</div>
                      <div className="text-xs text-gray-400">
                        {item.price.toLocaleString()} x {item.quantity}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 bg-white/5 rounded-lg p-1 border border-white/5">
                      <button
                        onClick={() => updateQty(item.product.id, -1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-md"
                      >
                        -
                      </button>
                      <span className="w-4 text-center text-sm font-bold">{item.quantity}</span>
                      <button
                        onClick={() => updateQty(item.product.id, 1)}
                        className="w-8 h-8 flex items-center justify-center hover:bg-white/10 rounded-md"
                      >
                        +
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.product.id)}
                      className="text-gray-500 hover:text-red-400"
                    >
                      ✕
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="p-6 bg-white/5 border-t border-white/10 rounded-b-2xl">
              <div className="flex justify-between text-sm text-gray-400 mb-2">
                <span>{t.subtotal}</span>
                <span>{subtotal.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-sm text-gray-400 mb-4">
                <span>
                  {t.tax} ({taxRate}%)
                </span>
                <span>{taxAmount.toLocaleString()}</span>
              </div>
              <div className="flex justify-between text-2xl font-black mb-6 border-t border-white/10 pt-4">
                <span>{t.total}</span>
                <span className="text-blue-400">{total.toLocaleString()}</span>
              </div>

              <button
                disabled={cart.length === 0 || processing}
                onClick={handleCheckout}
                className="w-full bg-gradient-to-r from-purple-600 to-blue-600 hover:from-purple-500 hover:to-blue-500 disabled:opacity-50 disabled:cursor-not-allowed py-4 rounded-xl font-bold text-lg shadow-xl shadow-blue-500/20 transition-all flex items-center justify-center gap-3"
              >
                {processing ? (
                  <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  '🚀'
                )}
                {t.checkout}
              </button>
            </div>
          </Card>
        </div>
      </div>

      {/* Success Modal */}
      {showSuccess && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <Card className="max-w-md w-full p-8 text-center bg-[#1e293b] border-2 border-green-500/30">
            <div className="w-20 h-20 bg-green-500 rounded-full flex items-center justify-center text-4xl mx-auto mb-6 shadow-lg shadow-green-500/20 animate-bounce">
              ✓
            </div>
            <h3 className="text-2xl font-bold mb-2">{t.success}</h3>
            <p className="text-gray-400 mb-8">
              {isAr ? 'تم إنشاء الفاتورة وحفظ العملية' : 'Invoice created and transaction saved'}
            </p>

            <div className="flex flex-col gap-3">
              <a
                href={`/api/invoices/print/${lastInvoiceId}`}
                target="_blank"
                rel="noreferrer"
                className="bg-green-600 hover:bg-green-500 py-3 rounded-lg font-bold transition-all"
              >
                🖨️ {t.print}
              </a>
              <button
                onClick={() => setShowSuccess(false)}
                className="bg-white/5 hover:bg-white/10 py-3 rounded-lg font-bold transition-all"
              >
                {t.close}
              </button>
            </div>
          </Card>
        </div>
      )}

      <style jsx>{`
        .custom-scrollbar::-webkit-scrollbar {
          width: 5px;
        }
        .custom-scrollbar::-webkit-scrollbar-track {
          background: rgba(255, 255, 255, 0.05);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb {
          background: rgba(255, 255, 255, 0.1);
          border-radius: 10px;
        }
        .custom-scrollbar::-webkit-scrollbar-thumb:hover {
          background: rgba(255, 255, 255, 0.2);
        }
      `}</style>

      {/* Tailwind Utility Classes via Style Tag (since Tailwind isn't installed as CSS module if not using it app-wide) */}
      <script src="https://cdn.tailwindcss.com"></script>
    </div>
  )
}
