import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const StockAdjustments: CollectionConfig = {
  slug: 'stock-adjustments',
  labels: {
    singular: { en: 'Stock Adjustment', ar: 'تسوية مخزونية' },
    plural: { en: 'Stock Adjustments', ar: 'تسويات المخزون' },
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['product', 'adjustmentType', 'quantity', 'reason', 'createdAt'],
  },
  access: {
    create: checkPermission('stock-adjustments', 'create'),
    read: checkPermission('stock-adjustments', 'read'),
    update: () => false, // Adjustments should be immutable audit records
    delete: checkPermission('stock-adjustments', 'delete'),
  },
  fields: [
    {
      name: 'product',
      type: 'relationship',
      relationTo: 'products',
      required: true,
      label: { en: 'Product', ar: 'المنتج' },
    },
    {
      name: 'repository',
      type: 'relationship',
      relationTo: 'repositories',
      required: true,
      label: { en: 'Repository', ar: 'المستودع' },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'adjustmentType',
          type: 'select',
          required: true,
          options: [
            {
              label: { en: 'Set Absolute Quantity', ar: 'تعيين كمية محددة (جرد)' },
              value: 'absolute',
            },
            { label: { en: 'Increase Stock (+)', ar: 'زيادة المخزون (+)' }, value: 'increase' },
            { label: { en: 'Decrease Stock (-)', ar: 'إنقاص المخزون (-)' }, value: 'decrease' },
            {
              label: { en: 'Mark as Waste/Damaged (-)', ar: 'تسجيل تالف/هالك (-)' },
              value: 'waste',
            },
          ],
          label: { en: 'Adjustment Type', ar: 'نوع التسوية' },
          admin: { width: '50%' },
        },
        {
          name: 'quantity',
          type: 'number',
          required: true,
          min: 0,
          label: { en: 'Quantity', ar: 'الكمية' },
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'reason',
      type: 'select',
      required: true,
      options: [
        { label: { en: 'Stocktaking Correction', ar: 'تصحيح جرد' }, value: 'correction' },
        { label: { en: 'Damaged / Expired', ar: 'تالف / منتهي الصلاحية' }, value: 'damaged' },
        { label: { en: 'Theft / Loss', ar: 'سرقة / فقدان' }, value: 'theft' },
        { label: { en: 'Found Item', ar: 'عنصر وجود زائد' }, value: 'found' },
        { label: { en: 'Other', ar: 'أخرى' }, value: 'other' },
      ],
      label: { en: 'Reason', ar: 'السبب' },
    },
    {
      name: 'notes',
      type: 'textarea',
      label: { en: 'Notes', ar: 'ملاحظات' },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') {
          try {
            const product = await req.payload.findByID({
              collection: 'products',
              id: doc.product,
            })

            if (product && product.inventory) {
              const repoIndex = product.inventory.findIndex(
                (inv: any) => inv.repository === doc.repository,
              )

              let currentQty = repoIndex > -1 ? product.inventory[repoIndex].quantity || 0 : 0
              let newQty = currentQty
              let activityType = 'out' // default

              // Calculate Logic
              if (doc.adjustmentType === 'absolute') {
                newQty = doc.quantity
                // Determine if it was an IN or OUT for activity logs
                activityType = newQty > currentQty ? 'in' : 'out'
              } else if (doc.adjustmentType === 'increase' || doc.adjustmentType === 'found') {
                newQty = currentQty + doc.quantity
                activityType = 'in'
              } else if (doc.adjustmentType === 'decrease' || doc.adjustmentType === 'waste') {
                newQty = Math.max(0, currentQty - doc.quantity)
                activityType = doc.adjustmentType === 'waste' ? 'waste' : 'out'
              }

              // Update Inventory Array
              let newInventory = [...product.inventory]
              if (repoIndex > -1) {
                newInventory[repoIndex] = {
                  ...newInventory[repoIndex],
                  quantity: newQty,
                }
              } else {
                // If absolute setting for a new repo
                newInventory.push({
                  repository: doc.repository,
                  quantity: newQty,
                  expiryDate: null,
                })
              }

              // Save Product Update
              await req.payload.update({
                collection: 'products',
                id: doc.product,
                data: { inventory: newInventory },
              })

              // Log Activity
              // We need to match fields in InventoryActivities
              // type: 'in' | 'out' | 'transfer' | 'waste' | 'expiry'
              // If type is 'in', use toRepository. If 'out'/'waste', use fromRepository.

              const activityData: any = {
                product: doc.product,
                quantity:
                  doc.adjustmentType === 'absolute' ? Math.abs(newQty - currentQty) : doc.quantity,
                type: activityType,
                note: `Stock Adjustment: ${doc.reason} (${doc.notes || ''})`,
                // performedBy is not in the schema of InventoryActivity yet? Check previous step.
                // Wait, InventoryActivity schema in step 491 shows 'note' but no 'performedBy'.
                // I should probably add 'performedBy' to InventoryActivity schema at some point.
              }

              if (activityType === 'in') {
                activityData.toRepository = doc.repository
              } else {
                activityData.fromRepository = doc.repository
              }

              await req.payload.create({
                collection: 'inventory-activities',
                data: activityData,
              })
            }
          } catch (error) {
            console.error('Error handling stock adjustment:', error)
          }
        }
      },
    ],
  },
}
