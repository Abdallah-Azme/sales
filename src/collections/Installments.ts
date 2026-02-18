import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Installments: CollectionConfig = {
  slug: 'installments',
  labels: {
    singular: { en: 'Installment', ar: 'قسط' },
    plural: { en: 'Installments', ar: 'الأقساط' },
  },
  admin: {
    useAsTitle: 'dueDate',
    defaultColumns: ['dueDate', 'amount', 'invoice', 'status'],
    group: { en: 'Financials', ar: 'الماليات' },
  },
  access: {
    create: checkPermission('installments', 'create'),
    read: checkPermission('installments', 'read'),
    update: checkPermission('installments', 'update'),
    delete: checkPermission('installments', 'delete'),
  },
  endpoints: [
    {
      path: '/sync-overdue',
      method: 'get',
      handler: async (req) => {
        if (!req.user) return new Response('Unauthorized', { status: 401 })
        try {
          const now = new Date().toISOString()
          const overdueOnes = await req.payload.find({
            collection: 'installments',
            where: {
              and: [{ status: { equals: 'unpaid' } }, { dueDate: { less_than: now } }],
            },
            limit: 1000,
          })

          let count = 0
          for (const inst of overdueOnes.docs) {
            await req.payload.update({
              collection: 'installments',
              id: inst.id,
              data: { status: 'overdue' },
            })
            count++
          }

          return new Response(
            JSON.stringify({ message: `Successfully marked ${count} installments as overdue.` }),
            {
              headers: { 'Content-Type': 'application/json' },
            },
          )
        } catch (error) {
          console.error('Error syncing overdue installments:', error)
          return new Response('Internal Server Error', { status: 500 })
        }
      },
    },
  ],
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'invoice',
          label: { en: 'Invoice', ar: 'الفاتورة' },
          type: 'relationship',
          relationTo: 'invoices',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'amount',
          label: { en: 'Installment Amount', ar: 'مبلغ القسط' },
          type: 'number',
          required: true,
          min: 0,
          admin: { width: '50%' },
        },
      ],
    },
    {
      type: 'row',
      fields: [
        {
          name: 'dueDate',
          label: { en: 'Due Date', ar: 'تاريخ الاستحقاق' },
          type: 'date',
          required: true,
          admin: { width: '50%' },
        },
        {
          name: 'status',
          label: { en: 'Status', ar: 'الحالة' },
          type: 'select',
          defaultValue: 'unpaid',
          options: [
            { label: { en: 'Unpaid', ar: 'غير مدفوع' }, value: 'unpaid' },
            { label: { en: 'Paid', ar: 'مدفوع' }, value: 'paid' },
            { label: { en: 'Overdue', ar: 'متأخر' }, value: 'overdue' },
          ],
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'safe',
      type: 'relationship',
      relationTo: 'treasuries',
      label: { en: 'Paid To Safe', ar: 'تم الدفع للخزنة' },
      required: false,
      admin: {
        condition: (data) => data.status === 'paid',
      },
      validate: (value: any, { data }: any) => {
        if (data?.status === 'paid' && !value) {
          return 'Safe is required for paid installments.'
        }
        return true
      },
    },
    {
      name: 'notificationSent',
      label: { en: 'Notification Sent?', ar: 'تم إرسال تنبيه؟' },
      type: 'checkbox',
      defaultValue: false,
    },
    {
      name: 'note',
      label: { en: 'Notes', ar: 'ملاحظات' },
      type: 'textarea',
      localized: true,
    },
  ],
  hooks: {
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Trigger when status changes to 'paid'
        if (
          operation === 'update' &&
          doc.status === 'paid' &&
          previousDoc.status !== 'paid' &&
          doc.safe
        ) {
          // 1. Create Treasury Transaction (Money In)
          try {
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: new Date().toISOString(),
                type: 'in', // Deposit
                amount: doc.amount,
                treasury: doc.safe,
                referenceType: 'invoice',
                referenceInvoice: doc.invoice,
                description: `Installment Payment for Invoice ID ${doc.invoice}`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (e) {
            console.error('Error creating installment transaction', e)
          }

          // 2. Update Client Balance (Reduce Debt)
          try {
            // Fetch Invoice to get Client
            const invoice = await req.payload.findByID({ collection: 'invoices', id: doc.invoice })
            if (invoice && invoice.client) {
              const client = await req.payload.findByID({
                collection: 'clients',
                id: invoice.client as string,
              })
              const newBalance = (client.currentBalance || 0) - doc.amount

              await req.payload.update({
                collection: 'clients',
                id: invoice.client as string,
                data: { currentBalance: newBalance },
              })
            }
          } catch (e) {
            console.error('Error updating client balance from installment', e)
          }

          // 3. Mark Invoice as Paid if all installments are done
          try {
            const allInstallments = await req.payload.find({
              collection: 'installments',
              where: {
                invoice: { equals: doc.invoice },
              },
            })

            const allPaid = allInstallments.docs.every((inst: any) => inst.status === 'paid')
            if (allPaid) {
              await req.payload.update({
                collection: 'invoices',
                id: doc.invoice,
                data: { paymentStatus: 'paid' },
              })
            }
          } catch (e) {
            console.error('Error auto-updating invoice status from installments', e)
          }
        }
      },
    ],
  },
}
