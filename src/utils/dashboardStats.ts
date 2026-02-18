import { Payload } from 'payload'

export const generateDashboardStats = async (payload: Payload) => {
  try {
    const today = new Date()
    const thirtyDaysFromNow = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000)

    // 1. Low Stock Products (Dynamic Threshold)
    const productsResult = await payload.find({
      collection: 'products',
      pagination: false,
    })

    const lowStockProducts = productsResult.docs
      .filter((p: any) => {
        const totalStock =
          p.inventory?.reduce((acc: number, item: any) => acc + (item.quantity || 0), 0) || 0
        return totalStock < (p.minStockLevel || 10)
      })
      .slice(0, 5) // Limit to 5 for dashboard summary

    // 2. Expiring Products (Next 30 Days)
    const expiringProducts = await payload.find({
      collection: 'products',
      where: {
        'inventory.expiryDate': {
          greater_than: today.toISOString(),
          less_than: thirtyDaysFromNow.toISOString(),
        },
      },
      limit: 5,
    })

    // 3. Today's Revenue (Invoices created today)
    const startOfDay = new Date(today.setHours(0, 0, 0, 0)).toISOString()
    const endOfDay = new Date(today.setHours(23, 59, 59, 999)).toISOString()

    const todayInvoices = await payload.find({
      collection: 'invoices',
      where: {
        createdAt: {
          greater_than_equal: startOfDay,
          less_than_equal: endOfDay,
        },
      },
      limit: 1000,
    })

    const todayRevenue = todayInvoices.docs.reduce(
      (sum: number, invoice: any) => sum + (invoice.total || 0),
      0,
    )

    // 4. Monthly Profit & Loss (Approximation)
    // Revenue (Invoices) - COGS (Purchases) - Expenses
    // Ideally this query should range for the current month.
    const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1).toISOString()

    // Revenue
    const monthInvoices = await payload.find({
      collection: 'invoices',
      where: { createdAt: { greater_than_equal: startOfMonth } },
      limit: 5000, // Should be paginated or aggregated properly in real scalability
    })
    const monthRevenue = monthInvoices.docs.reduce(
      (sum: number, inv: any) => sum + (inv.total || 0),
      0,
    )

    // Expenses (Treasury Out transactions of type 'expense', 'payroll', 'purchase_order' sort of)
    // Better to use Expenses collection directly if we have one, or Treasury Transactions.
    // Let's use Treasury Transactions for cash flow based P&L.
    const monthExpenses = await payload.find({
      collection: 'treasury-transactions',
      where: {
        createdAt: { greater_than_equal: startOfMonth },
        type: { equals: 'out' },
      },
      limit: 5000,
    })

    const totalExpenses = monthExpenses.docs.reduce(
      (sum: number, txn: any) => sum + (txn.amount || 0),
      0,
    )
    const netProfit = monthRevenue - totalExpenses // Cash-flow basis profit/loss

    // 5. Additional KPIs
    const { totalDocs: clientCount } = await payload.count({ collection: 'clients' })
    const { totalDocs: leadsCount } = await payload.count({ collection: 'leads' })
    const { totalDocs: convertedLeads } = await payload.count({
      collection: 'leads',
      where: { status: { equals: 'converted' } },
    })

    const allProducts = await payload.find({ collection: 'products', limit: 10000 })
    const totalStockUnits = allProducts.docs.reduce((sum: number, p: any) => {
      return sum + (p.inventory?.reduce((s: number, i: any) => s + (i.quantity || 0), 0) || 0)
    }, 0)
    const totalStockValue = allProducts.docs.reduce((sum: number, p: any) => {
      const qty = p.inventory?.reduce((s: number, i: any) => s + (i.quantity || 0), 0) || 0
      return sum + qty * (p.pricing?.purchasePrice || 0)
    }, 0)

    const clientsWithDebt = await payload.find({
      collection: 'clients',
      where: { currentBalance: { greater_than: 0 } },
      limit: 10000,
    })
    const totalCredit = clientsWithDebt.docs.reduce(
      (sum: number, c: any) => sum + (c.currentBalance || 0),
      0,
    )

    return {
      lowStock: lowStockProducts.map((p: any) => ({
        name: p.name,
        quantity:
          p.inventory?.reduce((acc: number, item: any) => acc + (item.quantity || 0), 0) || 0,
      })),
      expiringSoon: expiringProducts.docs.map((p: any) => ({
        name: p.name,
        expiryDate: p.inventory?.[0]?.expiryDate, // Simplified logic for demo
      })),
      todayRevenue,
      monthRevenue,
      monthExpenses: totalExpenses,
      netProfit,
      // Fixed for StatsDashboard (BUG-12)
      totalRevenue: monthRevenue,
      clientCount,
      totalStockUnits,
      totalStockValue,
      totalCredit,
      conversionRate: leadsCount > 0 ? (convertedLeads / leadsCount) * 100 : 0,
    }
  } catch (error) {
    console.error('Error generating dashboard stats:', error)
    return null
  }
}
