import type { CollectionConfig } from 'payload'

export const Currencies: CollectionConfig = {
  slug: 'currencies',
  labels: {
    singular: { en: 'Currency', ar: 'عملة' },
    plural: { en: 'Currencies', ar: 'العملات' },
  },
  admin: {
    useAsTitle: 'code',
    defaultColumns: ['name', 'code', 'symbol', 'exchangeRate'],
  },
  access: {
    read: () => true,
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
      type: 'row',
      fields: [
        {
          name: 'code',
          type: 'text',
          required: true,
          unique: true,
          admin: {
            placeholder: 'e.g. EGP, USD, SAR',
            width: '50%',
          },
        },
        {
          name: 'symbol',
          label: { en: 'Symbol', ar: 'الشعار / الرمز' },
          type: 'text',
          required: true,
          admin: {
            placeholder: { en: 'e.g. £, $, SAR', ar: 'مثال: £, $, ر.س' },
            width: '50%',
          },
        },
      ],
    },
    {
      name: 'exchangeRate',
      type: 'number',
      required: true,
      defaultValue: 1,
      label: { en: 'Exchange Rate', ar: 'سعر الصرف' },
      admin: {
        description: {
          en: 'Set to 1 for your base currency.',
          ar: 'ضع القيمة 1 للعملة الأساسية.',
        },
      },
    },
    {
      name: 'isBase',
      type: 'checkbox',
      label: { en: 'Is Base Currency?', ar: 'هل هي العملة الأساسية؟' },
      defaultValue: false,
    },
  ],
}
