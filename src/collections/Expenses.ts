import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Expenses: CollectionConfig = {
  slug: 'expenses',
  labels: {
    singular: { en: 'Expense', ar: 'مصروف' },
    plural: { en: 'Expenses', ar: 'المصروفات' },
  },
  admin: {
    useAsTitle: 'title',
    defaultColumns: ['title', 'amount', 'category', 'date'],
  },
  access: {
    create: checkPermission('expenses', 'create'),
    read: checkPermission('expenses', 'read'),
    update: checkPermission('expenses', 'update'),
    delete: checkPermission('expenses', 'delete'),
  },
  endpoints: [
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
            where.date = {}
            if (from) where.date.greater_than_equal = from
            if (to) where.date.less_than_equal = to
          }

          const expenses = await req.payload.find({
            collection: 'expenses',
            where,
            limit: 50000,
            depth: 1,
          })

          const headers = ['Title', 'Amount', 'Category', 'Date', 'Notes']
          const rows = expenses.docs.map((exp: any) => [
            exp.title || '',
            exp.amount ?? '',
            typeof exp.category === 'object' ? exp.category?.name || '' : exp.category || '',
            exp.date ? new Date(exp.date).toLocaleDateString('ar-EG') : '',
            exp.notes || '',
          ])

          const csvContent = [headers, ...rows]
            .map((row) => row.map((cell: any) => `"${String(cell).replace(/"/g, '""')}"`).join(','))
            .join('\r\n')

          const filename = `expenses-export-${new Date().toISOString().split('T')[0]}.csv`

          return new Response('\uFEFF' + csvContent, {
            headers: {
              'Content-Type': 'text/csv; charset=utf-8',
              'Content-Disposition': `attachment; filename="${filename}"`,
            },
          })
        } catch (error) {
          console.error('Error exporting expenses CSV:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
  ],

  fields: [
    {
      name: 'title',
      label: { en: 'Title', ar: 'العنوان' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      type: 'row',
      fields: [
        {
          name: 'amount',
          label: { en: 'Amount', ar: 'المبلغ' },
          type: 'number',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'date',
          label: { en: 'Date', ar: 'التاريخ' },
          type: 'date',
          required: true,
          defaultValue: () => new Date(),
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'category',
      label: { en: 'Category', ar: 'التصنيف' },
      type: 'select',
      required: true,
      options: [
        { label: { en: 'General Expenses', ar: 'مصاريف عامة' }, value: 'general' },
        { label: { en: 'Foundational Expenses', ar: 'مصاريف تأسيسية' }, value: 'foundational' },
        { label: { en: 'Revenue-based Expenses', ar: 'مصاريف دخل' }, value: 'revenue_based' },
        { label: { en: 'Rent', ar: 'إيجار' }, value: 'rent' },
        { label: { en: 'Salaries', ar: 'رواتب' }, value: 'salaries' },
        { label: { en: 'Utilities', ar: 'مرافق' }, value: 'utilities' },
        { label: { en: 'Marketing', ar: 'تسويق' }, value: 'marketing' },
        { label: { en: 'Purchases', ar: 'مشتريات' }, value: 'purchases' },
        { label: { en: 'Other', ar: 'أخرى' }, value: 'other' },
      ],
    },
    {
      name: 'safe',
      type: 'relationship',
      relationTo: 'treasuries',
      label: { en: 'Paid From Safe', ar: 'مدفوع من خزنة' },
      required: true,
    },
    {
      name: 'receipt',
      label: { en: 'Receipt', ar: 'الإيصال' },
      type: 'upload',
      relationTo: 'media',
    },
    {
      name: 'note',
      label: { en: 'Note', ar: 'ملاحظة' },
      type: 'textarea',
      localized: true,
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, operation, req }) => {
        if (operation === 'create' && doc.safe) {
          try {
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: new Date().toISOString(),
                type: 'out', // Expense
                amount: doc.amount,
                treasury: doc.safe,
                referenceType: 'expense',
                description: `Expense: ${doc.title} (${doc.category})`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (error) {
            console.error('Error creating expense transaction:', error)
          }
        }
      },
    ],
  },
}
