"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sendBookingNotification = void 0;
const https_1 = require("firebase-functions/v2/https");
const params_1 = require("firebase-functions/params");
const admin = require("firebase-admin");
admin.initializeApp();
const BREVO_API_KEY = (0, params_1.defineSecret)("BREVO_API_KEY");
async function logNotificationToFirestore(log) {
    try {
        await admin.firestore().collection("notifications").add({
            ...log,
            sentAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    catch (err) {
        console.error("Failed to log notification to Firestore:", err);
    }
}
function generateHtmlEmail(booking) {
    const travelDate = new Date(booking.travelDate).toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
    const returnDate = booking.returnDate
        ? new Date(booking.returnDate).toLocaleDateString("en-US", {
            weekday: "long",
            year: "numeric",
            month: "long",
            day: "numeric",
        })
        : null;
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Booking Confirmation - DySi Tours</title>
      <style>
        body {
          font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
          background-color: #f4f6fa;
          color: #333333;
          margin: 0;
          padding: 0;
        }
        .email-container {
          max-width: 600px;
          margin: 20px auto;
          background: #ffffff;
          border-radius: 12px;
          overflow: hidden;
          box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
        }
        .header {
          background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 100%);
          color: #ffffff;
          padding: 40px 30px;
          text-align: center;
        }
        .header h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          letter-spacing: 0.5px;
        }
        .header p {
          margin: 5px 0 0 0;
          font-size: 14px;
          opacity: 0.9;
        }
        .content {
          padding: 40px 30px;
        }
        .welcome-text {
          font-size: 16px;
          line-height: 1.6;
          margin-bottom: 30px;
        }
        .booking-card {
          background-color: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 24px;
          margin-bottom: 30px;
        }
        .booking-card h2 {
          margin: 0 0 20px 0;
          font-size: 18px;
          color: #1e3a8a;
          border-bottom: 2px solid #e2e8f0;
          padding-bottom: 8px;
        }
        .detail-row {
          display: flex;
          justify-content: space-between;
          margin-bottom: 12px;
          font-size: 14px;
        }
        .detail-row:last-child {
          margin-bottom: 0;
        }
        .detail-label {
          color: #64748b;
          font-weight: 500;
          width: 40%;
        }
        .detail-value {
          color: #0f172a;
          font-weight: 600;
          width: 60%;
          text-align: right;
        }
        .fare-row {
          margin-top: 15px;
          padding-top: 15px;
          border-top: 1px dashed #cbd5e1;
          font-size: 16px;
        }
        .fare-row .detail-value {
          color: #10b981;
          font-size: 18px;
        }
        .footer {
          background-color: #f1f5f9;
          color: #64748b;
          padding: 20px;
          text-align: center;
          font-size: 12px;
        }
        .footer p {
          margin: 5px 0;
        }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="header">
          <h1>Booking Confirmed!</h1>
          <p>Ticket ID: ${booking.bookingId}</p>
        </div>
        <div class="content">
          <p class="welcome-text">Dear <strong>${booking.fullName}</strong>,</p>
          <p class="welcome-text">Thank you for choosing DySi Tours. Your tour bus booking has been successfully confirmed. Below are your travel details:</p>
          
          <div class="booking-card">
            <h2>Travel Itinerary</h2>
            <div class="detail-row">
              <div class="detail-label">Tour Package:</div>
              <div class="detail-value">${booking.packageName}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Bus Type:</div>
              <div class="detail-value">${booking.busType}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Passengers:</div>
              <div class="detail-value">${booking.passengers}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Selected Seats:</div>
              <div class="detail-value">${booking.selectedSeats.join(", ")}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Pickup Location:</div>
              <div class="detail-value">${booking.pickupLocation}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Drop Location:</div>
              <div class="detail-value">${booking.dropLocation}</div>
            </div>
            <div class="detail-row">
              <div class="detail-label">Travel Date:</div>
              <div class="detail-value">${travelDate}</div>
            </div>
            ${returnDate
        ? `
            <div class="detail-row">
              <div class="detail-label">Return Date:</div>
              <div class="detail-value">${returnDate}</div>
            </div>
            `
        : ""}
            <div class="detail-row fare-row">
              <div class="detail-label">Total Fare Paid:</div>
              <div class="detail-value">₹${booking.totalFare}</div>
            </div>
          </div>
          
          <p class="welcome-text" style="text-align: center; color: #64748b;">If you need to make changes to your booking, please reply to this email or contact support.</p>
        </div>
        <div class="footer">
          <p><strong>DySi Tours & Travels</strong></p>
          <p>Bengaluru, Karnataka, India</p>
          <p>&copy; 2026 DySi. All rights reserved.</p>
        </div>
      </div>
    </body>
    </html>
  `;
}
function generateSMSBody(booking) {
    const travelDate = new Date(booking.travelDate).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
    });
    return `DySi Booking Confirmed! Ticket: ${booking.bookingId}. Passenger: ${booking.fullName}. Tour: ${booking.packageName}. Seats: ${booking.selectedSeats.join(", ")}. Date: ${travelDate}. Total Paid: Rs ${booking.totalFare}. Safe travels!`;
}
async function sendEmail(booking, apiKey, senderEmail, senderName) {
    const toEmail = booking.email;
    const recipientName = booking.fullName;
    const subject = `Booking Confirmed - Ticket ${booking.bookingId}`;
    const htmlContent = generateHtmlEmail(booking);
    try {
        const response = await fetch("https://api.brevo.com/v3/smtp/email", {
            method: "POST",
            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            body: JSON.stringify({
                sender: { name: senderName, email: senderEmail },
                to: [{ email: toEmail, name: recipientName }],
                subject: subject,
                htmlContent: htmlContent,
            }),
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData?.message || `HTTP error! status: ${response.status}`;
            throw new Error(errorMessage);
        }
        const responseData = (await response.json());
        const result = {
            success: true,
            type: "email",
            recipient: toEmail,
            timestamp: new Date().toISOString(),
            messageId: responseData?.messageId,
        };
        await logNotificationToFirestore({
            bookingId: booking.bookingId,
            type: "email",
            recipient: toEmail,
            subject,
            message: "HTML Content Sent",
            status: "delivered",
            response: responseData,
        });
        return result;
    }
    catch (error) {
        const errorMessage = error?.message || "Failed to send email";
        const result = {
            success: false,
            type: "email",
            recipient: toEmail,
            timestamp: new Date().toISOString(),
            error: errorMessage,
        };
        await logNotificationToFirestore({
            bookingId: booking.bookingId,
            type: "email",
            recipient: toEmail,
            subject,
            message: "HTML Content Failed to Send",
            status: "failed",
            error: errorMessage,
        });
        return result;
    }
}
async function sendSMS(booking, apiKey) {
    const toMobile = booking.mobileNumber;
    const content = generateSMSBody(booking);
    // Clean phone number (Brevo requires international format starting with country code e.g. +91...)
    let formattedMobile = toMobile.trim();
    if (!formattedMobile.startsWith("+") && !formattedMobile.startsWith("00")) {
        if (/^\d+$/.test(formattedMobile)) {
            if (formattedMobile.startsWith("91") && formattedMobile.length === 12) {
                formattedMobile = "+" + formattedMobile;
            }
            else {
                formattedMobile = "+91" + formattedMobile;
            }
        }
    }
    try {
        const response = await fetch("https://api.brevo.com/v3/transactionalSMS/sms", {
            method: "POST",
            headers: {
                "api-key": apiKey,
                "Content-Type": "application/json",
                "Accept": "application/json",
            },
            body: JSON.stringify({
                sender: "DySiTours", // Max 11 characters alphanumeric
                recipient: formattedMobile,
                content: content,
            }),
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            const errorMessage = errorData?.message || `HTTP error! status: ${response.status}`;
            throw new Error(errorMessage);
        }
        const responseData = (await response.json());
        const result = {
            success: true,
            type: "sms",
            recipient: formattedMobile,
            timestamp: new Date().toISOString(),
            messageId: responseData?.messageId,
        };
        await logNotificationToFirestore({
            bookingId: booking.bookingId,
            type: "sms",
            recipient: formattedMobile,
            message: content,
            status: "delivered",
            response: responseData,
        });
        return result;
    }
    catch (error) {
        const errorMessage = error?.message || "Failed to send SMS";
        const result = {
            success: false,
            type: "sms",
            recipient: formattedMobile,
            timestamp: new Date().toISOString(),
            error: errorMessage,
        };
        await logNotificationToFirestore({
            bookingId: booking.bookingId,
            type: "sms",
            recipient: formattedMobile,
            message: content,
            status: "failed",
            error: errorMessage,
        });
        return result;
    }
}
exports.sendBookingNotification = (0, https_1.onCall)({ secrets: [BREVO_API_KEY] }, async (request) => {
    const booking = request.data;
    if (!booking || !booking.bookingId) {
        throw new https_1.HttpsError("invalid-argument", "Missing booking information.");
    }
    const apiKey = BREVO_API_KEY.value();
    if (!apiKey) {
        throw new https_1.HttpsError("failed-precondition", "Brevo API key is not configured.");
    }
    const senderEmail = "manirajmca.ac@gmail.com";
    const senderName = "DySi Tours";
    const emailResult = await sendEmail(booking, apiKey, senderEmail, senderName);
    const smsResult = await sendSMS(booking, apiKey);
    return [emailResult, smsResult];
});
//# sourceMappingURL=index.js.map