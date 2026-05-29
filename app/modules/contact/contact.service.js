const db = require("../../../models");
const validator = require("validator");
const ApiError = require("../../../error/ApiError");
const {
  sendContactSubmissionEmail,
} = require("./contact.mailer");
const { sendMetaEvent } = require("../tracking/meta-conversions.service");

const Contact = db.contact;

const normalizeValue = (value) => {
  if (value === undefined || value === null) {
    return "";
  }

  return String(value).trim();
};

const escapeHtml = (value) =>
  normalizeValue(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildRows = (fields) =>
  fields
    .filter((field) => normalizeValue(field.value))
    .map(
      (field) => `
        <tr>
          <td style="padding:10px 14px;border:1px solid #dbe4f0;background:#f8fbff;font-weight:600;width:220px;">${escapeHtml(field.label)}</td>
          <td style="padding:10px 14px;border:1px solid #dbe4f0;">${escapeHtml(field.value)}</td>
        </tr>`,
    )
    .join("");

const buildEmailHtml = ({ title, fields }) => `
  <div style="font-family:Arial,Helvetica,sans-serif;background:#f4f8fb;padding:24px;color:#17202a;">
    <div style="max-width:720px;margin:0 auto;background:#ffffff;border:1px solid #dbe4f0;border-radius:12px;overflow:hidden;">
      <div style="background:#0f4c81;color:#ffffff;padding:20px 24px;">
        <h2 style="margin:0;font-size:24px;">${escapeHtml(title)}</h2>
        <p style="margin:8px 0 0;font-size:14px;opacity:0.9;">A new form submission has been received from the Edu Anchor frontend.</p>
      </div>
      <div style="padding:24px;">
        <table style="width:100%;border-collapse:collapse;border:1px solid #dbe4f0;">
          ${buildRows(fields)}
        </table>
      </div>
    </div>
  </div>
`;

const buildEmailText = ({ title, fields }) =>
  [
    title,
    "",
    ...fields
      .filter((field) => normalizeValue(field.value))
      .map((field) => `${field.label}: ${normalizeValue(field.value)}`),
  ].join("\n");

const sendFormSubmissionEmail = async ({ title, fields, replyTo }) => {
  const receiverEmail = process.env.FORM_RECEIVER_EMAIL || process.env.SMTP_USER;

  if (!receiverEmail) {
    throw ApiError.internal("Form receiver email is not configured.");
  }

  const info = await sendContactSubmissionEmail({
    to: receiverEmail,
    subject: title,
    html: buildEmailHtml({ title, fields }),
    text: buildEmailText({ title, fields }),
    replyTo,
  });

  return {
    accepted: info.accepted,
    rejected: info.rejected,
    messageId: info.messageId,
  };
};

const submitContactForm = async (payload, req) => {
  const name = normalizeValue(payload.name || payload.fullName);
  const email = normalizeValue(payload.email);
  const phone = normalizeValue(payload.phone || payload.phoneNumber || payload.whatsapp);
  const company = normalizeValue(payload.company || payload.organization || payload.institute);
  const subject = normalizeValue(payload.subject);
  const message = normalizeValue(payload.message || payload.details || payload.note);

  if (!name) {
    throw ApiError.badRequest("Name is required.");
  }

  if (!email) {
    throw ApiError.badRequest("Email is required.");
  }

  if (!validator.isEmail(email)) {
    throw ApiError.badRequest("A valid email address is required.");
  }

  if (!message) {
    throw ApiError.badRequest("Message is required.");
  }

  const emailResult = await sendFormSubmissionEmail({
    title: "New Contact Form Submission",
    replyTo: email,
    fields: [
      { label: "Name", value: name },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Company / Institute", value: company },
      { label: "Subject", value: subject },
      { label: "Message", value: message },
    ],
  });

  return {
    ...emailResult,
    meta:
      (await sendMetaEvent({
        eventType: "submit",
        eventName: "contact_submit",
        payload: {
          ...payload,
          email,
          phone,
          pageUrl: payload.pageUrl,
          visitorId: payload.visitorId,
          fbp: payload.fbp,
          fbc: payload.fbc,
          eventId: payload.eventId,
        },
        req,
        customData: {
          content_name: "Contact Form",
          company,
          subject,
        },
      }).catch((error) => {
        console.error("Meta contact forwarding failed:", error.response?.data || error.message);
        return null;
      })) || null,
  };
};

const submitFreeDemoForm = async (payload, req) => {
  const name = normalizeValue(payload.name || payload.fullName);
  const email = normalizeValue(payload.email);
  const phone = normalizeValue(payload.phone || payload.phoneNumber || payload.whatsapp);
  const company = normalizeValue(payload.company || payload.organization || payload.institute);
  const course = normalizeValue(payload.course || payload.service || payload.interest);
  const preferredDate = normalizeValue(payload.preferredDate || payload.demoDate);
  const preferredTime = normalizeValue(payload.preferredTime || payload.demoTime);
  const teamSize = normalizeValue(payload.teamSize || payload.studentCount);
  const message = normalizeValue(payload.message || payload.details || payload.note);

  if (!name) {
    throw ApiError.badRequest("Name is required.");
  }

  if (!email) {
    throw ApiError.badRequest("Email is required.");
  }

  if (!validator.isEmail(email)) {
    throw ApiError.badRequest("A valid email address is required.");
  }

  if (!phone) {
    throw ApiError.badRequest("Phone number is required.");
  }

  const emailResult = await sendFormSubmissionEmail({
    title: "New Free Demo Request",
    replyTo: email,
    fields: [
      { label: "Name", value: name },
      { label: "Email", value: email },
      { label: "Phone", value: phone },
      { label: "Company / Institute", value: company },
      { label: "Interested In", value: course },
      { label: "Preferred Date", value: preferredDate },
      { label: "Preferred Time", value: preferredTime },
      { label: "Team Size / Student Count", value: teamSize },
      { label: "Message", value: message },
    ],
  });

  return {
    ...emailResult,
    meta:
      (await sendMetaEvent({
        eventType: "submit",
        eventName: "free_demo_submit",
        payload: {
          ...payload,
          email,
          phone,
          pageUrl: payload.pageUrl,
          visitorId: payload.visitorId,
          fbp: payload.fbp,
          fbc: payload.fbc,
          eventId: payload.eventId,
        },
        req,
        customData: {
          content_name: "Free Demo",
          company,
          interested_in: course,
          preferred_date: preferredDate,
          preferred_time: preferredTime,
          team_size: teamSize,
        },
      }).catch((error) => {
        console.error("Meta free demo forwarding failed:", error.response?.data || error.message);
        return null;
      })) || null,
  };
};

const insertIntoDB = async (data) => {
  const result = await Contact.create(data);

  return result;
};

const getAllFromDB = async () => {
  const result = await Contact.findAll();
  return result;
};

const deleteIdFromDB = async (id) => {
  const result = await Contact.destroy({
    where: {
      id: id,
    },
  });

  return result;
};

const updateOneFromDB = async (id, data) => {
  console.log("contactInfo", data);
  const result = await Contact.update(data, {
    where: {
      id: id,
    },
  });

  return result;
};

const ContactService = {
  getAllFromDB,
  insertIntoDB,
  deleteIdFromDB,
  updateOneFromDB,
  submitContactForm,
  submitFreeDemoForm,
};

module.exports = ContactService;
