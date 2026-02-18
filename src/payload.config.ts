import { mongooseAdapter } from '@payloadcms/db-mongodb'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import path from 'path'
import { buildConfig } from 'payload'
import { fileURLToPath } from 'url'
import sharp from 'sharp'
import { ar } from 'payload/i18n/ar'
import { en } from 'payload/i18n/en'

import { Users } from './collections/Users'
import { Media } from './collections/Media'
import { Categories } from './collections/Categories'
import { Units } from './collections/Units'
import { Repositories } from './collections/Repositories'
import { Products } from './collections/Products'
import { Clients } from './collections/Clients'
import { Invoices } from './collections/Invoices'
import { Suppliers } from './collections/Suppliers'
import { InventoryActivities } from './collections/InventoryActivities'
import { Leads } from './collections/Leads'
import { Activities } from './collections/Activities'
import { Tasks } from './collections/Tasks'
import { Discounts } from './collections/Discounts'
import { Currencies } from './collections/Currencies'
import { Brands } from './collections/Brands'
import { Employees } from './collections/Employees'
import { Expenses } from './collections/Expenses'
import { Quotes } from './collections/Quotes'
import { PurchaseOrders } from './collections/PurchaseOrders'
import { Roles } from './collections/Roles'
import { Treasuries } from './collections/Treasuries'
import { TreasuryTransactions } from './collections/TreasuryTransactions'
import { Installments } from './collections/Installments'
import { SalesReturns } from './collections/SalesReturns'
import { StockAdjustments } from './collections/StockAdjustments'
import { PayrollRuns } from './collections/PayrollRuns'
import { PurchaseReturns } from './collections/PurchaseReturns'
import { TreasuryTransfers } from './collections/TreasuryTransfers'
import { Counters } from './collections/Counters'
import { Settings } from './globals/Settings'

const filename = fileURLToPath(import.meta.url)
const dirname = path.dirname(filename)

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    components: {
      afterDashboard: ['/components/StatsDashboard'],
    },
  },
  i18n: {
    supportedLanguages: { en, ar },
  },
  collections: [
    Users,
    Media,
    Categories,
    Units,
    Repositories,
    Products,
    Clients,
    Invoices,
    Suppliers,
    InventoryActivities,
    Leads,
    Activities,
    Tasks,
    Discounts,
    Currencies,
    Brands,
    Employees,
    Expenses,
    Quotes,
    PurchaseOrders,
    Roles,
    Treasuries,
    TreasuryTransactions,
    Installments,
    SalesReturns,
    StockAdjustments,
    PayrollRuns,
    TreasuryTransfers,
    PurchaseReturns,
    Counters,
  ],
  globals: [Settings],
  editor: lexicalEditor(),
  secret: process.env.PAYLOAD_SECRET || '',
  typescript: {
    outputFile: path.resolve(dirname, 'payload-types.ts'),
  },
  db: mongooseAdapter({
    url: process.env.DATABASE_URL || '',
  }),
  localization: {
    locales: [
      {
        label: 'English',
        code: 'en',
      },
      {
        label: 'Arabic',
        code: 'ar',
        rtl: true,
      },
    ],
    defaultLocale: 'en',
    fallback: true,
  },
  sharp,
  plugins: [],
})
