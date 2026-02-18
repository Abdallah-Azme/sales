'use client'

import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react'
import { useParams } from 'next/navigation'
import Link from 'next/link'

// ─── Inline styles (no CDN Tailwind – BUG-11 fix) ───────────────────────────
const styles: Record<string, React.CSSProperties> = {
  container: {
    minHeight: '100vh',
    background: 'linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%)',
    color: '#f1f5f9',
    padding: '16px',
    fontFamily: "'Inter', 'Segoe UI', system-ui, sans-serif",
    boxSizing: 'border-box',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '20px',
  },
  logo: {
    width: 40,
    height: 40,
    background: 'linear-gradient(135deg, #7c3aed, #2563eb)',
    borderRadius: 12,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontWeight: 900,
    fontSize: 20,
    boxShadow: '0 4px 20px rgba(124,58,237,0.4)',
  },
  grid: {
    display: 'grid',
    gridTemplateColumns: '1fr 380px',
    gap: 16,
    height: 'calc(100vh - 100px)',
  },
  card: {
    background: 'rgba(255,255,255,0.05)',
    backdropFilter: 'blur(12px)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 20,
    boxShadow: '0 8px 32px rgba(0,0,0,0.3)',
  },
  input: {
    width: '100%',
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: '14px 20px',
    fontSize: 15,
    color: '#f1f5f9',
    outline: 'none',
    boxSizing: 'border-box',
    transition: 'border-color 0.2s',
  },
  productGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(160px, 1fr))',
    gap: 12,
    overflowY: 'auto',
    flex: 1,
    paddingRight: 4,
  },
  productCard: {
    background: 'rgba(255,255,255,0.05)',
    border: '1px solid rgba(255,255,255,0.08)',
    borderRadius: 16,
    padding: 16,
    cursor: 'pointer',
    transition: 'all 0.15s',
    textAlign: 'left',
    color: '#f1f5f9',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'space-between',
    minHeight: 120,
  },
  badge: {
    display: 'inline-block',
    background: 'rgba(124,58,237,0.3)',
    color: '#a78bfa',
    fontSize: 10,
    fontWeight: 700,
    padding: '2px 8px',
    borderRadius: 20,
    letterSpacing: '0.05em',
    textTransform: 'uppercase' as const,
    marginBottom: 6,
  },
  checkoutBtn: {
    width: '100%',
    background: 'linear-gradient(135deg, #7c3aed, #2563eb)',
    border: 'none',
    borderRadius: 14,
    padding: '16px',
    fontSize: 16,
    fontWeight: 700,
    color: '#fff',
    cursor: 'pointer',
    transition: 'opacity 0.2s, transform 0.1s',
    boxShadow: '0 4px 20px rgba(37,99,235,0.4)',
  },
  barcodeBtn: {
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.12)',
    borderRadius: 14,
    padding: '14px 20px',
    color: '#94a3b8',
    cursor: 'pointer',
    fontSize: 20,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    transition: 'all 0.2s',
    flexShrink: 0,
  },
  overlay: {
    position: 'fixed' as const,
    inset: 0,
    background: 'rgba(0,0,0,0.8)',
    backdropFilter: 'blur(8px)',
    zIndex: 50,
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  successCard: {
    background: '#1e293b',
    border: '2px solid rgba(34,197,94,0.3)',
    borderRadius: 24,
    padding: 40,
    textAlign: 'center' as const,
    maxWidth: 400,
    width: '100%',
  },
  adminLink: {
    background: 'rgba(255,255,255,0.07)',
    border: '1px solid rgba(255,255,255,0.1)',
    borderRadius: 10,
    padding: '8px 16px',
    color: '#94a3b8',
    textDecoration: 'none',
    fontSize: 14,
    transition: 'all 0.2s',
  },
}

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
  const [barcodeMode, setBarcodeMode] = useState(false)
  const [barcodeInput, setBarcodeInput] = useState('')
  const [barcodeError, setBarcodeError] = useState('')
  const barcodeRef = useRef<HTMLInputElement>(null)

  const t = {
    pos: isAr ? 'نقطة البيع' : 'Point of Sale',
    search: isAr ? 'بحث عن منتج أو SKU...' : 'Search product or SKU...',
    barcode: isAr ? 'مسح باركود' : 'Scan Barcode',
    cart: isAr ? 'السلة' : 'Cart',
    emptyCart: isAr ? 'السلة فارغة' : 'Cart is empty',
    total: isAr ? 'الإجمالي' : 'Total',
    subtotal: isAr ? 'المجموع' : 'Subtotal',
    tax: isAr ? 'الضريبة' : 'Tax',
    checkout: isAr ? 'دفع وطباعة' : 'Checkout & Print',
    success: isAr ? 'تمت العملية بنجاح!' : 'Transaction Successful!',
    close: isAr ? 'إغلاق' : 'Close',
    print: isAr ? 'طباعة الفاتورة' : 'Print Invoice',
    scanPrompt: isAr ? 'امسح الباركود أو اكتبه يدوياً' : 'Scan or type barcode',
    notFound: isAr ? 'المنتج غير موجود' : 'Product not found',
    clear: isAr ? 'مسح' : 'Clear',
  }

  useEffect(() => {
    async function init() {
      try {
        setLoading(true)
        const [prodRes, setRes, clientRes, treasuryRes] = await Promise.all([
          fetch('/api/products?limit=200&depth=1'),
          fetch('/api/globals/settings'),
          fetch('/api/clients?limit=1'),
          fetch('/api/treasuries?limit=1'),
        ])
        const [prodData, setData, clientData, treasuryData] = await Promise.all([
          prodRes.json(),
          setRes.json(),
          clientRes.json(),
          treasuryRes.json(),
        ])
        setProducts(prodData.docs || [])
        setSettings(setData)
        setClient(clientData.docs?.[0])
        setTreasury(treasuryData.docs?.[0])
      } catch (err) {
        console.error('POS Init error:', err)
      } finally {
        setLoading(false)
      }
    }
    init()
  }, [])

  // Focus barcode input when mode is active
  useEffect(() => {
    if (barcodeMode && barcodeRef.current) {
      barcodeRef.current.focus()
    }
  }, [barcodeMode])

  const filteredProducts = useMemo(() => {
    if (!search) return products
    const q = search.toLowerCase()
    return products.filter(
      (p) =>
        p.name?.toLowerCase().includes(q) ||
        p.sku?.toLowerCase().includes(q) ||
        p.multipleBarcodes?.some((b: any) => b.barcode?.toLowerCase().includes(q)),
    )
  }, [search, products])

  const addToCart = useCallback((product: any) => {
    setCart((prev) => {
      const existing = prev.find((item) => item.product.id === product.id)
      if (existing) {
        return prev.map((item) =>
          item.product.id === product.id ? { ...item, quantity: item.quantity + 1 } : item,
        )
      }
      const price =
        product.pricing?.retailPrice ||
        product.pricing?.salePrice ||
        product.pricing?.wholesalePrice ||
        0
      return [...prev, { product, quantity: 1, price }]
    })
  }, [])

  // Barcode lookup via API endpoint (FEAT-01)
  const handleBarcodeScan = useCallback(
    async (code: string) => {
      if (!code.trim()) return
      setBarcodeError('')
      try {
        const res = await fetch(`/api/products/barcode/${encodeURIComponent(code.trim())}`)
        if (res.ok) {
          const product = await res.json()
          addToCart(product)
          setBarcodeInput('')
          setBarcodeMode(false)
        } else {
          setBarcodeError(t.notFound)
        }
      } catch {
        setBarcodeError(t.notFound)
      }
    },
    [addToCart, t.notFound],
  )

  const updateQty = (id: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.product.id === id ? { ...item, quantity: item.quantity + delta } : item,
        )
        .filter((item) => item.quantity > 0),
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
          ? 'يرجى التأكد من وجود عميل وخزينة معرفة في النظام'
          : 'Please ensure a client and treasury exist in the system',
      )
      return
    }

    setProcessing(true)
    try {
      const invoiceData = {
        client: client.id,
        currency: settings?.baseCurrency?.id || settings?.baseCurrency || '',
        safe: treasury.id,
        paymentStatus: 'paid',
        items: cart.map((item) => ({
          product: item.product.id,
          quantity: item.quantity,
          priceAtTime: item.price,
          costAtTime: item.product.pricing?.purchasePrice || 0,
          // Use first available repository
          repository:
            item.product.inventory?.[0]?.repository?.id ||
            item.product.inventory?.[0]?.repository ||
            '',
        })),
        total,
        invoiceNumber: '', // Let the hook generate it (BUG-07 fix)
      }

      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(invoiceData),
      })

      if (res.ok) {
        const data = await res.json()
        setLastInvoiceId(data.doc?.id || data.id)
        setShowSuccess(true)
        setCart([])
      } else {
        const err = await res.json()
        alert(
          isAr
            ? `خطأ: ${err.errors?.[0]?.message || err.message || 'فشلت العملية'}`
            : `Error: ${err.errors?.[0]?.message || err.message || 'Operation failed'}`,
        )
      }
    } catch (err) {
      console.error('Checkout error:', err)
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div style={{ ...styles.container, direction: isAr ? 'rtl' : 'ltr' }}>
      {/* Header */}
      <div style={styles.header}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={styles.logo}>A</div>
          <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, letterSpacing: '-0.5px' }}>
            {t.pos}
          </h1>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ textAlign: 'right', fontSize: 13, color: '#94a3b8' }}>
            <div>{new Date().toLocaleDateString(locale as string)}</div>
            <div style={{ fontSize: 11, color: '#64748b' }}>{client?.name || '...'}</div>
          </div>
          <Link href={`/${locale}/admin`} style={styles.adminLink}>
            {isAr ? 'الرئيسية' : 'Admin'}
          </Link>
        </div>
      </div>

      {/* Main Grid */}
      <div style={styles.grid}>
        {/* Left: Products */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflow: 'hidden' }}>
          {/* Search + Barcode Row */}
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="text"
              placeholder={t.search}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={styles.input}
            />
            <button
              onClick={() => {
                setBarcodeMode(true)
                setBarcodeError('')
                setBarcodeInput('')
              }}
              style={styles.barcodeBtn}
              title={t.barcode}
            >
              📷
            </button>
          </div>

          {/* Product Grid */}
          <div style={styles.productGrid}>
            {loading
              ? [1, 2, 3, 4, 5, 6, 8].map((i) => (
                  <div
                    key={i}
                    style={{
                      height: 120,
                      background: 'rgba(255,255,255,0.04)',
                      borderRadius: 16,
                      animation: 'pulse 1.5s infinite',
                    }}
                  />
                ))
              : filteredProducts.map((product) => {
                  const price =
                    product.pricing?.retailPrice ||
                    product.pricing?.salePrice ||
                    product.pricing?.wholesalePrice ||
                    0
                  const totalStock = (product.inventory || []).reduce(
                    (s: number, inv: any) => s + (inv.quantity || 0),
                    0,
                  )
                  return (
                    <button
                      key={product.id}
                      onClick={() => addToCart(product)}
                      style={{
                        ...styles.productCard,
                        opacity: totalStock === 0 ? 0.4 : 1,
                        cursor: totalStock === 0 ? 'not-allowed' : 'pointer',
                      }}
                      disabled={totalStock === 0}
                    >
                      <div>
                        <div style={styles.badge}>{product.sku}</div>
                        <div style={{ fontWeight: 700, fontSize: 13, lineHeight: 1.3 }}>
                          {product.name}
                        </div>
                      </div>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'flex-end',
                          marginTop: 8,
                        }}
                      >
                        <span style={{ fontSize: 16, fontWeight: 900, color: '#60a5fa' }}>
                          {price.toLocaleString()}
                        </span>
                        <span
                          style={{ fontSize: 10, color: totalStock < 5 ? '#f87171' : '#64748b' }}
                        >
                          {isAr ? `مخزون: ${totalStock}` : `Stock: ${totalStock}`}
                        </span>
                      </div>
                    </button>
                  )
                })}
          </div>
        </div>

        {/* Right: Cart */}
        <div
          style={{ ...styles.card, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}
        >
          {/* Cart Header */}
          <div
            style={{
              padding: '16px 20px',
              borderBottom: '1px solid rgba(255,255,255,0.08)',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <h2
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              🛒 {t.cart}
              <span
                style={{
                  background: '#7c3aed',
                  fontSize: 11,
                  padding: '2px 8px',
                  borderRadius: 20,
                  fontWeight: 600,
                }}
              >
                {cart.length}
              </span>
            </h2>
            <button
              onClick={() => setCart([])}
              style={{
                background: 'none',
                border: 'none',
                color: '#64748b',
                cursor: 'pointer',
                fontSize: 13,
              }}
            >
              {t.clear}
            </button>
          </div>

          {/* Cart Items */}
          <div
            style={{
              flex: 1,
              overflowY: 'auto',
              padding: '12px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            {cart.length === 0 ? (
              <div
                style={{
                  height: '100%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#475569',
                  gap: 12,
                }}
              >
                <div style={{ fontSize: 48 }}>🛍️</div>
                <div style={{ fontSize: 14 }}>{t.emptyCart}</div>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={item.product.id}
                  style={{
                    display: 'flex',
                    gap: 10,
                    alignItems: 'center',
                    padding: '8px 10px',
                    background: 'rgba(255,255,255,0.03)',
                    borderRadius: 12,
                    border: '1px solid rgba(255,255,255,0.05)',
                  }}
                >
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div
                      style={{
                        fontWeight: 600,
                        fontSize: 13,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                    >
                      {item.product.name}
                    </div>
                    <div style={{ fontSize: 11, color: '#94a3b8' }}>
                      {item.price.toLocaleString()} × {item.quantity} ={' '}
                      <strong style={{ color: '#60a5fa' }}>
                        {(item.price * item.quantity).toLocaleString()}
                      </strong>
                    </div>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      background: 'rgba(255,255,255,0.05)',
                      borderRadius: 8,
                      padding: '2px 4px',
                    }}
                  >
                    <button
                      onClick={() => updateQty(item.product.id, -1)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#f1f5f9',
                        cursor: 'pointer',
                        width: 28,
                        height: 28,
                        fontSize: 16,
                        borderRadius: 6,
                      }}
                    >
                      −
                    </button>
                    <span style={{ width: 24, textAlign: 'center', fontSize: 13, fontWeight: 700 }}>
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQty(item.product.id, 1)}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: '#f1f5f9',
                        cursor: 'pointer',
                        width: 28,
                        height: 28,
                        fontSize: 16,
                        borderRadius: 6,
                      }}
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeFromCart(item.product.id)}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#475569',
                      cursor: 'pointer',
                      fontSize: 16,
                      padding: 4,
                    }}
                  >
                    ✕
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Totals + Checkout */}
          <div
            style={{
              padding: '16px 20px',
              borderTop: '1px solid rgba(255,255,255,0.08)',
              background: 'rgba(255,255,255,0.03)',
              borderRadius: '0 0 20px 20px',
            }}
          >
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                color: '#94a3b8',
                marginBottom: 6,
              }}
            >
              <span>{t.subtotal}</span>
              <span>{subtotal.toLocaleString()}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 13,
                color: '#94a3b8',
                marginBottom: 14,
              }}
            >
              <span>
                {t.tax} ({taxRate}%)
              </span>
              <span>{taxAmount.toLocaleString()}</span>
            </div>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                fontSize: 22,
                fontWeight: 900,
                marginBottom: 16,
                paddingTop: 12,
                borderTop: '1px solid rgba(255,255,255,0.08)',
              }}
            >
              <span>{t.total}</span>
              <span style={{ color: '#60a5fa' }}>{total.toLocaleString()}</span>
            </div>
            <button
              disabled={cart.length === 0 || processing}
              onClick={handleCheckout}
              style={{
                ...styles.checkoutBtn,
                opacity: cart.length === 0 || processing ? 0.5 : 1,
                cursor: cart.length === 0 || processing ? 'not-allowed' : 'pointer',
              }}
            >
              {processing ? '⏳ ...' : `🚀 ${t.checkout}`}
            </button>
          </div>
        </div>
      </div>

      {/* Barcode Scanner Modal */}
      {barcodeMode && (
        <div style={styles.overlay} onClick={() => setBarcodeMode(false)}>
          <div
            style={{ ...styles.card, padding: 32, maxWidth: 400, width: '100%' }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 style={{ margin: '0 0 8px', fontSize: 20, fontWeight: 700 }}>📷 {t.barcode}</h3>
            <p style={{ margin: '0 0 20px', color: '#94a3b8', fontSize: 14 }}>{t.scanPrompt}</p>
            <input
              ref={barcodeRef}
              type="text"
              value={barcodeInput}
              onChange={(e) => {
                setBarcodeInput(e.target.value)
                setBarcodeError('')
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleBarcodeScan(barcodeInput)
              }}
              placeholder={isAr ? 'اكتب الباركود...' : 'Type or scan barcode...'}
              style={{ ...styles.input, marginBottom: 12 }}
              autoFocus
            />
            {barcodeError && (
              <div style={{ color: '#f87171', fontSize: 13, marginBottom: 12 }}>
                ⚠️ {barcodeError}
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => handleBarcodeScan(barcodeInput)}
                style={{ ...styles.checkoutBtn, flex: 1, padding: '12px' }}
              >
                {isAr ? 'بحث' : 'Search'}
              </button>
              <button
                onClick={() => setBarcodeMode(false)}
                style={{
                  flex: 1,
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 14,
                  padding: '12px',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: 600,
                }}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Modal */}
      {showSuccess && (
        <div style={styles.overlay}>
          <div style={styles.successCard}>
            <div
              style={{
                width: 72,
                height: 72,
                background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 32,
                margin: '0 auto 20px',
                boxShadow: '0 8px 24px rgba(34,197,94,0.4)',
              }}
            >
              ✓
            </div>
            <h3 style={{ margin: '0 0 8px', fontSize: 22, fontWeight: 800 }}>{t.success}</h3>
            <p style={{ margin: '0 0 28px', color: '#94a3b8', fontSize: 14 }}>
              {isAr
                ? 'تم إنشاء الفاتورة وحفظ العملية بنجاح'
                : 'Invoice created and transaction saved'}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <a
                href={`/api/invoices/print/${lastInvoiceId}`}
                target="_blank"
                rel="noreferrer"
                style={{
                  display: 'block',
                  background: 'linear-gradient(135deg, #22c55e, #16a34a)',
                  borderRadius: 12,
                  padding: '14px',
                  fontWeight: 700,
                  color: '#fff',
                  textDecoration: 'none',
                  fontSize: 15,
                }}
              >
                🖨️ {t.print}
              </a>
              <button
                onClick={() => setShowSuccess(false)}
                style={{
                  background: 'rgba(255,255,255,0.07)',
                  border: '1px solid rgba(255,255,255,0.1)',
                  borderRadius: 12,
                  padding: '14px',
                  color: '#94a3b8',
                  cursor: 'pointer',
                  fontWeight: 600,
                  fontSize: 15,
                }}
              >
                {t.close}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
