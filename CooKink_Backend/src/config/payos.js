const { PayOS } = require('@payos/node');

let payOSClient = null;

const getRequiredEnv = (key) => {
  const value = process.env[key];
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`Missing ${key} environment variable`);
  }
  return value.trim();
};

const getPayOSClient = () => {
  if (payOSClient) return payOSClient;

  payOSClient = new PayOS({
    clientId: getRequiredEnv('PAYOS_CLIENT_ID'),
    apiKey: getRequiredEnv('PAYOS_API_KEY'),
    checksumKey: getRequiredEnv('PAYOS_CHECKSUM_KEY'),
  });

  if (typeof payOSClient.createPaymentLink !== 'function') {
    payOSClient.createPaymentLink = (paymentData, options) =>
      payOSClient.paymentRequests.create(paymentData, options);
  }

  if (typeof payOSClient.verifyPaymentWebhookData !== 'function') {
    payOSClient.verifyPaymentWebhookData = (webhookBody) =>
      payOSClient.webhooks.verify(webhookBody);
  }

  return payOSClient;
};

module.exports = { getPayOSClient };
