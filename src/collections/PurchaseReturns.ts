import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const PurchaseReturns: CollectionConfig = {
  slug: 'purchase-returns',
  labels: {
    singular: { en: 'Purchase Return', ar: 'مرتجع مشتريات' },
    plural: { en: 'Purchase Returns', ar: 'مرتجع المشتريات' },
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['purchaseOrder', 'returnDate', 'totalRefund', 'status'],
  },
  access: {
    create: checkPermission('purchase-returns', 'create'),
    read: checkPermission('purchase-returns', 'read'),
    update: checkPermission('purchase-returns', 'update'),
    delete: checkPermission('purchase-returns', 'delete'),
  },
  fields: [
    {
      name: 'purchaseOrder',
      type: 'relationship',
      relationTo: 'purchase-orders',
      required: true,
      label: { en: 'Purchase Order', ar: 'أمر الشراء' },
    },
    {
      name: 'returnDate',
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
      label: { en: 'Return Date', ar: 'تاريخ الإرجاع' },
    },
    {
      name: 'refundToSafe',
      type: 'relationship',
      relationTo: 'treasuries',
      required: false,
      label: { en: 'Refund To Safe', ar: 'استرداد المبلغ إلى' },
      admin: {
        condition: (data) => data.status === 'refunded',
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
              label: { en: 'Return From Repository', ar: 'إرجاع من مستودع' },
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
              label: { en: 'Refund Amount (Per Unit)', ar: 'مبلغ الاسترداد (للوحدة)' },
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
      name: 'deductStock',
      type: 'checkbox',
      label: { en: 'Deduct from Stock?', ar: 'خصم من المخزون؟' },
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
            return acc + (item.refundAmount * item.quantity || 0)
          }, 0)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // 1. Deduct Inventory Logic (On Approval)
        if (
          operation === 'update' &&
          doc.status === 'approved' &&
          previousDoc.status !== 'approved' &&
          doc.deductStock &&
          doc.items
        ) {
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
                  let newInventory = [...product.inventory]
                  newInventory[repoIndex] = {
                    ...newInventory[repoIndex],
                    quantity: Math.max(0, (newInventory[repoIndex].quantity || 0) - item.quantity),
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
                      fromRepository: item.repository,
                      type: 'out', // Purchase Return is an "Out" for inventory
                      quantity: item.quantity,
                      note: `Purchase Return for PO ID ${doc.purchaseOrder}`,
                    },
                  })
                }
              }
            }
          } catch (error) {
            console.error('Error handling purchase return stock deduction:', error)
          }
        }

        // 2. Treasury Refund Logic (On Refunded Status)
        if (
          operation === 'update' &&
          doc.status === 'refunded' &&
          previousDoc.status !== 'refunded' &&
          doc.refundToSafe &&
          doc.totalRefund > 0
        ) {
          try {
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: new Date().toISOString(),
                type: 'in', // Refund from supplier is money IN
                referenceType: 'purchase_order', // Keep reference related to original PO
                amount: doc.totalRefund,
                treasury: doc.refundToSafe,
                description: `Refund for Purchase Return #${doc.id} (PO #${doc.purchaseOrder})`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (error) {
            console.error('Error creating purchase return refund transaction:', error)
          }
        }
      },
    ],
  },
}
