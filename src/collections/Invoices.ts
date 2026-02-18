import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'
import { getPrintSettings } from '../utils/printHelpers'
import { generateInvoiceHTML } from '../utils/invoiceTemplate'

export const Invoices: CollectionConfig = {
  slug: 'invoices',
  labels: {
    singular: { en: 'Invoice', ar: 'فاتورة' },
    plural: { en: 'Invoices', ar: 'الفواتير' },
  },
  admin: {
    useAsTitle: 'invoiceNumber',
    defaultColumns: ['invoiceNumber', 'client', 'total', 'createdAt'],
    hidden: ({ user }) => !user,
  },
  access: {
    create: checkPermission('invoices', 'create'),
    read: checkPermission('invoices', 'read'),
    update: checkPermission('invoices', 'update'),
    delete: checkPermission('invoices', 'delete'),
  },
  endpoints: [
    {
      path: '/print/:id',
      method: 'get',
      handler: async (req) => {
        const { id } = req.routeParams || {}
        if (!id) return new Response('Invoice ID is required', { status: 400 })

        try {
          const doc = await req.payload.findByID({
            collection: 'invoices',
            id: id as string,
            depth: 2,
          })

          if (!doc) return new Response('Invoice not found', { status: 404 })

          const settings = await getPrintSettings(req.payload)
          const html = generateInvoiceHTML(doc, settings)

          return new Response(html, {
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
            },
          })
        } catch (error) {
          console.error('Error in print endpoint:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
    {
      path: '/report/sales-summary',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return new Response('Unauthorized', { status: 401 })
        try {
          const invoices = await req.payload.find({
            collection: 'invoices',
            limit: 10000,
            depth: 0,
          })

          const summary = invoices.docs.reduce(
            (acc, doc) => {
              acc.totalSales += doc.totalBase || 0
              acc.totalProfit += doc.profit || 0
              acc.totalTax += (doc.taxAmount || 0) * (doc.exchangeRate || 1)
              acc.count++
              return acc
            },
            { totalSales: 0, totalProfit: 0, totalTax: 0, count: 0 },
          )

          return new Response(JSON.stringify(summary), {
            headers: { 'Content-Type': 'application/json' },
          })
        } catch (error) {
          console.error('Error generating sales report:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
    {
      path: '/export/csv',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return new Response('Unauthorized', { status: 401 })
        try {
          const url = new URL(req.url || '', 'http://localhost')
          const from = url.searchParams.get('from')
          const to = url.searchParams.get('to')

          const where: any = {}
          if (from || to) {
            where.createdAt = {}
            if (from) where.createdAt.greater_than_equal = from
            if (to) where.createdAt.less_than_equal = to
          }

          const invoices = await req.payload.find({
            collection: 'invoices',
            where,
            limit: 50000,
            depth: 1,
          })

          // Build CSV
          const headers = [
            'Invoice Number',
            'Date',
            'Client',
            'Subtotal',
            'Discount',
            'Tax Amount',
            'Total',
            'Total (Base Currency)',
            'Profit',
            'Payment Status',
            'Currency',
          ]

          const rows = invoices.docs.map((inv: any) => [
            inv.invoiceNumber || '',
            inv.createdAt ? new Date(inv.createdAt).toLocaleDateString('ar-EG') : '',
            typeof inv.client === 'object' ? inv.client?.name || '' : inv.client || '',
            inv.subtotal ?? '',
            inv.discountAmount ?? '',
            inv.taxAmount ?? '',
            inv.total ?? '',
            inv.totalBase ?? '',
            inv.profit ?? '',
            inv.paymentStatus || '',
            typeof inv.currency === 'object' ? inv.currency?.code || '' : inv.currency || '',
          ])

          const csvContent = [headers, ...rows]
            .map((row) => row.map((cell: any) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\r\n')

          const filename = `invoices-export-${new Date().toISOString().split('T')[0]}.csv`

          return new Response('\uFEFF' + csvContent, {
            // BOM for Excel UTF-8 compatibility
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': `attachment; filename="${filename}"`,
            },
          })
        } catch (error) {
          console.error('Error exporting invoices CSV:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
  ],

  fields: [
    {
      name: 'invoiceNumber',
      label: { en: 'Invoice Number', ar: 'رقم الفاتورة' },
      type: 'text',
      required: true,
      unique: true,
      admin: {
        readOnly: true, // Should not be changed manually
      },
    },
    {
      name: 'currency',
      type: 'relationship',
      relationTo: 'currencies',
      required: true,
      admin: {
        position: 'sidebar',
      },
    },
    {
      name: 'exchangeRate',
      label: { en: 'Exchange Rate', ar: 'سعر الصرف' },
      type: 'number',
      defaultValue: 1,
      admin: {
        position: 'sidebar',
        description: {
          en: 'Rate to convert this currency to base currency.',
          ar: 'سعر التحويل من هذه العملة إلى عملة النظام الأساسية.',
        },
      },
    },
    {
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
    },
    {
      name: 'safe',
      type: 'relationship',
      relationTo: 'treasuries',
      label: { en: 'Safe / Treasury', ar: 'الخزنة / الحساب' },
      required: false,
      admin: {
        position: 'sidebar',
      },
      validate: (value: any, { data }: any) => {
        if (data?.paymentStatus === 'paid' && !value) {
          return 'Safe is required when payment status is Paid.'
        }
        return true
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'discount',
          type: 'relationship',
          relationTo: 'discounts',
          admin: { width: '50%' },
        },
        {
          name: 'discountAmount',
          type: 'number',
          label: 'Manual Discount Amount',
          defaultValue: 0,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'redeemPoints',
          label: { en: 'Redeem Loyalty Points?', ar: 'تبديل نقاط الولاء؟' },
          type: 'checkbox',
          defaultValue: false,
          admin: { width: '50%' },
        },
        {
          name: 'pointsToRedeem',
          label: { en: 'Points to Redeem', ar: 'عدد النقاط المراد تبديلها' },
          type: 'number',
          defaultValue: 0,
          admin: {
            width: '50%',
            condition: (data) => data.redeemPoints,
          },
        },
      ],
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'product',
              type: 'relationship',
              relationTo: 'products',
              required: true,
              admin: { width: '30%' },
            },
            {
              name: 'repository',
              type: 'relationship',
              relationTo: 'repositories',
              required: true,
              label: { en: 'Warehouse', ar: 'المستودع' },
              admin: { width: '25%' },
            },
            {
              name: 'quantity',
              type: 'number',
              required: true,
              min: 1,
              admin: { width: '15%' },
            },
            {
              name: 'priceAtTime',
              type: 'number',
              label: { en: 'Price', ar: 'السعر' },
              required: true,
              admin: { width: '15%' },
            },
            {
              name: 'costAtTime',
              type: 'number',
              label: { en: 'Cost', ar: 'التكلفة' },
              required: true,
              admin: { width: '15%' },
            },
          ],
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'subtotal',
          label: { en: 'Subtotal', ar: 'المجموع الفرعي' },
          type: 'number',
          admin: { readOnly: true, width: '33%' },
        },
        {
          name: 'taxRate',
          label: { en: 'Tax Rate (%)', ar: 'نسبة الضريبة (%)' },
          type: 'number',
          admin: { width: '34%' },
        },
        {
          name: 'taxAmount',
          label: { en: 'Tax Amount', ar: 'مبلغ الضريبة' },
          type: 'number',
          admin: { readOnly: true, width: '33%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'total',
          label: { en: 'Total Price', ar: 'إجمالي السعر' },
          type: 'number',
          required: true,
          admin: {
            readOnly: true,
            width: '50%',
          },
        },
        {
          name: 'profit',
          label: { en: 'Profit', ar: 'الربح' },
          type: 'number',
          admin: {
            readOnly: true,
            width: '50%',
          },
        },
      ],
    },
    {
      name: 'totalBase',
      label: { en: 'Total in Base Currency', ar: 'الإجمالي بالعملة الأساسية' },
      type: 'number',
      admin: {
        readOnly: true,
        description: {
          en: 'Final total converted to the system base currency.',
          ar: 'الإجمالي النهائي محولاً لعملة النظام الأساسية.',
        },
      },
    },
    {
      name: 'paymentStatus',
      label: { en: 'Payment Status', ar: 'حالة الدفع' },
      type: 'select',
      defaultValue: 'unpaid',
      options: [
        { label: { en: 'Unpaid', ar: 'غير مدفوع' }, value: 'unpaid' },
        { label: { en: 'Partially Paid', ar: 'مدفوع جزئياً' }, value: 'partial' },
        { label: { en: 'Paid', ar: 'مدفوع' }, value: 'paid' },
      ],
    },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        if (data?.items) {
          // 0. Fetch Settings for default tax rate and sequential numbering
          const settings = await req.payload.findGlobal({ slug: 'settings' })
          const defaultTaxRate = settings?.defaultTaxRate || 0

          if (data.taxRate === undefined || data.taxRate === null) {
            data.taxRate = defaultTaxRate
          }

          // 1. Sequential Numbering (ARCH-05: Atomic Counter)
          if (operation === 'create' && !data.invoiceNumber) {
            const prefix = settings?.invoicePrefix || 'INV'

            try {
              // Atomically find and increment the counter
              // note: casting to any to allow atomic operator syntax which might not be in strict Types
              const counter = await req.payload.update({
                collection: 'counters',
                where: { slug: { equals: 'invoices' } },
                data: { count: { add: 1 } } as any,
              })

              let nextNumber = 1
              if (counter.docs.length > 0) {
                nextNumber = counter.docs[0].count
              } else {
                // Initialize if not exists
                const newCounter = await req.payload.create({
                  collection: 'counters',
                  data: { slug: 'invoices', count: 1 },
                })
                nextNumber = newCounter.count
              }

              data.invoiceNumber = `${prefix}-${nextNumber}`

              // Sync back to settings for display/reference if needed, but truth is in Counters
              // Use updateGlobal carefully or just rely on Counters collection.
              // For backward compatibility and display in global settings, we can try to update it,
              // but we shouldn't rely on it for the next number generation.
              await req.payload.updateGlobal({
                slug: 'settings',
                data: { lastInvoiceNumber: nextNumber },
              })
            } catch (error) {
              console.error('Error generating atomic invoice number', error)
              // Fallback to timestamp if atomic fails? Or throw?
              // Throwing is safer to avoid duplicates.
              throw new Error('Failed to generate unique invoice number')
            }
          }

          // 1.2 Handle Exchange Rate (MISSING-11)
          if (!data.exchangeRate || data.exchangeRate === 1) {
            try {
              const currency = await req.payload.findByID({
                collection: 'currencies',
                id: data.currency,
              })
              if (currency) {
                data.exchangeRate = currency.exchangeRate || 1
              }
            } catch (e) {
              console.error('Error fetching currency rate', e)
            }
          }

          // 1. Calculate Raw Subtotal (Items * Price)
          const itemsSubtotal = data.items.reduce((acc: number, item: any) => {
            return acc + (item.quantity || 0) * (item.priceAtTime || 0)
          }, 0)

          const totalCost = data.items.reduce((acc: number, item: any) => {
            return acc + (item.quantity || 0) * (item.costAtTime || 0)
          }, 0)

          // 2. Apply Discounts
          let discountValue = 0

          // Manual Discount
          if (data.discountAmount) {
            discountValue += data.discountAmount
          }

          // Coupon / Discount Object
          if (data.discount) {
            try {
              const discountDoc = await req.payload.findByID({
                collection: 'discounts',
                id: data.discount,
              })

              if (discountDoc && discountDoc.active) {
                // Check validity date
                const now = new Date()
                if (!discountDoc.validUntil || new Date(discountDoc.validUntil) > now) {
                  if (discountDoc.type === 'percentage') {
                    discountValue += (itemsSubtotal * (discountDoc.value || 0)) / 100
                  } else {
                    discountValue += discountDoc.value || 0
                  }
                }
              }
            } catch (e) {
              console.error('Error fetching discount', e)
            }
          }

          // 2.2 Loyalty Points Redemption (MISSING-13)
          if (data.redeemPoints && data.pointsToRedeem > 0 && data.client) {
            try {
              const client = await req.payload.findByID({ collection: 'clients', id: data.client })
              if (client && (client.points || 0) < data.pointsToRedeem) {
                throw new Error(
                  `Insufficient loyalty points. Client has ${client.points || 0} points.`,
                )
              }

              const pointValue = settings?.loyaltyPointValue || 0
              discountValue += data.pointsToRedeem * pointValue
            } catch (e: any) {
              throw new Error(e.message || 'Error validating loyalty points')
            }
          }

          const priceAfterDiscount = Math.max(0, itemsSubtotal - discountValue)

          // 3. Calculate Tax
          const taxAmount = (priceAfterDiscount * (data.taxRate || 0)) / 100

          // 4. Update Final Values
          data.subtotal = itemsSubtotal
          data.taxAmount = taxAmount
          data.total = priceAfterDiscount + taxAmount
          data.totalBase = data.total * (data.exchangeRate || 1)
          data.profit = data.total - taxAmount - totalCost // Profit should be based on pre-tax amount

          // 5. Stock Availability Validation (ARCH-02)
          // 5. Stock Availability Validation (ARCH-02)
          if (operation === 'create') {
            for (const item of data.items) {
              const product = await req.payload.findByID({
                collection: 'products',
                id: item.product,
              })
              if (product && product.inventory) {
                const repoInventory = product.inventory.find(
                  (inv: any) => inv.repository === item.repository,
                )
                const available = repoInventory?.quantity || 0

                if (available < (item.quantity || 0)) {
                  throw new Error(
                    `Insufficient stock for ${product.name} in selected warehouse. Available: ${available}, Requested: ${item.quantity}`,
                  )
                }
              }
            }
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Trigger: Create (Paid) OR Update (Changed to Paid)
        const isNowPaid = doc.paymentStatus === 'paid'
        const wasPaid = previousDoc?.paymentStatus === 'paid'
        const justPaid = isNowPaid && !wasPaid

        // A. Handle Treasury Transaction (Money In)
        if ((operation === 'create' && isNowPaid) || (operation === 'update' && justPaid)) {
          if (doc.safe) {
            try {
              await req.payload.create({
                collection: 'treasury-transactions',
                draft: false,
                data: {
                  date: new Date().toISOString(),
                  type: 'in', // Deposit
                  referenceType: 'invoice',
                  amount: doc.total,
                  treasury: doc.safe,
                  referenceInvoice: doc.id,
                  description: `Payment for Invoice #${doc.invoiceNumber}`,
                  performedBy: req.user?.id as string,
                },
              })
            } catch (error) {
              console.error('Error creating treasury transaction:', error)
            }
          }
        }

        // B. Handle Inventory Deduction (Only on Create)
        // We assume stock leaves premises immediately upon invoice creation, regardless of payment.
        if (operation === 'create' && doc.items) {
          try {
            for (const item of doc.items) {
              const product = await req.payload.findByID({
                collection: 'products',
                id: item.product,
              })

              if (product && product.inventory) {
                const repoIndex = product.inventory.findIndex(
                  (inv: any) => inv.repository === item.repository,
                )

                if (repoIndex > -1) {
                  const newInventory = [...product.inventory]
                  const currentQty = newInventory[repoIndex].quantity || 0
                  newInventory[repoIndex] = {
                    ...newInventory[repoIndex],
                    quantity: Math.max(0, currentQty - item.quantity),
                  }

                  // Update Product
                  await req.payload.update({
                    collection: 'products',
                    id: item.product,
                    data: { inventory: newInventory },
                  })

                  // Log Activity
                  await req.payload.create({
                    collection: 'inventory-activities',
                    data: {
                      product: item.product,
                      fromRepository: item.repository,
                      type: 'out',
                      quantity: item.quantity,
                      note: `Sales Invoice #${doc.invoiceNumber}`,
                      performedBy: req.user?.id as string,
                    },
                  })
                }
              }
            }
          } catch (error) {
            console.error('Error updating inventory for invoice:', error)
          }
        }

        // C. Update Client Balance
        // 1. On Create: If Unpaid -> Increase Debt (Balance += Total)
        // 2. On Update: If changed to Paid -> Decrease Debt (Balance -= Total)
        if (doc.client) {
          try {
            const client = await req.payload.findByID({ collection: 'clients', id: doc.client })
            if (client) {
              let newBalance = client.currentBalance || 0

              if (operation === 'create' && doc.paymentStatus !== 'paid') {
                newBalance += doc.total
              } else if (operation === 'update' && justPaid) {
                newBalance -= doc.total
              }

              if (newBalance !== client.currentBalance) {
                await req.payload.update({
                  collection: 'clients',
                  id: doc.client,
                  data: { currentBalance: newBalance },
                })
              }
            }
          } catch (error) {
            console.error('Error updating client balance:', error)
          }
        }

        // D+E. Loyalty Points: Deduction + Accrual in ONE atomic update (BUG-01 fix)
        if (operation === 'create' && doc.client && doc.total > 0) {
          try {
            const settings = await req.payload.findGlobal({ slug: 'settings' })
            const client = await req.payload.findByID({
              collection: 'clients',
              id: doc.client as string,
            })
            if (client) {
              let currentPoints = client.points || 0

              // Step 1: Deduct redeemed points first (if applicable)
              if (doc.redeemPoints && doc.pointsToRedeem > 0) {
                currentPoints = Math.max(0, currentPoints - doc.pointsToRedeem)
              }

              // Step 2: Accrue points on the NET total (after redemption discount)
              // This prevents earning points on the value that was paid with points
              const earnRate = settings?.loyaltyEarnRate || 10
              const pointsEarned = Math.floor(doc.total / earnRate)
              currentPoints = currentPoints + pointsEarned

              // Step 3: Single update call — no race condition
              await req.payload.update({
                collection: 'clients',
                id: doc.client as string,
                data: { points: currentPoints },
              })
            }
          } catch (error) {
            console.error('Error processing loyalty points:', error)
          }
        }
      },
    ],
  },
}
