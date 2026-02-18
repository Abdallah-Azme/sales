import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const PurchaseOrders: CollectionConfig = {
  slug: 'purchase-orders',
  labels: {
    singular: { en: 'Purchase Order', ar: 'أمر شراء' },
    plural: { en: 'Purchase Orders', ar: 'أوامر الشراء' },
  },
  admin: {
    useAsTitle: 'poNumber',
    defaultColumns: ['poNumber', 'supplier', 'total', 'status'],
  },
  access: {
    create: checkPermission('purchase-orders', 'create'),
    read: checkPermission('purchase-orders', 'read'),
    update: checkPermission('purchase-orders', 'update'),
    delete: checkPermission('purchase-orders', 'delete'),
  },
  fields: [
    {
      name: 'poNumber',
      label: { en: 'PO Number', ar: 'رقم أمر الشراء' },
      type: 'text',
      required: true,
      unique: true,
      defaultValue: () => `PO-${Math.floor(Math.random() * 900000) + 100000}`,
    },
    {
      name: 'supplier',
      type: 'relationship',
      relationTo: 'suppliers',
      required: true,
    },
    {
      name: 'safe',
      type: 'relationship',
      relationTo: 'treasuries',
      label: { en: 'Safe / Treasury', ar: 'الخزنة / الحساب' },
      required: false, // Changed from true to allow Credit Purchases
      admin: {
        position: 'sidebar',
      },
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
              admin: { width: '30%' },
            },
            {
              name: 'repository',
              type: 'relationship',
              relationTo: 'repositories',
              required: true,
              label: { en: 'Warehouse', ar: 'المستودع' },
              admin: { width: '30%' },
            },
            {
              name: 'quantity',
              label: { en: 'Quantity', ar: 'الكمية' },
              type: 'number',
              required: true,
              min: 1,
              admin: { width: '15%' },
            },
            {
              name: 'cost',
              label: { en: 'Cost', ar: 'التكلفة' },
              type: 'number',
              required: true,
              admin: { width: '10%' },
            },
            {
              name: 'unit',
              label: { en: 'Unit', ar: 'الوحدة' },
              type: 'relationship',
              relationTo: 'units',
              required: true,
              admin: { width: '15%' },
            },
            {
              name: 'expiryDate',
              label: { en: 'Expiry Date', ar: 'تاريخ الانتهاء' },
              type: 'date',
              admin: { width: '20%' },
            },
            {
              name: 'total',
              label: { en: 'Total', ar: 'الإجمالي' },
              type: 'number',
              admin: { readOnly: true, width: '20%' },
            },
          ],
        },
      ],
    },
    {
      name: 'total',
      label: { en: 'Grand Total', ar: 'الإجمالي الكلي' },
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
        { label: { en: 'Ordered', ar: 'تم الطلب' }, value: 'ordered' },
        { label: { en: 'Received', ar: 'تم الاستلام' }, value: 'received' },
        { label: { en: 'Cancelled', ar: 'ملغى' }, value: 'cancelled' },
      ],
    },
    {
      name: 'expectedDelivery',
      type: 'date',
    },
  ],
  hooks: {
    beforeValidate: [
      ({ data }) => {
        if (data?.items) {
          data.total = data.items.reduce((acc: number, item: any) => {
            return acc + (item.quantity * item.cost || 0)
          }, 0)
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Trigger: Create (Received) OR Update (Changed to Received)
        const isReceived = doc.status === 'received'
        const wasReceived = previousDoc?.status === 'received'
        const justReceived = isReceived && !wasReceived

        // A. Handle Inventory Addition (Only when Received)
        if ((operation === 'create' && isReceived) || (operation === 'update' && justReceived)) {
          // 1. Add Stock
          if (doc.items) {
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

                  let newInventory = [...product.inventory]
                  if (repoIndex > -1) {
                    newInventory[repoIndex] = {
                      ...newInventory[repoIndex],
                      quantity: (newInventory[repoIndex].quantity || 0) + item.quantity,
                    }
                  } else {
                    newInventory.push({
                      repository: item.repository,
                      quantity: item.quantity,
                      expiryDate: item.expiryDate || null,
                    })
                  }

                  await req.payload.update({
                    collection: 'products',
                    id: item.product,
                    data: {
                      inventory: newInventory,
                      pricing: {
                        ...(product.pricing || {}),
                        purchasePrice: item.cost,
                      },
                    },
                  })

                  // Log Activity
                  await req.payload.create({
                    collection: 'inventory-activities',
                    data: {
                      product: item.product,
                      toRepository: item.repository,
                      type: 'in',
                      quantity: item.quantity,
                      note: `Purchase Order #${doc.poNumber}`,
                      performedBy: req.user?.id as string,
                    },
                  })
                }
              }
            } catch (error) {
              console.error('Error adding stock from PO:', error)
            }
          }

          // 2. Handle Financials
          // If 'safe' is selected -> Immediate Payment -> Balance change = 0, Treasury Out
          // If 'safe' is missing -> Credit Purchase -> Balance increases (We owe supplier), No Treasury

          if (doc.safe) {
            // Immediate Payment
            try {
              await req.payload.create({
                collection: 'treasury-transactions',
                draft: false,
                data: {
                  date: new Date().toISOString(),
                  type: 'out', // Withdrawal
                  referenceType: 'purchase_order',
                  amount: doc.total,
                  treasury: doc.safe,
                  referencePO: doc.id,
                  description: `Payment for Purchase Order #${doc.poNumber}`,
                  performedBy: req.user?.id as string,
                },
              })
            } catch (error) {
              console.error('Error creating treasury transaction:', error)
            }
          } else {
            // Credit Purchase - Update Supplier Balance
            if (doc.supplier) {
              try {
                const supplier = await req.payload.findByID({
                  collection: 'suppliers',
                  id: doc.supplier,
                })
                const newBalance = (supplier.balance || 0) + doc.total
                await req.payload.update({
                  collection: 'suppliers',
                  id: doc.supplier,
                  data: { balance: newBalance },
                })
              } catch (e) {
                console.error('Error updating supplier balance:', e)
              }
            }
          }
        }
      },
    ],
  },
}
