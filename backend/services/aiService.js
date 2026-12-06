const axios = require('axios');

function getAiClient() {
  const baseURL = process.env.AI_SERVICE_URL || 'http://127.0.0.1:8000';
  return axios.create({
    baseURL,
    timeout: 90000,
    headers: { 'Content-Type': 'application/json' },
  });
}

function extractAiError(err) {
  if (err.response) {
    const status = err.response.status || 502;
    const detail =
      err.response.data?.detail ||
      err.response.data?.message ||
      'AI service returned an error.';
    const error = new Error(detail);
    error.statusCode = status;
    return error;
  }
  if (err.code === 'ECONNREFUSED' || err.code === 'ENOTFOUND') {
    const error = new Error(
      'Python AI service is unreachable. Ensure the FastAPI service is running on AI_SERVICE_URL.'
    );
    error.statusCode = 503;
    return error;
  }
  if (err.code === 'ECONNABORTED') {
    const error = new Error('AI service request timed out. Please try again.');
    error.statusCode = 504;
    return error;
  }
  const error = new Error(err.message || 'Unexpected AI service error.');
  error.statusCode = 500;
  return error;
}

async function getAiHealth() {
  try {
    const { data } = await getAiClient().get('/health', { timeout: 5000 });
    return data;
  } catch (err) {
    return { status: 'unreachable', geminiConfigured: false, error: extractAiError(err).message };
  }
}

async function ingestDocument(payload) {
  try {
    const { data } = await getAiClient().post('/ingest', payload);
    return data;
  } catch (err) {
    throw extractAiError(err);
  }
}

async function deleteDocumentVectors(documentId) {
  try {
    const { data } = await getAiClient().delete(`/documents/${documentId}`);
    return data;
  } catch (err) {
    throw extractAiError(err);
  }
}

async function askAssistant(payload) {
  try {
    const { data } = await getAiClient().post('/chat', payload);
    return data;
  } catch (err) {
    throw extractAiError(err);
  }
}

async function compareVehicles(payload) {
  try {
    const { data } = await getAiClient().post('/compare', payload);
    return data;
  } catch (err) {
    throw extractAiError(err);
  }
}

async function recommendVehicle(payload) {
  try {
    const { data } = await getAiClient().post('/recommend', payload);
    return data;
  } catch (err) {
    throw extractAiError(err);
  }
}

module.exports = {
  getAiHealth,
  ingestDocument,
  deleteDocumentVectors,
  askAssistant,
  compareVehicles,
  recommendVehicle,
};
