import { Payload } from 'payload'

export const getPrintSettings = async (payload: Payload) => {
  try {
    const settings = await payload.findGlobal({
      slug: 'settings',
    })

    return {
      companyName: settings.businessName,
      logo: settings.logo,
      taxNumber: settings.taxNumber,
      phones: settings.contactInfo?.phoneNumbers?.map((p: any) => p.number).join(' / ') || '',
      email: settings.contactInfo?.email,
      address: settings.contactInfo?.address,
      footer: settings.invoiceSettings?.footerGreeting || settings.invoiceSettings?.footerMessage,
      website: settings.website,
    }
  } catch (error) {
    console.error('Error fetching print settings:', error)
    return null
  }
}

export const injectPrintSettings = (htmlTemplate: string, settings: any) => {
  if (!settings) return htmlTemplate

  let processedHtml = htmlTemplate
    .replace('{{companyName}}', settings.companyName || '')
    .replace('{{taxNumber}}', settings.taxNumber || '')
    .replace('{{phones}}', settings.phones || '')
    .replace('{{address}}', settings.address || '')
    .replace('{{footer}}', settings.footer || '')
    .replace('{{website}}', settings.website || '')

  if (settings.logo && typeof settings.logo === 'object' && settings.logo.url) {
    processedHtml = processedHtml.replace(
      '{{logo}}',
      `<img src="${settings.logo.url}" alt="Logo" class="print-logo" />`,
    )
  }

  return processedHtml
}
