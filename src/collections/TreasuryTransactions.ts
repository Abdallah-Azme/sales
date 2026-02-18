import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const TreasuryTransactions: CollectionConfig = {
  slug: 'treasury-transactions',
  labels: {
    singular: { en: 'Treasury Transaction', ar: 'حركة خزنة' },
    plural: { en: 'Treasury Transactions', ar: 'حركات الخزنة' },
  },
  admin: {
    useAsTitle: 'id',
    defaultColumns: ['date', 'treasury', 'type', 'amount', 'reference'],
  },
  access: {
    create: checkPermission('treasury-transactions', 'create'),
    read: checkPermission('treasury-transactions', 'read'),
    update: () => false, // Transactions should be immutable
    delete: checkPermission('treasury-transactions', 'delete'),
  },
  fields: [
    {
      name: 'date',
      label: { en: 'Date & Time', ar: 'التاريخ والوقت' },
      type: 'date',
      required: true,
      defaultValue: () => new Date(),
      admin: {
        date: {
          pickerAppearance: 'dayAndTime',
        },
      },
    },
    {
      type: 'row',
      fields: [
        {
          name: 'treasury',
          label: { en: 'Treasury', ar: 'الخزنة' },
          type: 'relationship',
          relationTo: 'treasuries',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'type',
          label: { en: 'Transaction Type', ar: 'نوع الحركة' },
          type: 'select',
          required: true,
          options: [
            { label: { en: 'Deposit (In)', ar: 'إيداع (وارد)' }, value: 'in' },
            { label: { en: 'Withdrawal (Out)', ar: 'سحب (صادر)' }, value: 'out' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          label: { en: 'Amount', ar: 'المبلغ' },
          type: 'number',
          required: true,
          min: 0,
          admin: { width: '50%' },
        },
        {
          name: 'referenceType',
          label: { en: 'Reference Type', ar: 'نوع المرجع' },
          type: 'select',
          options: [
            { label: { en: 'Sales Invoice', ar: 'فاتورة مبيعات' }, value: 'invoice' },
            { label: { en: 'Purchase Order', ar: 'أمر شراء' }, value: 'purchase_order' },
            { label: { en: 'Expense', ar: 'مصروف' }, value: 'expense' },
            { label: { en: 'Sales Return', ar: 'مرتجع مبيعات' }, value: 'sales_return' },
            { label: { en: 'Payroll', ar: 'رواتب' }, value: 'payroll' },
            { label: { en: 'Manual Adjustment', ar: 'تسوية يدوية' }, value: 'adjustment' },
            { label: { en: 'Transfer', ar: 'تحويل' }, value: 'transfer' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'referenceInvoice',
          type: 'relationship',
          relationTo: 'invoices',
          label: { en: 'Reference Invoice', ar: 'فاتورة مرجعية' },
          admin: {
            condition: (data, siblingData) => siblingData.referenceType === 'invoice',
            width: '50%',
          },
        },
        {
          name: 'referencePO',
          type: 'relationship',
          relationTo: 'purchase-orders',
          label: { en: 'Reference PO', ar: 'أمر شراء مرجعي' },
          admin: {
            condition: (data, siblingData) => siblingData.referenceType === 'purchase_order',
            width: '50%',
          },
        },
        {
          name: 'referenceReturn',
          type: 'relationship',
          relationTo: 'sales-returns',
          label: { en: 'Reference Return', ar: 'مرتجع مرجعي' },
          admin: {
            condition: (data, siblingData) => siblingData.referenceType === 'sales_return',
            width: '50%',
          },
        },
      ],
    },
    {
      name: 'description',
      label: { en: 'Description / Notes', ar: 'البيان / ملاحظات' },
      type: 'textarea',
      localized: true,
    },
    {
      name: 'performedBy',
      label: { en: 'Performed By', ar: 'المستخدم' },
      type: 'relationship',
      relationTo: 'users',
      required: true,
      defaultValue: ({ user }: any) => user?.id,
      admin: {
        readOnly: true,
      },
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create') {
          const { treasury, type, amount } = doc
          if (treasury && amount) {
            const currentTreasury = await req.payload.findByID({
              collection: 'treasuries',
              id: treasury,
            })

            let newBalance = currentTreasury.balance || 0
            if (type === 'in') {
              newBalance += amount
            } else if (type === 'out') {
              newBalance -= amount
            }

            await req.payload.update({
              collection: 'treasuries',
              id: treasury,
              data: {
                balance: newBalance,
              },
            })
          }
        }
      },
    ],
  },
}
