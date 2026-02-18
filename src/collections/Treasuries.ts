import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const Treasuries: CollectionConfig = {
  slug: 'treasuries',
  labels: {
    singular: { en: 'Treasury / Safe', ar: 'خزنة / حساب' },
    plural: { en: 'Treasuries', ar: 'الخزائن' },
  },
  admin: {
    useAsTitle: 'name',
    defaultColumns: ['name', 'type', 'balance', 'currency'],
  },
  access: {
    create: checkPermission('treasuries', 'create'),
    read: checkPermission('treasuries', 'read'),
    update: checkPermission('treasuries', 'update'),
    delete: checkPermission('treasuries', 'delete'),
  },
  fields: [
    {
      name: 'name',
      label: { en: 'Name', ar: 'الاسم' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'type',
      label: { en: 'Type', ar: 'النوع' },
      type: 'select',
      required: true,
      options: [
        { label: { en: 'Cash / Safe', ar: 'نقد / خزنة' }, value: 'cash' },
        { label: { en: 'Bank Account', ar: 'حساب بنكي' }, value: 'bank' },
        { label: { en: 'Visa / POS', ar: 'فيزا / نقطة بيع' }, value: 'pos' },
      ],
      defaultValue: 'cash',
    },
    {
      name: 'balance',
      label: { en: 'Current Balance', ar: 'الرصيد الحالي' },
      type: 'number',
      defaultValue: 0,
      admin: {
        readOnly: true, // Balance should be updated via transactions
        description: {
          en: 'Updated automatically via transactions.',
          ar: 'يتم التحديث تلقائياً من خلال الحركات.',
        },
      },
    },
    {
      name: 'currency',
      label: { en: 'Currency', ar: 'العملة' },
      type: 'relationship',
      relationTo: 'currencies',
      required: true,
    },
  ],
}
