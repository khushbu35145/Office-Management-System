import User from '../models/User';
import { ApiError, ok, toPlain } from './apiHelpers';
import { requireAdmin } from './authService';
import { normalizePhone } from '../utils/phoneUtils';

export const getAllEmployees = async () => {
  const employees = await User.find({}).select('-password').sort({ createdAt: -1 });
  const list = employees.map(toPlain);
  return ok({ count: list.length, employees: list });
};

export const addEmployee = async (currentUser, body = {}) => {
  requireAdmin(currentUser);
  const { name, email, password, phone, designation, role } = body;

  if (!name || !name.trim() || !password || !phone || !phone.trim()) {
    throw new ApiError(400, 'Please provide name, mobile number, and password');
  }

  const normalizedPhone = normalizePhone(phone);
  if (!normalizedPhone || normalizedPhone.length < 10) {
    throw new ApiError(400, 'Please provide a valid mobile number');
  }

  const allUsers = await User.find({});
  const duplicatePhone = allUsers.find((u) => normalizePhone(u.phone) === normalizedPhone);
  if (duplicatePhone) {
    throw new ApiError(400, 'An account with this mobile number already exists');
  }

  if (email && email.trim()) {
    const existingEmail = allUsers.find(
      (u) => (u.email || '').toLowerCase() === email.toLowerCase().trim()
    );
    if (existingEmail) {
      throw new ApiError(400, 'An employee with this email already exists');
    }
  }

  const employee = await User.create({
    name: name.trim(),
    email: email ? email.toLowerCase().trim() : '',
    password,
    phone: phone.trim(),
    designation: designation ? designation.trim() : '',
    role: ['New Client', 'Employee'].includes(role) ? role : 'Employee',
    isActive: true,
  });

  const sanitized = toPlain(employee);
  delete sanitized.password;

  return ok({ message: 'User added successfully', employee: sanitized });
};

export const updateEmployee = async (currentUser, id, body = {}) => {
  requireAdmin(currentUser);
  const { name, phone, designation, role, password } = body;

  const employee = await User.findById(id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found');
  }

  if (phone && phone.trim()) {
    const normalizedPhone = normalizePhone(phone);
    if (!normalizedPhone || normalizedPhone.length < 10) {
      throw new ApiError(400, 'Please provide a valid mobile number');
    }
    const allUsers = await User.find({});
    const duplicatePhone = allUsers.find(
      (u) => u._id !== id && normalizePhone(u.phone) === normalizedPhone
    );
    if (duplicatePhone) {
      throw new ApiError(400, 'Another account with this mobile number already exists');
    }
    employee.phone = phone.trim();
  }

  if (name && name.trim()) employee.name = name.trim();
  if (designation !== undefined) employee.designation = designation ? designation.trim() : '';
  if (role && ['Admin', 'New Client', 'Employee'].includes(role)) employee.role = role;
  if (password && password.trim().length >= 6) {
    employee.password = password.trim();
  }

  await employee.save();

  const sanitized = toPlain(employee);
  delete sanitized.password;

  return ok({ message: 'User updated successfully', employee: sanitized });
};

export const toggleEmployeeStatus = async (currentUser, id, body = {}) => {
  requireAdmin(currentUser);
  const { isActive } = body;

  const employee = await User.findById(id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found');
  }

  if (currentUser._id.toString() === id && isActive === false) {
    throw new ApiError(400, 'You cannot deactivate your own admin account');
  }

  employee.isActive = typeof isActive === 'boolean' ? isActive : !employee.isActive;
  await employee.save();

  return ok({
    message: `Employee ${employee.isActive ? 'activated' : 'deactivated'} successfully`,
    employee: {
      _id: employee._id,
      name: employee.name,
      email: employee.email,
      isActive: employee.isActive,
    },
  });
};
