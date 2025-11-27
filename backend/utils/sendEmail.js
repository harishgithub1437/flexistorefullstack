import nodemailer from 'nodemailer';

export const sendContactEmail = async (formData) => {
  try {
    // Create a test account using ethereal.email for development
    const testAccount = await nodemailer.createTestAccount();

    // Create reusable transporter object using the default SMTP transport
    const transporter = nodemailer.createTransport({
      host: process.env.EMAIL_HOST || 'smtp.ethereal.email',
      port: process.env.EMAIL_PORT || 587,
      secure: false, // true for 465, false for other ports
      auth: {
        user: process.env.EMAIL_USER || testAccount.user,
        pass: process.env.EMAIL_PASS || testAccount.pass,
      },
    });

    // Email content
    const emailContent = `
      <h2>New Contact Form Submission</h2>
      <p><strong>Name:</strong> ${formData.fullName}</p>
      <p><strong>Email:</strong> ${formData.email}</p>
      <p><strong>Mobile:</strong> ${formData.mobile}</p>
      <p><strong>Company:</strong> ${formData.company || 'Not provided'}</p>
      <p><strong>City:</strong> ${formData.city || 'Not provided'}</p>
      <p><strong>Country:</strong> ${formData.country || 'Not provided'}</p>
      <p><strong>Selling Type:</strong> ${formData.sellingType || 'Not specified'}</p>
      <h3>Message:</h3>
      <p>${formData.message}</p>
    `;

    // Send mail with defined transport object
    const info = await transporter.sendMail({
      from: `"Contact Form" <${process.env.EMAIL_FROM || 'contact@example.com'}>`,
      to: process.env.EMAIL_TO || 'your-email@example.com',
      subject: 'New Contact Form Submission',
      html: emailContent,
    });

    console.log('Message sent: %s', info.messageId);
    console.log('Preview URL: %s', nodemailer.getTestMessageUrl(info));
    
    return true;
  } catch (error) {
    console.error('Error sending email:', error);
    throw new Error('Failed to send email');
  }
};

//  TeleCRM integration when needed

import axios from 'axios';

export const sendToTeleCRM = async (formData) => {
  try {
    const response = await axios.post('https://api.telemart.in/api/v2/leads', {
      name: formData.fullName,
      email: formData.email,
      phone: formData.mobile,
      company: formData.company,
      city: formData.city,
      country: formData.country,
      message: formData.message,
      // Add other required fields as per TeleCRM API documentation
    }, {
      headers: {
        'Authorization': `Bearer ${process.env.TELECRM_API_KEY}`,
        'Content-Type': 'application/json'
      }
    });
    return response.data;
  } catch (error) {
    console.error('Error sending to TeleCRM:', error);
    throw new Error('Failed to send data to TeleCRM');
  }
};

