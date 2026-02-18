import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const SalesReturns: CollectionConfig = {
  slug: 'sales-returns',
  labels: {
    singular: { en: 'Sales Return', ar: 'مرتجع مبيعات' },
    plural: { en: 'Sales Returns', ar: 'مرتجع المبيعات' },
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['originalInvoice', 'returnDate', 'totalRefund', 'status'],
  },
  access: {
    create: checkPermission('sales-returns', 'create'),
    read: checkPermission('sales-returns', 'read'),
    update: checkPermission('sales-returns', 'update'),
    delete: checkPermission('sales-returns', 'delete'),
  },
  fields: [
    {
      name: 'originalInvoice',
      type: 'relationship',
      relationTo: 'invoices',
      required: true,
      label: { en: 'Original Invoice', ar: 'الفاتورة الأصلية' },
    },
    {
      name: 'returnDate',
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
      label: { en: 'Return Date', ar: 'تاريخ الإرجاع' },
    },
    {
      name: 'refundFromSafe',
      type: 'relationship',
      relationTo: 'treasuries',
      required: false,
      label: { en: 'Refund From Safe', ar: 'خزنة الاسترداد' },
      admin: {
        condition: (data) => data.status === 'refunded', // Only show if refunding
      },
      validate: (value: any, { data }: any) => {
        if (data?.status === 'refunded' && !value) {
          return 'Safe is required for refunded returns.'
        }
        return true
      },
    },
    {
      name: 'items',
      type: 'array',
      required: true,
      label: { en: 'Returned Items', ar: 'الأصناف المرجعة' },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'product',
              type: 'relationship',
              relationTo: 'products',
              required: true,
              label: { en: 'Product', ar: 'المنتج' },
              admin: { width: '30%' },
            },
            {
              name: 'repository',
              type: 'relationship',
              relationTo: 'repositories',
              required: true,
              label: { en: 'Return to Repository', ar: 'مستودع الإرجاع' },
              admin: { width: '30%' },
            },
            {
              name: 'quantity',
              type: 'number',
              required: true,
              min: 1,
              label: { en: 'Quantity', ar: 'الكمية' },
              admin: { width: '20%' },
            },
            {
              name: 'refundAmount',
              type: 'number',
              required: true,
              min: 0,
              label: { en: 'Refund Amount', ar: 'مبلغ الاسترداد' },
              admin: { width: '20%' },
            },
          ],
        },
      ],
    },
    {
      name: 'totalRefund',
      type: 'number',
      label: { en: 'Total Refund', ar: 'إجمالي الاسترداد' },
      admin: { readOnly: true },
    },
    {
      name: 'restock',
      type: 'checkbox',
      label: { en: 'Restock Items?', ar: 'إعادة للمخزون؟' },
      defaultValue: true,
    },
    {
      name: 'status',
      type: 'select',
      defaultValue: 'pending',
      options: [
        { label: { en: 'Pending', ar: 'قيد الانتظار' }, value: 'pending' },
        { label: { en: 'Approved', ar: 'تمت الموافقة' }, value: 'approved' },
        { label: { en: 'Refunded', ar: 'تم الاسترداد' }, value: 'refunded' },
        { label: { en: 'Rejected', ar: 'مرفوض' }, value: 'rejected' },
      ],
      label: { en: 'Status', ar: 'الحالة' },
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.items) {
          data.totalRefund = data.items.reduce((acc: number, item: any) => {
            return acc + (item.refundAmount || 0)
          }, 0)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // 1. Restock Inventory Logic (On Approval)
        if (
          operation === 'update' &&
          doc.status === 'approved' &&
          previousDoc.status !== 'approved' &&
          doc.restock &&
          doc.items
        ) {
          try {
            for (const item of doc.items) {
              const product = await req.payload.findByID({
                collection: 'products',
                id: item.product,
              })

              if (product && product.inventory) {
                // Find index of repository in product inventory
                const repoIndex = product.inventory.findIndex(
                  (inv: any) => inv.repository === item.repository,
                )

                let newInventory = [...product.inventory]
                if (repoIndex > -1) {
                  // Update existing repository stock
                  newInventory[repoIndex] = {
                    ...newInventory[repoIndex],
                    quantity: (newInventory[repoIndex].quantity || 0) + item.quantity,
                  }
                } else {
                  // Add new repository entry if not exists (rare but possible)
                  newInventory.push({
                    repository: item.repository,
                    quantity: item.quantity,
                    expiryDate: null, // Unknown unless specified
                  })
                }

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
                    toRepository: item.repository, // Use toRepository for stock in
                    type: 'in', // Refund is an "In" for inventory
                    quantity: item.quantity,
                    note: `Customer Return (Invoice #${doc.originalInvoice})`,
                  },
                })
              }
            }
          } catch (error) {
            console.error('Error handling restock:', error)
          }
        }

        // 2. Treasury Refund Logic (On Refunded Status)
        if (
          operation === 'update' &&
          doc.status === 'refunded' &&
          previousDoc.status !== 'refunded' &&
          doc.refundFromSafe &&
          doc.totalRefund > 0
        ) {
          try {
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: new Date().toISOString(),
                type: 'out', // Refunds are money OUT
                referenceType: 'sales_return',
                amount: doc.totalRefund,
                treasury: doc.refundFromSafe,
                referenceReturn: doc.id,
                description: `Refund for Sales Return #${doc.id} (Invoice #${doc.originalInvoice})`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (error) {
            console.error('Error creating refund transaction:', error)
          }
        }
      },
    ],
  },
}
