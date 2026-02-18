import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'
import { getPrintSettings } from '../utils/printHelpers'
import { generateQuoteHTML } from '../utils/quoteTemplate'

export const Quotes: CollectionConfig = {
  slug: 'quotes',
  labels: {
    singular: { en: 'Quote', ar: 'عرض سعر' },
    plural: { en: 'Quotes', ar: 'عروض الأسعار' },
  },
  admin: {
    useAsTitle: 'quoteNumber',
    defaultColumns: ['quoteNumber', 'client', 'total', 'status'],
  },
  access: {
    create: checkPermission('quotes', 'create'),
    read: checkPermission('quotes', 'read'),
    update: checkPermission('quotes', 'update'),
    delete: checkPermission('quotes', 'delete'),
  },
  endpoints: [
    {
      path: '/print/:id',
      method: 'get',
      handler: async (req) => {
        const { id } = req.routeParams || {}
        if (!id) return new Response('Quote ID is required', { status: 400 })

        try {
          const doc = await req.payload.findByID({
            collection: 'quotes',
            id: id as string,
            depth: 2,
          })

          if (!doc) return new Response('Quote not found', { status: 404 })

          const settings = await getPrintSettings(req.payload)
          const html = generateQuoteHTML(doc, settings)

          return new Response(html, {
            headers: {
              'Content-Type': 'text/html; charset=utf-8',
            },
          })
        } catch (error) {
          console.error('Error in quote print endpoint:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
  ],
  fields: [
    {
      name: 'quoteNumber',
      label: { en: 'Quote Number', ar: 'رقم العرض' },
      type: 'text',
      required: true,
      unique: true,
      defaultValue: () => `QT-${Math.floor(Math.random() * 900000) + 100000}`,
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
      name: 'client',
      type: 'relationship',
      relationTo: 'clients',
      required: true,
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
              label: { en: 'Product', ar: 'المنتج' },
              type: 'relationship',
              relationTo: 'products',
              required: true,
              admin: { width: '50%' },
            },
            {
              name: 'quantity',
              label: { en: 'Quantity', ar: 'الكمية' },
              type: 'number',
              required: true,
              min: 1,
              admin: { width: '25%' },
            },
            {
              name: 'price',
              label: { en: 'Price', ar: 'السعر' },
              type: 'number',
              required: true,
              admin: { width: '25%' },
            },
          ],
        },
      ],
    },
    {
      name: 'total',
      label: { en: 'Total', ar: 'الإجمالي' },
      type: 'number',
      admin: { readOnly: true },
    },
    {
      name: 'status',
      label: { en: 'Status', ar: 'الحالة' },
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: { en: 'Draft', ar: 'مسودة' }, value: 'draft' },
        { label: { en: 'Sent', ar: 'تم الإرسال' }, value: 'sent' },
        { label: { en: 'Accepted', ar: 'مقبول' }, value: 'accepted' },
        { label: { en: 'Declined', ar: 'مرفوض' }, value: 'declined' },
        { label: { en: 'Converted', ar: 'تم التحويل لفاتورة' }, value: 'converted' },
      ],
    },
    {
      name: 'convertToInvoice',
      type: 'checkbox',
      label: { en: 'Convert to Invoice', ar: 'تحويل إلى فاتورة' },
      admin: {
        position: 'sidebar',
        condition: (data) => data.status === 'accepted',
      },
    },
    {
      name: 'validUntil',
      label: { en: 'Valid Until', ar: 'صالح حتى' },
      type: 'date',
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.items) {
          data.total = data.items.reduce((acc: number, item: any) => {
            return acc + (item.quantity * item.price || 0)
          }, 0)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'update' && doc.convertToInvoice && doc.status === 'accepted') {
          try {
            // 1. Prepare Items with Cost
            const invoiceItems = []
            for (const item of doc.items || []) {
              const product = await req.payload.findByID({
                collection: 'products',
                id: item.product,
              })

              invoiceItems.push({
                product: item.product,
                quantity: item.quantity,
                priceAtTime: item.price, // Quote price
                costAtTime: product.pricing?.purchasePrice || 0, // Get current cost
              })
            }

            // 2. Create Invoice
            await req.payload.create({
              collection: 'invoices',
              draft: false,
              data: {
                client: doc.client,
                currency: doc.currency as string,
                items: invoiceItems,
                paymentStatus: 'unpaid',
                total: 0, // Generated by Hook
                invoiceNumber: '', // Leave empty so the Invoices hook generates a sequential number (BUG-07 fix)
              },
            })

            // 3. update Quote to 'converted'
            await req.payload.update({
              collection: 'quotes',
              id: doc.id,
              data: {
                status: 'converted',
                convertToInvoice: false, // Reset flag
              },
            })
          } catch (error) {
            console.error('Error converting quote to invoice:', error)
          }
        }
      },
    ],
  },
}
