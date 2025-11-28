import nodemailer from 'nodemailer';
import axios from 'axios';
import { validationResult } from 'express-validator';

/* --------------------------- EMAIL FUNCTION --------------------------- */
const sendEmail = async (formData) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.BREVO_SMTP_HOST,
      port: Number(process.env.BREVO_SMTP_PORT),
      secure: false,
      requireTLS: true,
      auth: {
        user: process.env.BREVO_SMTP_USER,
        pass: process.env.BREVO_SMTP_PASS,
      },
      tls: { rejectUnauthorized: false }
    });

    await transporter.verify();
    console.log("📧 SMTP connected successfully");

    const html = `
      <html>
      <body style="font-family:Arial,sans-serif;background:#f4f4f4;padding:20px;">
        <div style="max-width:600px;margin:auto;background:white;border-radius:8px;overflow:hidden;">
          <div style="background:#e18821;color:#fff;padding:20px;text-align:center;font-size:24px;">Contact Form Submission</div>
          <div style="padding:20px;">
            <table width="100%" border="1" cellspacing="0" cellpadding="10" style="border-collapse:collapse;">
              <tr><td><b>Full Name</b></td><td>${formData.full_name}</td></tr>
              <tr><td><b>Email</b></td><td>${formData.email}</td></tr>
              <tr><td><b>Phone</b></td><td>${formData.phone_number}</td></tr>
              <tr><td><b>Company</b></td><td>${formData.company_name || 'N/A'}</td></tr>
              <tr><td><b>Business Type</b></td><td>${formData.type || 'N/A'}</td></tr>
              <tr><td><b>Message</b></td><td>${formData.message || 'No message'}</td></tr>
            </table>
          </div>
        </div>
      </body>
      </html>
    `;

    await transporter.sendMail({
      from: `"${process.env.EMAIL_FROM_NAME}" <${process.env.EMAIL_FROM}>`,
      to: process.env.EMAIL_TO,
      cc: process.env.EMAIL_CC,
      subject: `Contact Form Submission - ${formData.full_name}`,
      html,
    });

    console.log('✅ Email sent successfully');
  } catch (err) {
    console.error('❌ Email sending failed:', err.message);
    throw new Error('Failed to send email');
  }
};

/* --------------------------- TELECRM FUNCTION --------------------------- */
const resolveTelecrmUrl = () => {
  const enterpriseId = process.env.TELECRM_ENTERPRISE_ID;
  if (!enterpriseId) {
    throw new Error('TeleCRM enterprise ID missing');
  }

  const rawUrl = process.env.TELECRM_API_URL?.trim();

  if (rawUrl) {
    const lower = rawUrl.toLowerCase();
    if (lower.includes('autoupdate') || lower.includes('leads')) {
      return rawUrl;
    }

    const normalized = rawUrl.endsWith('/') ? rawUrl.slice(0, -1) : rawUrl;
    return `${normalized}/enterprise/${enterpriseId}/autoupdatelead`;
  }

  return `https://api.telecrm.in/enterprise/${enterpriseId}/autoupdatelead`;
};

const buildTelecrmFields = (formData, cleanPhone) => {
  const fields = {
    name: formData.full_name,
    Phone: cleanPhone,
    'Email ID': formData.email,
    'Company Name': formData.company || formData.company_name,
    'City': formData.city,
    'Country': formData.country,
    'Enquiry For': formData.type || formData.selling_type,
    'Message': formData.message,
    utmsource: formData.utm_source,
    utmmedium: formData.utm_medium,
    utm_campaign: formData.utm_campaign,
    utm_term: formData.utm_term,
    page_title: formData.page_title,
    page_url: formData.page_url || formData.source_url,
    source: formData.source || 'Website'
  };

  return Object.fromEntries(
    Object.entries(fields).filter(([, value]) => value !== undefined && value !== null && value !== '')
  );
};

const sendToTeleCRM = async (formData) => {
  try {
    if (!formData.full_name || !formData.email || !formData.phone_number) {
      throw new Error('Missing required fields for TeleCRM');
    }

    const cleanPhone = formData.phone_number.replace(/\D/g, '');
    if (cleanPhone.length < 10) throw new Error('Invalid phone number');

    const endpoint = resolveTelecrmUrl();

    const payload = {
      fields: buildTelecrmFields(formData, cleanPhone),
      actions: [{ type: 'SYSTEM_NOTE', text: 'FlexiStore' }]
    };

    console.log('📤 Sending to TeleCRM:', { url: endpoint, payload });

    const response = await axios({
      method: 'post',
      url: endpoint,
      data: payload,
      headers: {
        'Authorization': `Bearer ${process.env.TELECRM_API_KEY}`,
        'Content-Type': 'application/json'
      },
      timeout: 15000
    });

    console.log('✅ TeleCRM success:', response.data);
    return response.data;

  } catch (err) {
    console.error('❌ TeleCRM failed:', err.message);
    throw new Error('Failed to submit to TeleCRM');
  }
};

/* --------------------------- MAIN CONTROLLER --------------------------- */
export const submitContactForm = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors.array()
      });
    }

    const formData = {
      ...req.body,
      full_name: req.body.full_name || `${req.body.first_name || ''} ${req.body.last_name || ''}`.trim(),
      phone_number: req.body.phone_number || req.body.phone,
      company_name: req.body.company_name || req.body.company,
      type: req.body.type || req.body.selling_type || 'General Inquiry',
      message: req.body.message || 'No message provided'
    };

    console.log('📥 Form data processed:', JSON.stringify(formData, null, 2));

    try { await sendEmail(formData); } catch { console.log('⚠️ Email failed'); }
    try { await sendToTeleCRM(formData); } catch { console.log('⚠️ TeleCRM failed'); }

    res.status(200).json({ success: true, message: 'Thank you! Your message has been sent successfully.' });

  } catch (error) {
    console.error('❌ Form submission error:', error.message);
    res.status(500).json({ success: false, message: 'Server error. Please try again later.' });
  }
};

/* --------------------------- QUICK CONTACT --------------------------- */
export const submitQuickContact = async (req, res) => {
  try {
    const formData = {
      ...req.body,
      source: 'Quick Contact Form',
      message: `Quick contact form submission - ${req.body.full_name} is interested in ${req.body.type || 'your services'}`
    };

    console.log('📥 Quick contact form data:', formData);

    try { await sendEmail(formData); } catch {}
    try { await sendToTeleCRM(formData); } catch {}

    res.status(200).json({ success: true, message: 'Thank you! We will contact you shortly.' });

  } catch (error) {
    res.status(500).json({ success: false, message: 'Something went wrong. Please try again later.' });
  }
};

/* --------------------------- HEALTH CHECK --------------------------- */
export const healthCheck = (req, res) => {
  res.status(200).json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV,
  });
};
