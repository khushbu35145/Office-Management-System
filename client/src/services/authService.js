import User from '../models/User';
import { ApiError, ok, toPlain } from './apiHelpers';
import { normalizePhone } from '../utils/phoneUtils';

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;

const encodePayload = (payload) => {
  const json = JSON.stringify(payload);
  return btoa(unescape(encodeURIComponent(json)));
};

const decodeTokenPayload = (token) => {
  if (!token || typeof token !== 'string') return null;
  try {
    // Support both legacy 3-part JWTs and local base64 session tokens
    const rawPart = token.includes('.') ? token.split('.')[1] : token;
    const normalized = rawPart.replace(/-/g, '+').replace(/_/g, '/');
    const json = decodeURIComponent(escape(atob(normalized)));
    return JSON.parse(json);
  } catch {
    return null;
  }
};

export const generateSessionToken = (userId) => {
  const now = Date.now();
  return encodePayload({
    id: userId,
    iat: Math.floor(now / 1000),
    exp: Math.floor((now + TOKEN_TTL_MS) / 1000),
  });
};

export const requireAuth = async () => {
  const token = localStorage.getItem('office_mgmt_token');
  if (!token) {
    throw new ApiError(401, 'Not authorized, no token provided');
  }

  const decoded = decodeTokenPayload(token);
  if (!decoded?.id || (decoded.exp && decoded.exp * 1000 < Date.now())) {
    throw new ApiError(401, 'Not authorized, invalid or expired token');
  }

  const user = await User.findById(decoded.id).select('-password');
  if (!user) {
    throw new ApiError(401, 'User not found');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account is deactivated. Please contact an administrator.');
  }

  return user;
};

export const requireAdmin = (user) => {
  if (!user || user.role !== 'Admin') {
    throw new ApiError(403, 'Access denied: Admin privileges required');
  }
};

export const login = async ({ phone, email, password } = {}) => {
  const identifier = (phone || email || '').trim();
  if (!identifier || !password) {
    throw new ApiError(400, 'Please provide both mobile number and password');
  }

  const allUsers = await User.find({});
  const normalizedTarget = normalizePhone(identifier);

  let matchedUser = null;
  if (normalizedTarget) {
    matchedUser = allUsers.find((u) => normalizePhone(u.phone) === normalizedTarget);
  }
  if (!matchedUser && identifier.includes('@')) {
    const emailLower = identifier.toLowerCase();
    matchedUser = allUsers.find((u) => (u.email || '').toLowerCase() === emailLower);
  }

  if (!matchedUser) {
    throw new ApiError(401, 'Invalid mobile number or password');
  }

  const user = await User.findById(matchedUser._id);
  if (!user) {
    throw new ApiError(401, 'Invalid mobile number or password');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Account is deactivated. Contact administrator.');
  }

  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid mobile number or password');
  }

  const token = generateSessionToken(user._id);

  return ok({
    message: 'Login successful',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      designation: user.designation,
      role: user.role,
      isActive: user.isActive,
    },
  });
};

export const getCurrentUser = async (currentUser) => {
  const user = await User.findById(currentUser._id).select('-password');
  if (!user) {
    throw new ApiError(404, 'User not found');
  }
  return ok({ user: toPlain(user) });
};
