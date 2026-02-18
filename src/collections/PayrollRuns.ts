import type { CollectionConfig } from 'payload'
import { checkPermission } from '../access/checkPermission'

export const PayrollRuns: CollectionConfig = {
  slug: 'payroll-runs',
  labels: {
    singular: { en: 'Payroll Run', ar: 'مسير الرواتب' },
    plural: { en: 'Payroll Runs', ar: 'مسيرات الرواتب' },
  },
  admin: {
    useAsTitle: 'month',
    defaultColumns: ['month', 'year', 'totalAmount', 'status', 'createdAt'],
  },
  access: {
    create: checkPermission('payroll-runs', 'create'),
    read: checkPermission('payroll-runs', 'read'),
    update: checkPermission('payroll-runs', 'update'),
    delete: checkPermission('payroll-runs', 'delete'),
  },
  fields: [
    {
      type: 'row',
      fields: [
        {
          name: 'month',
          label: { en: 'Month', ar: 'الشهر' },
          type: 'select',
          required: true,
          options: [
            { label: 'January', value: '1' },
            { label: 'February', value: '2' },
            { label: 'March', value: '3' },
            { label: 'April', value: '4' },
            { label: 'May', value: '5' },
            { label: 'June', value: '6' },
            { label: 'July', value: '7' },
            { label: 'August', value: '8' },
            { label: 'September', value: '9' },
            { label: 'October', value: '10' },
            { label: 'November', value: '11' },
            { label: 'December', value: '12' },
          ],
          admin: { width: '50%' },
        },
        {
          name: 'year',
          label: { en: 'Year', ar: 'السنة' },
          type: 'number',
          required: true,
          defaultValue: new Date().getFullYear(),
          admin: { width: '50%' },
        },
      ],
    },
    {
      name: 'status',
      label: { en: 'Status', ar: 'الحالة' },
      type: 'select',
      defaultValue: 'draft',
      options: [
        { label: { en: 'Draft', ar: 'مسودة' }, value: 'draft' },
        { label: { en: 'Processed (Paid)', ar: 'تم الدفع' }, value: 'paid' },
      ],
    },
    {
      name: 'safe',
      type: 'relationship',
      relationTo: 'treasuries',
      label: { en: 'PAY FROM Safe', ar: 'الدفع من خزنة' },
      required: false,
      admin: {
        condition: (data) => data.status === 'paid',
      },
    },
    {
      name: 'details',
      label: { en: 'Employee Details', ar: 'تفاصيل الموظفين' },
      type: 'array',
      admin: {
        readOnly: true, // Auto-calculated
      },
      fields: [
        {
          type: 'row',
          fields: [
            {
              name: 'employee',
              type: 'relationship',
              relationTo: 'employees',
              label: { en: 'Employee', ar: 'الموظف' },
              admin: { width: '30%' },
            },
            {
              name: 'baseSalary',
              type: 'number',
              label: { en: 'Base', ar: 'الأساسي' },
              admin: { width: '20%' },
            },
            {
              name: 'bonuses',
              type: 'number',
              label: { en: 'Bonuses', ar: 'المكافآت' },
              admin: { width: '15%' },
            },
            {
              name: 'deductions',
              type: 'number',
              label: { en: 'Deductions', ar: 'الخصومات' },
              admin: { width: '15%' },
            },
            {
              name: 'netSalary',
              type: 'number',
              label: { en: 'Net Pay', ar: 'الصافي' },
              admin: { width: '20%', style: { fontWeight: 'bold' } },
            },
          ],
        },
      ],
    },
    {
      name: 'totalAmount',
      label: { en: 'Total Payroll Amount', ar: 'إجمالي الرواتب' },
      type: 'number',
      admin: {
        readOnly: true,
        position: 'sidebar',
      },
    },
  ],
  hooks: {
    beforeValidate: [
      async ({ data, req, operation }) => {
        // Validation and Calculation Logic
        if (!data) return data

        if (operation === 'create' || (operation === 'update' && data.status === 'draft')) {
          try {
            // Find all active employees
            const allEmployees = await req.payload.find({
              collection: 'employees',
              limit: 1000,
            })

            const periodMonth = parseInt(data.month as string) || new Date().getMonth() + 1
            const periodYear = (data.year as number) || new Date().getFullYear()

            const payrollDetails = allEmployees.docs.map((emp: any) => {
              // Calculate specific bonuses/deductions for this month
              const monthlyBonuses = (emp.bonuses || []).reduce((sum: number, b: any) => {
                const bDate = new Date(b.date)
                if (bDate.getMonth() + 1 === periodMonth && bDate.getFullYear() === periodYear) {
                  return sum + (b.amount || 0)
                }
                return sum
              }, 0)

              const monthlyDeductions = (emp.deductions || []).reduce((sum: number, d: any) => {
                const dDate = new Date(d.date)
                if (dDate.getMonth() + 1 === periodMonth && dDate.getFullYear() === periodYear) {
                  return sum + (d.amount || 0)
                }
                return sum
              }, 0)

              const net = (emp.baseSalary || 0) + monthlyBonuses - monthlyDeductions

              return {
                employee: emp.id,
                baseSalary: emp.baseSalary || 0,
                bonuses: monthlyBonuses,
                deductions: monthlyDeductions,
                netSalary: net,
              }
            })

            data.details = payrollDetails
            data.totalAmount = payrollDetails.reduce(
              (sum: number, item: any) => sum + item.netSalary,
              0,
            )
          } catch (error) {
            console.error('Error calculating payroll:', error)
          }
        }
        return data
      },
    ],
    afterChange: [
      async ({ doc, previousDoc, operation, req }) => {
        // Create Treasury Transaction when Status changes to 'paid'
        if (
          operation === 'update' &&
          doc.status === 'paid' &&
          previousDoc.status !== 'paid' &&
          doc.safe
        ) {
          try {
            await req.payload.create({
              collection: 'treasury-transactions',
              draft: false,
              data: {
                date: new Date().toISOString(),
                type: 'out', // Expense
                amount: doc.totalAmount,
                treasury: doc.safe,
                referenceType: 'payroll',
                description: `Payroll for ${doc.month}/${doc.year}`,
                performedBy: req.user?.id as string,
              },
            })
          } catch (error) {
            console.error('Error creating payroll transaction:', error)
          }
        }
      },
    ],
  },
}
