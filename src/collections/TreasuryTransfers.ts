import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const TreasuryTransfers: CollectionConfig = {
  slug: 'treasury-transfers',
  labels: {
    singular: { en: 'Treasury Transfer', ar: 'تحويل مالي' },
    plural: { en: 'Treasury Transfers', ar: 'التحويلات المالية' },
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['fromTreasury', 'toTreasury', 'amount', 'date'],
    group: { en: 'Financials', ar: 'الماليات' },
  },
  access: {
    create: checkPermission('treasury-transfers', 'create'),
    read: checkPermission('treasury-transfers', 'read'),
    update: () => false, // Transfers should be immutable logs
    delete: checkPermission('treasury-transfers', 'delete'),
  },
  fields: [
    {
      name: 'date',
      label: { en: 'Transfer Date', ar: 'تاريخ التحويل' },
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
    },
    {
      type: 'row',
      fields: [
        {
          name: 'fromTreasury',
          label: { en: 'From Treasury', ar: 'من خزنة' },
          type: 'relationship',
          relationTo: 'treasuries',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'toTreasury',
          label: { en: 'To Treasury', ar: 'إلى خزنة' },
          type: 'relationship',
          relationTo: 'treasuries',
          required: true,
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'amount',
      label: { en: 'Amount', ar: 'المبلغ' },
      type: 'number',
      required: true,
      min: 0,
    },
    {
      name: 'note',
      label: { en: 'Note', ar: 'ملاحظة' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'performedBy',
      label: { en: 'Performed By', ar: 'بواسطة' },
      type: 'relationship',
      relationTo: 'users',
      admin: {
        readOnly: true,
      },
      defaultValue: ({ user }: any) => user?.id,
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') {
          try {
            // 1. Create Outbound Transaction (From)
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: doc.date,
                type: 'out',
                amount: doc.amount,
                treasury: doc.fromTreasury,
                referenceType: 'transfer',
                description: `Transfer to treasury ID: ${doc.toTreasury}. Note: ${doc.note || 'N/A'}`,
                performedBy: req.user?.id as string,
              },
            })

            // 2. Create Inbound Transaction (To)
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: doc.date,
                type: 'in',
                amount: doc.amount,
                treasury: doc.toTreasury,
                referenceType: 'transfer',
                description: `Transfer from treasury ID: ${doc.fromTreasury}. Note: ${doc.note || 'N/A'}`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (error) {
            console.error('Error creating treasury transfer transactions:', error)
          }
        }
      },
    ],
  },
}
