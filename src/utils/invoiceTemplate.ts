export const generateInvoiceHTML = (doc: any, settings: any) => {
  const itemsHtml = (doc.items || [])
    .map(
      (item: any) => `
    <tr>
      <td>${item.product?.name || item.product || 'Product'}</td>
      <td style="text-align: center;">${item.quantity}</td>
      <td style="text-align: right;">${(item.priceAtTime || 0).toLocaleString()}</td>
      <td style="text-align: right;">${((item.quantity || 0) * (item.priceAtTime || 0)).toLocaleString()}</td>
    </tr>
  `,
    )
    .join('')

  return `
    <!DOCTYPE html>
    <html dir="rtl" lang="ar">
    <head>
      <meta charset="UTF-8">
      <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 0; padding: 40px; color: #333; }
        .header { display: flex; justify-content: space-between; border-bottom: 2px solid #eee; padding-bottom: 20px; margin-bottom: 30px; }
        .company-info { text-align: right; }
        .company-name { font-size: 24px; font-weight: bold; color: #2c3e50; margin-bottom: 5px; }
        .invoice-title { font-size: 32px; font-weight: bold; color: #3498db; }
        
        .details-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 40px; margin-bottom: 40px; }
        .box { border: 1px solid #eee; padding: 15px; border-radius: 8px; }
        .box-title { font-weight: bold; margin-bottom: 10px; color: #7f8c8d; text-transform: uppercase; font-size: 12px; }
        
        table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
        th { background-color: #f8f9fa; border-bottom: 2px solid #dee2e6; padding: 12px; text-align: right; }
        td { padding: 12px; border-bottom: 1px solid #eee; }
        
        .totals { margin-right: auto; width: 300px; }
        .total-row { display: flex; justify-content: space-between; padding: 8px 0; }
        .total-row.grand-total { border-top: 2px solid #333; margin-top: 10px; font-weight: bold; font-size: 18px; color: #2c3e50; }
        
        .footer { margin-top: 50px; text-align: center; color: #bdc3c7; font-size: 14px; border-top: 1px solid #eee; padding-top: 20px; }
        .rtl { direction: rtl; }
        
        @media print {
          body { padding: 0; }
          .no-print { display: none; }
        }
      </style>
    </head>
    <body>
      <div class="header">
        <div class="company-info">
          <div class="company-name">${settings.companyName || 'Our Business'}</div>
          <div>${settings.address || ''}</div>
          <div>${settings.phones || ''}</div>
          <div>${settings.taxNumber ? 'الرقم الضريبي: ' + settings.taxNumber : ''}</div>
        </div>
        <div class="invoice-header">
          <div class="invoice-title">فاتورة ضريبية</div>
          <div style="margin-top: 10px;">
            <strong>رقم الفاتورة:</strong> ${doc.invoiceNumber}<br>
            <strong>التاريخ:</strong> ${new Date(doc.createdAt).toLocaleDateString('ar-EG')}
          </div>
        </div>
      </div>

      <div class="details-grid">
        <div class="box">
          <div class="box-title">مشحون إلى / العميل</div>
          <div style="font-weight: bold; font-size: 18px;">${doc.client?.name || doc.client || 'عميل نقدي'}</div>
          <div>${doc.client?.phone || ''}</div>
          <div>${doc.client?.address || ''}</div>
        </div>
        <div class="box" style="visibility: hidden;">
          <!-- Placeholder for alignment or extra info like Shipping -->
        </div>
      </div>

      <table>
        <thead>
          <tr>
            <th>الصنف / المنتج</th>
            <th style="text-align: center;">الكمية</th>
            <th style="text-align: right;">سعر الوحدة</th>
            <th style="text-align: right;">الإجمالي</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>

      <div class="totals">
        <div class="total-row">
          <span>المجموع الفرعي:</span>
          <span>${(doc.subtotal || 0).toLocaleString()}</span>
        </div>
        <div class="total-row">
          <span>الضريبة (${doc.taxRate || 0}%):</span>
          <span>${(doc.taxAmount || 0).toLocaleString()}</span>
        </div>
        <div class="total-row grand-total">
          <span>الإجمالي النهائي:</span>
          <span>${(doc.total || 0).toLocaleString()} ${doc.currency?.symbol || ''}</span>
        </div>
      </div>

      <div class="footer">
        <div>${settings.footer || 'شكراً لتعاملكم معنا'}</div>
        <div style="margin-top: 10px;">${settings.website || ''} | ${settings.email || ''}</div>
      </div>

      <div class="no-print" style="margin-top: 30px; text-align: center;">
        <button onclick="window.print()" style="padding: 10px 20px; cursor: pointer; background: #3498db; color: white; border: none; border-radius: 5px;">طابعة الفاتورة</button>
      </div>
    </body>
    </html>
  `
}
