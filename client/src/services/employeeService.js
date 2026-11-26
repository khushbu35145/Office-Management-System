import User from '../models/User';
import { ApiError, ok, toPlain } from './apiHelpers';
import { requireAdmin } from './authService';

export const getAllEmployees = async () => {
  const employees = await User.find({}).select('-password').sort({ createdAt: -1 });
  const list = employees.map(toPlain);
  return ok({ count: list.length, employees: list });
};

export const addEmployee = async (currentUser, body = {}) => {
  requireAdmin(currentUser);
  const { name, email, password, phone, designation, role } = body;

  if (!name || !email || !password || !phone || !designation) {
    throw new ApiError(400, 'Please provide all required fields');
  }

  const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
  if (existingUser) {
    throw new ApiError(400, 'An employee with this email already exists');
  }

  const employee = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    password,
    phone: phone.trim(),
    designation: designation.trim(),
    role: role === 'Admin' ? 'Admin' : 'Employee',
    isActive: true,
  });

  const sanitized = toPlain(employee);
  delete sanitized.password;

  return ok({ message: 'Employee added successfully', employee: sanitized });
};

export const updateEmployee = async (currentUser, id, body = {}) => {
  requireAdmin(currentUser);
  const { name, phone, designation, role, password } = body;

  const employee = await User.findById(id);
  if (!employee) {
    throw new ApiError(404, 'Employee not found');
  }

  if (name) employee.name = name.trim();
  if (phone) employee.phone = phone.trim();
  if (designation) employee.designation = designation.trim();
  if (role && ['Admin', 'Employee'].includes(role)) employee.role = role;
  if (password && password.trim().length >= 6) {
    employee.password = password.trim();
  }

  await employee.save();

  const sanitized = toPlain(employee);
  delete sanitized.password;

  return ok({ message: 'Employee updated successfully', employee: sanitized });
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
