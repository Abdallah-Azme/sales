import { getPayload } from 'payload'
import config from '@payload-config'
import React from 'react'
import './StatsDashboard.scss'
import StatsDashboardClient from './StatsDashboardClient'
import { generateDashboardStats } from '../utils/dashboardStats'

const StatsDashboard: React.FC = async () => {
  const payload = await getPayload({ config })

  // 1. Get Advanced Stats (Low Stock, P&L, etc)
  const advancedStats = await generateDashboardStats(payload)

  // 2. Keep existing basic stats logic for backward compatibility or merge
  // Fetch stats - disable pagination to get all docs for calculation
  const products = await payload.find({ collection: 'products', pagination: false })
  const clients = await payload.find({ collection: 'clients', pagination: false })
  const invoices = await payload.find({ collection: 'invoices', pagination: false })
  const leads = await payload.find({ collection: 'leads', pagination: false })

  // Calculate Inventory Stats
  let totalStockUnits = 0
  let totalStockValue = 0

  products.docs.forEach((product: any) => {
    const productStock =
      product.inventory?.reduce((acc: number, item: any) => acc + (item.quantity || 0), 0) || 0
    totalStockUnits += productStock
    // product.pricing might be undefined if schema changed. Use purchasePrice alias if needed.
    // product.pricing?.basePrice was old (or current?).
    // Schema now has purchasePrice directly in row (viewed in previous steps).
    // Let's check Products schema structure again? No, I recall changing it.
    // Wait, in step 453 I renamed basePrice to purchasePrice inside pricing row.
    // product.pricing.purchasePrice
    const price = product.pricing?.purchasePrice || product.pricing?.basePrice || 0
    totalStockValue += productStock * price
  })

  // Calculate Totals
  const totalRevenue = invoices.docs.reduce((acc, inv) => acc + (inv.total || 0), 0)
  const totalCredit = clients.docs.reduce(
    (acc, client: any) => acc + (client.currentBalance || 0),
    0,
  )

  // Lead Conversion Rate
  const convertedLeads = leads.docs.filter((l) => l.status === 'converted').length
  const conversionRate =
    leads.totalDocs > 0 ? ((convertedLeads / leads.totalDocs) * 100).toFixed(1) : 0

  const data = {
    totalRevenue,
    totalStockValue,
    totalStockUnits,
    totalCredit,
    clientCount: clients.totalDocs,
    conversionRate,
    convertedLeads,
    // Add new stats
    lowStock: advancedStats?.lowStock || [],
    expiringSoon: advancedStats?.expiringSoon || [],
    todayRevenue: advancedStats?.todayRevenue || 0,
    monthRevenue: advancedStats?.monthRevenue || 0,
    monthExpenses: advancedStats?.monthExpenses || 0,
    netProfit: advancedStats?.netProfit || 0,
  }

  return <StatsDashboardClient data={data} />
}

export default StatsDashboard
