/**
 * Error class matching Axios `err.response` shape for seamless UI error handling.
 */
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'ApiError';
    this.response = {
      status,
      data: {
        success: false,
        message,
      },
    };
  }
}

export const ok = (payload) => ({ data: { success: true, ...payload } });

export const toPlain = (docOrObj) =>
  docOrObj && typeof docOrObj.toObject === 'function' ? docOrObj.toObject() : docOrObj;
