const axios = require("axios");

const WEBHOOK_URL = process.env.WEBHOOK_URL || "https://webhook.site/your-id";
const WEBHOOK_TIMEOUT = 5000; // 5 seconds

/**
 * Send webhook for alert
 * @param {Object} alertData - Alert data to send
 * @returns {Promise<Object>} Response from webhook
 */
const sendWebhook = async (alertData) => {
  try {
    const payload = {
      timestamp: new Date().toISOString(),
      alertId: alertData.alertId,
      deviceId: alertData.deviceId,
      ruleTriggered: alertData.ruleTriggered,
      message: alertData.message,
      severity: alertData.severity || "medium",
      eventValue: alertData.eventValue,
    };

    console.log(`Sending webhook to ${WEBHOOK_URL}...`);

    const response = await axios.post(WEBHOOK_URL, payload, {
      timeout: WEBHOOK_TIMEOUT,
      headers: {
        "Content-Type": "application/json",
        "X-Alert-Source": "edge-event-engine",
      },
    });

    console.log("Webhook sent successfully");
    return {
      success: true,
      statusCode: response.status,
      data: response.data,
    };
  } catch (error) {
    console.error("Webhook sending failed:", error.message);
    return {
      success: false,
      error: error.message,
      statusCode: error.response?.status,
    };
  }
};

/**
 * Validate webhook URL
 * @param {string} url - URL to validate
 * @returns {boolean} True if valid URL
 */
const isValidWebhookUrl = (url) => {
  try {
    new URL(url);
    return url.startsWith("http://") || url.startsWith("https://");
  } catch {
    return false;
  }
};

module.exports = {
  sendWebhook,
  isValidWebhookUrl,
  WEBHOOK_URL,
};
