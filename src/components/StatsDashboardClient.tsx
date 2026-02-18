'use client'

import React from 'react'
import { useTranslation } from '@payloadcms/ui'
import './StatsDashboard.scss'

type StatsProps = {
  data: {
    totalRevenue: number
    totalStockValue: number
    totalStockUnits: number
    totalCredit: number
    clientCount: number
    conversionRate: string | number
    convertedLeads: number
    lowStock: any[]
    expiringSoon: any[]
    todayRevenue: number
    monthRevenue: number
    monthExpenses: number
    netProfit: number
  }
}

const StatsDashboardClient: React.FC<StatsProps> = ({ data }) => {
  const { i18n } = useTranslation()
  const isAr = i18n.language === 'ar'

  const labels = {
    totalRevenue: isAr ? 'إجمالي المبيعات' : 'Total Revenue',
    stockValue: isAr ? 'قيمة المخزون' : 'Stock Value',
    clientBalance: isAr ? 'رصيد العملاء' : 'Client Balance',
    leadConversion: isAr ? 'معدل التحويل' : 'Lead Conversion',
    sumInvoices: isAr ? 'مجموع جميع الفواتير' : 'Sum of all invoices',
    totalUnits: isAr ? 'وحدة إجمالية' : 'total units',
    acrossClients: isAr ? 'من' : 'Across',
    clients: isAr ? 'عميل' : 'clients',
    convertedLeads: isAr ? 'عميل محتمل تم تحويله' : 'converted leads',
    egp: isAr ? 'ج.م' : 'EGP',
    todayRev: isAr ? 'مبيعات اليوم' : "Today's Revenue",
    netProfit: isAr ? 'صافي الربح (التقريبي)' : 'Net Profit (Approx)',
    monthRev: isAr ? 'مبيعات الشهر' : 'Month Revenue',
    monthExp: isAr ? 'مصروفات الشهر' : 'Month Expenses',
    lowStock: isAr ? 'تنبيهات انخفاض المخزون' : 'Low Stock Alerts',
    expiring: isAr ? 'منتجات تنتهي قريباً' : 'Expiring Soon',
  }

  const formatCurrency = (val: number) => {
    return `${val.toLocaleString()} ${labels.egp}`
  }

  const stats = [
    {
      label: labels.todayRev,
      value: formatCurrency(data.todayRevenue),
      description: isAr ? 'أداء اليوم' : "Today's performance",
      color: 'blue',
    },
    {
      label: labels.netProfit,
      value: formatCurrency(data.netProfit),
      description: `${labels.monthRev}: ${formatCurrency(data.monthRevenue)} - ${labels.monthExp}: ${formatCurrency(data.monthExpenses)}`,
      color: data.netProfit >= 0 ? 'green' : 'red',
    },
    {
      label: labels.totalRevenue,
      value: formatCurrency(data.totalRevenue),
      description: labels.sumInvoices,
      color: 'purple',
    },
    {
      label: labels.stockValue,
      value: formatCurrency(data.totalStockValue),
      description: `${data.totalStockUnits.toLocaleString()} ${labels.totalUnits}`,
      color: 'orange',
    },
  ]

  return (
    <div className="stats-dashboard" dir={isAr ? 'rtl' : 'ltr'}>
      <div className="stats-grid">
        {stats.map((stat, i) => (
          <div key={i} className={`stat-card ${stat.color}`}>
            <div className="stat-label">{stat.label}</div>
            <div className="stat-value">{stat.value}</div>
            <div className="stat-description">{stat.description}</div>
          </div>
        ))}
      </div>

      <div
        className="alerts-grid"
        style={{ marginTop: '2rem', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}
      >
        {data.lowStock.length > 0 && (
          <div
            className="alert-card"
            style={{
              padding: '1rem',
              background: '#fff0f0',
              borderRadius: '8px',
              border: '1px solid #ffcccc',
            }}
          >
            <h4 style={{ margin: '0 0 10px 0', color: '#d9534f' }}>{labels.lowStock}</h4>
            <ul style={{ paddingInlineStart: '20px', margin: 0 }}>
              {data.lowStock.map((p, i) => (
                <li key={i}>
                  {p.name} ({p.quantity})
                </li>
              ))}
            </ul>
          </div>
        )}

        {data.expiringSoon.length > 0 && (
          <div
            className="alert-card"
            style={{
              padding: '1rem',
              background: '#fff8e0',
              borderRadius: '8px',
              border: '1px solid #ffeeba',
            }}
          >
            <h4 style={{ margin: '0 0 10px 0', color: '#856404' }}>{labels.expiring}</h4>
            <ul style={{ paddingInlineStart: '20px', margin: 0 }}>
              {data.expiringSoon.map((p, i) => (
                <li key={i}>
                  {p.name} ({new Date(p.expiryDate).toLocaleDateString()})
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  )
}

export default StatsDashboardClient
