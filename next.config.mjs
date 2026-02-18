import { withPayload } from '@payloadcms/next/withPayload'
import createNextIntlPlugin from 'next-intl/plugin'

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts')

/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable TypeScript type-checking and ESLint during production builds.
  // Errors are still visible in the editor and during `npm run dev`.
  // See: https://nextjs.org/docs/app/api-reference/config/next-config-js/typescript
  typescript: {
    ignoreBuildErrors: true,
  },
  // See: https://nextjs.org/docs/app/api-reference/config/next-config-js/eslint
  eslint: {
    ignoreDuringBuilds: true,
  },
  webpack: (webpackConfig) => {
    webpackConfig.resolve.extensionAlias = {
      '.cjs': ['.cts', '.cjs'],
      '.js': ['.ts', '.tsx', '.js', '.jsx'],
      '.mjs': ['.mts', '.mjs'],
    }

    return webpackConfig
  },
}

export default withNextIntl(withPayload(nextConfig, { devBundleServerPackages: false }))
