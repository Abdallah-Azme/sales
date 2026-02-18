import type { GlobalConfig } from 'payload'
import { checkGlobalPermission } from '../access/checkPermission'

export const Settings: GlobalConfig = {
  slug: 'settings',
  label: { en: 'Settings', ar: 'الإعدادات' },
  admin: {
    group: { en: 'Admin', ar: 'المشرف' },
    hidden: ({ user }) => !user,
  },
  access: {
    read: checkGlobalPermission('settings', 'read'),
    update: checkGlobalPermission('settings', 'update'),
  },
  fields: [
    {
      name: 'businessName',
      label: { en: 'Business Name', ar: 'اسم النشاط التجاري' },
      type: 'text',
      required: true,
      localized: true,
    },
    {
      name: 'fieldOfWork',
      label: { en: 'Field of Work', ar: 'مجال العمل' },
      type: 'text',
      localized: true,
    },
    {
      name: 'taxNumber',
      label: { en: 'Tax Number', ar: 'الرقم الضريبي' },
      type: 'text',
    },
    {
      name: 'website',
      label: { en: 'Website', ar: 'الموقع الإلكتروني' },
      type: 'text',
    },
    {
      name: 'logo',
      label: { en: 'Logo', ar: 'الشعار' },
      type: 'upload',
      relationTo: 'media',
    },
    {
      type: 'tabs',
      tabs: [
        {
          label: { en: 'Contact Info', ar: 'معلومات الاتصال' },
          fields: [
            {
              type: 'row',
              fields: [
                {
                  name: 'email',
                  label: { en: 'Email', ar: 'البريد الإلكتروني' },
                  type: 'email',
                  admin: { width: '50%' },
                },
                {
                  name: 'phoneNumbers',
                  label: { en: 'Phone Numbers', ar: 'أرقام الهاتف' },
                  type: 'array',
                  fields: [
                    {
                      name: 'number',
                      type: 'text',
                    },
                  ],
                  admin: { width: '50%' },
                },
              ],
            },
            {
              name: 'address',
              label: { en: 'Address', ar: 'العنوان' },
              type: 'textarea',
              localized: true,
            },
          ],
        },
        {
          label: { en: 'Invoice Settings', ar: 'إعدادات الفاتورة' },
          fields: [
            {
              name: 'invoicePrefix',
              label: { en: 'Invoice Prefix', ar: 'بادئة الفاتورة' },
              type: 'text',
              defaultValue: 'INV',
            },
            {
              name: 'lastInvoiceNumber',
              label: { en: 'Last Invoice Number', ar: 'آخر رقم فاتورة' },
              type: 'number',
              defaultValue: 1000,
            },
            {
              name: 'termsAndConditions',
              label: { en: 'Terms & Conditions', ar: 'الشروط والأحكام' },
              type: 'textarea',
              localized: true,
            },
            {
              name: 'defaultTaxRate',
              label: { en: 'Default Tax Rate (%)', ar: 'نسبة الضريبة الافتراضية (%)' },
              type: 'number',
              defaultValue: 15, // Standard for many countries using VAT
              min: 0,
              max: 100,
            },
            {
              name: 'loyaltyPointValue',
              label: {
                en: 'Loyalty Point Value (Amount per 1 Point)',
                ar: 'قيمة النقطة (المبلغ لكل نقطة واحدة)',
              },
              type: 'number',
              defaultValue: 0.1, // e.g., 10 points = 1 EGP
              min: 0,
            },
            {
              name: 'loyaltyEarnRate',
              label: {
                en: 'Loyalty Earn Rate (Currency Units per 1 Point)',
                ar: 'نسبة اكتساب النقاط (كم وحدة عملة لكل نقطة واحدة)',
              },
              type: 'number',
              defaultValue: 10, // Default: 1 point per 10 currency units
              min: 0.1,
            },
            {
              name: 'baseCurrency',
              label: { en: 'Base Currency', ar: 'العملة الأساسية للنظام' },
              type: 'relationship',
              relationTo: 'currencies',
              required: true,
            },
            {
              name: 'footerGreeting',
              label: { en: 'Footer Greeting', ar: 'رسالة الترحيب في التذييل' },
              type: 'text',
              localized: true,
              defaultValue: 'اهلا وسهلا',
            },
          ],
        },
      ],
    },
  ],
}
